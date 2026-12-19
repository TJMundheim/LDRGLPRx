// Charge-on-approval upkeep, once per run. (1) Failed cards: reminder at day 1 and day 3, close at day 7.
// (2) Encounters stuck in 'charging' > 15 min: read Stripe and finish the job (paid -> settle, else failed -> card email).
// Also: paid-but-unfulfilled and approved-but-never-charged watchers (charge-watch.ts), same single Scan.
// Lookup: one Scan of PatientRecords filtered to paymentFlow = charge-on-approval and chargeStatus in (failed, charging, paid-unfulfilled, awaiting+script-written),
// the same pattern as waiting.ts. 'needs-review' is never selected: only a person touches those. Every state change is a conditional update, so overlapping runs never double-act.
// Logs carry counts and sk only.
import { ScanCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { sendCardFailReminder, sendChargeClosed, buildCardUpdateUrl, settleApprovedCharge, handleChargeFailure, findExistingCharge, alertTj } from '@my4mlife/push-patch-decision-core';
import { sweepPaidUnsettled, sweepApprovalStuck, bumpSweepFail } from './charge-watch';
import { getStripeClient } from '@my4mlife/stripe-client';

const TABLE = process.env['PATIENT_RECORDS_TABLE'] ?? 'PatientRecords';
const DAY = 86_400_000, STUCK_MS = 15 * 60_000;

export interface CardFailResult { scanned: number; reminded: number; closed: number; reconciledPaid: number; reconciledFailed: number; settled: number; alerted: number; skipped: number; failed: number }
export interface CardFailDeps {
  ddb: { send(cmd: unknown): Promise<any> };
  now: () => Date;
  stripeFor: (mode?: string) => Promise<any>;
  buildUrl: (contactId: string, encounterId: string, now: number) => Promise<string>;
  sendReminder: typeof sendCardFailReminder;
  sendClosed: typeof sendChargeClosed;
  settle: typeof settleApprovedCharge;
  handleFailure: typeof handleChargeFailure;
  findExisting: typeof findExistingCharge;
  alert: typeof alertTj;
}
export const defaultCardFailDeps = (ddb: CardFailDeps['ddb']): CardFailDeps => ({
  ddb, now: () => new Date(), stripeFor: (mode) => getStripeClient({ modeOverride: mode as any }),
  buildUrl: buildCardUpdateUrl, sendReminder: sendCardFailReminder, sendClosed: sendChargeClosed,
  settle: settleApprovedCharge, handleFailure: handleChargeFailure, findExisting: findExistingCharge, alert: alertTj,
});

export const isCondFail = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';

async function findCandidates(d: CardFailDeps): Promise<any[]> {
  const out: any[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await d.ddb.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'begins_with(sk, :p) AND paymentFlow = :f AND (chargeStatus IN (:failed, :charging) OR (chargeStatus = :paid AND attribute_not_exists(genesisOrderSentAt)) OR (chargeStatus = :awaiting AND #st = :sw))',
      ExpressionAttributeNames: { '#st': 'state' },
      ExpressionAttributeValues: { ':p': 'encounter#', ':f': 'charge-on-approval', ':failed': 'failed', ':charging': 'charging', ':paid': 'paid', ':awaiting': 'awaiting-approval', ':sw': 'script-written' },
      ProjectionExpression: 'contactId, sk, paymentFlow, sku, dose, quote, stripeMode, stripeCustomerId, chargeStatus, chargeFailedAt, updatedAt, chargeInvoiceId, chargeSubscriptionId, cardFailRemindedDay1At, cardFailRemindedDay3At, chargedAt, chargedCents, decidedAt, settleAlertedAt, chargeStuckAlertedAt',
      ...(key ? { ExclusiveStartKey: key } : {}),
    }));
    out.push(...(r?.Items ?? []));
    key = r?.LastEvaluatedKey;
  } while (key);
  return out;
}

export const upd = (d: CardFailDeps, e: any, expr: string, cond: string, values: Record<string, unknown>, names?: Record<string, string>) =>
  d.ddb.send(new UpdateCommand({ TableName: TABLE, Key: { contactId: e.contactId, sk: e.sk }, UpdateExpression: expr, ConditionExpression: cond, ExpressionAttributeValues: values, ...(names ? { ExpressionAttributeNames: names } : {}) }));

export async function patient(d: CardFailDeps, contactId: string) {
  const demo = (await d.ddb.send(new GetCommand({ TableName: TABLE, Key: { contactId, sk: 'record' } })))?.Item?.demographics ?? {};
  return { email: demo.email as string | undefined, first: (demo.firstName as string | undefined) ?? '' };
}

async function remind(d: CardFailDeps, e: any, day: 1 | 3, nowIso: string, res: CardFailResult): Promise<void> {
  const eid = String(e.sk).replace('encounter#', '');
  const field = day === 1 ? 'cardFailRemindedDay1At' : 'cardFailRemindedDay3At';
  const p = await patient(d, e.contactId);
  if (!p.email) { res.skipped++; return; }
  try {
    await upd(d, e, day === 3 ? `SET ${field} = :now, cardFailRemindedDay1At = if_not_exists(cardFailRemindedDay1At, :now)` : `SET ${field} = :now`,
      `chargeStatus = :failed AND attribute_not_exists(${field})`, { ':now': nowIso, ':failed': 'failed' });
  } catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
  try {
    const url = await d.buildUrl(e.contactId, eid, d.now().getTime());
    await d.sendReminder(p.email, p.first, String(e.sku ?? ''), Number(e.quote?.amountCents ?? 0), url, day);
    res.reminded++;
  } catch {
    res.failed++; console.error('[push-patch-reminder] card-fail reminder failed', { sk: e.sk, day });
    await upd(d, e, `REMOVE ${field}`, 'attribute_exists(contactId)', {}).catch(() => {}); // tomorrow retries
  }
}

const paidCharge = (ex: any) => ({ kind: 'paid', amountCents: ex.amountCents, ...(ex.invoiceId ? { invoiceId: ex.invoiceId } : {}), ...(ex.subscriptionId ? { subscriptionId: ex.subscriptionId } : {}) });
// Marks paid and keeps the Stripe ids, so later settles can record the sale / grant the auto-ship refill.
const setPaid = (ex: any, seen: Record<string, unknown>) => ({
  expr: `SET chargeStatus = :paid, chargedAt = :now, chargedCents = :cents, updatedAt = :now${ex.invoiceId ? ', chargeInvoiceId = :inv' : ''}${ex.subscriptionId ? ', chargeSubscriptionId = :sub' : ''}`,
  values: { ...seen, ':paid': 'paid', ':cents': ex.amountCents, ...(ex.invoiceId ? { ':inv': ex.invoiceId } : {}), ...(ex.subscriptionId ? { ':sub': ex.subscriptionId } : {}) },
});

async function close(d: CardFailDeps, e: any, nowIso: string, res: CardFailResult): Promise<void> {
  const stripe = await d.stripeFor(e.stripeMode);
  const ex = await d.findExisting(stripe, e); // a lookup or void error leaves it failed; tomorrow retries
  if (ex.state === 'paid') { // paid after all (e.g. a late retry): settle instead of closing
    const sp = setPaid(ex, { ':failed': 'failed', ':now': nowIso });
    try { await upd(d, e, sp.expr, 'chargeStatus = :failed', sp.values); }
    catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
    await d.settle({ contactId: e.contactId, encounterId: String(e.sk).replace('encounter#', ''), charge: paidCharge(ex) } as any); res.reconciledPaid++; return;
  }
  if (ex.state === 'payable') { // never leave a payable Stripe invoice behind a closed order
    if (ex.draft) await stripe.invoices.del(ex.invoiceId); else await stripe.invoices.voidInvoice(ex.invoiceId);
    if (ex.subscriptionId) await stripe.subscriptions.cancel(ex.subscriptionId);
  }
  try {
    await upd(d, e, 'SET chargeStatus = :closed, chargeClosedAt = :now, updatedAt = :now', 'chargeStatus = :failed', { ':closed': 'closed', ':now': nowIso, ':failed': 'failed' });
  } catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
  res.closed++;
  const p = await patient(d, e.contactId);
  if (!p.email) return;
  try { await d.sendClosed(p.email, p.first, String(e.sku ?? '')); }
  catch { console.error('[push-patch-reminder] charge-closed email failed', { sk: e.sk }); }
}

// Never charges. Reads what Stripe holds: paid -> settle; unpaid with a card decline -> failed + card email;
// unpaid for any other reason, or nothing in Stripe at all (the card may never have been tried) -> needs-review + TJ alert.
async function reconcile(d: CardFailDeps, e: any, nowIso: string, res: CardFailResult): Promise<void> {
  const eid = String(e.sk).replace('encounter#', '');
  const stripe = await d.stripeFor(e.stripeMode);
  const ex = await d.findExisting(stripe, e);
  let declined = false;
  if (ex.state === 'payable') {
    const inv = await stripe.invoices.retrieve(ex.invoiceId, { expand: ['payment_intent'] });
    declined = inv?.payment_intent?.last_payment_error?.type === 'card_error';
  }
  const cond = 'chargeStatus = :charging AND updatedAt = :seen';
  const seen = { ':charging': 'charging', ':seen': e.updatedAt, ':now': nowIso };
  const review = ex.state === 'none' || (ex.state === 'payable' && !declined);
  const why = ex.state === 'none' ? 'no-stripe-charge-found' : 'stuck-charging-unpaid';
  try {
    if (ex.state === 'paid') { const sp = setPaid(ex, seen); await upd(d, e, sp.expr, cond, sp.values); }
    else if (review) await upd(d, e, 'SET chargeStatus = :nr, chargeFailedAt = :now, chargeReviewReason = :why, updatedAt = :now', cond, { ...seen, ':nr': 'needs-review', ':why': why });
    else await upd(d, e, 'SET chargeStatus = :failed, chargeFailedAt = :now, chargeFailReason = :why, updatedAt = :now', cond, { ...seen, ':failed': 'failed', ':why': 'card-declined' });
  } catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
  if (ex.state === 'paid') { await d.settle({ contactId: e.contactId, encounterId: eid, charge: paidCharge(ex) } as any); res.reconciledPaid++; }
  else if (review) {
    try {
      await d.alert('[ACTION NEEDED] Approved order unpaid: needs review', `${ex.state === 'none' ? 'Nothing was found in Stripe for this approved order (the card may never have been tried)' : 'A charge is unpaid with no card decline'} and it needs a person.\n\nContact: ${e.contactId}\nEncounter: ${eid}`, e.stripeMode === 'test');
    } catch (er) { // needs-review is never rescanned: put it back to charging so the next run alerts again
      await upd(d, e, 'SET chargeStatus = :charging, updatedAt = :seen REMOVE chargeReviewReason', 'chargeStatus = :nr AND updatedAt = :now', { ':charging': 'charging', ':seen': e.updatedAt, ':nr': 'needs-review', ':now': nowIso }).catch(() => {});
      throw er;
    }
    res.alerted++;
  } else { await d.handleFailure({ contactId: e.contactId, encounterId: eid, reason: 'card-declined' }); res.reconciledFailed++; }
}

export async function sweepCardFail(d: CardFailDeps): Promise<CardFailResult> {
  const now = d.now(), nowIso = now.toISOString();
  const found = await findCandidates(d);
  const res: CardFailResult = { scanned: found.length, reminded: 0, closed: 0, reconciledPaid: 0, reconciledFailed: 0, settled: 0, alerted: 0, skipped: 0, failed: 0 };
  for (const e of found) {
    try {
      if (e.paymentFlow !== 'charge-on-approval') { res.skipped++; continue; }
      if (e.chargeStatus === 'paid') await sweepPaidUnsettled(d, e, now, res);
      else if (e.chargeStatus === 'awaiting-approval') await sweepApprovalStuck(d, e, now, res);
      else if (e.chargeStatus === 'charging') {
        if (now.getTime() - Date.parse(e.updatedAt ?? '') >= STUCK_MS) await reconcile(d, e, nowIso, res); else res.skipped++;
      } else if (e.chargeStatus === 'failed' && e.chargeFailedAt) {
        const days = Math.floor((now.getTime() - Date.parse(e.chargeFailedAt)) / DAY);
        if (days >= 7) await close(d, e, nowIso, res);
        else if (days >= 3 && !e.cardFailRemindedDay3At) await remind(d, e, 3, nowIso, res);
        else if (days >= 1 && !e.cardFailRemindedDay1At && !e.cardFailRemindedDay3At) await remind(d, e, 1, nowIso, res);
        else res.skipped++;
      }
    } catch { res.failed++; console.error('[push-patch-reminder] card-fail error', { sk: e.sk }); await bumpSweepFail(d, e, res); }
  }
  console.log('[push-patch-reminder] card-fail sweep', res);
  return res;
}
