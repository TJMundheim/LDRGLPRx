// Charge-on-approval upkeep, once per run. (1) Failed cards: reminder at day 1 and day 3, close at day 7.
// (2) Encounters stuck in 'charging' > 15 min: read Stripe and finish the job (paid -> settle, else failed -> card email).
// Lookup: one Scan of PatientRecords filtered to paymentFlow = charge-on-approval and chargeStatus in (failed, charging),
// the same pattern as waiting.ts. Every state change is a conditional update, so overlapping runs never double-act.
// Logs carry counts and sk only.
import { ScanCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { sendCardFailReminder, sendChargeClosed, buildCardUpdateUrl, settleApprovedCharge, handleChargeFailure } from '@my4mlife/push-patch-decision-core';
import { getStripeClient } from '@my4mlife/stripe-client';

const TABLE = process.env['PATIENT_RECORDS_TABLE'] ?? 'PatientRecords';
const DAY = 86_400_000, STUCK_MS = 15 * 60_000;

export interface CardFailResult { scanned: number; reminded: number; closed: number; reconciledPaid: number; reconciledFailed: number; skipped: number; failed: number }
export interface CardFailDeps {
  ddb: { send(cmd: unknown): Promise<any> };
  now: () => Date;
  stripeFor: (mode?: string) => Promise<any>;
  buildUrl: (contactId: string, encounterId: string, now: number) => Promise<string>;
  sendReminder: typeof sendCardFailReminder;
  sendClosed: typeof sendChargeClosed;
  settle: typeof settleApprovedCharge;
  handleFailure: typeof handleChargeFailure;
}
export const defaultCardFailDeps = (ddb: CardFailDeps['ddb']): CardFailDeps => ({
  ddb, now: () => new Date(), stripeFor: (mode) => getStripeClient({ modeOverride: mode as any }),
  buildUrl: buildCardUpdateUrl, sendReminder: sendCardFailReminder, sendClosed: sendChargeClosed,
  settle: settleApprovedCharge, handleFailure: handleChargeFailure,
});

const isCondFail = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';
const idOf = (v: any): string | undefined => (typeof v === 'string' ? v : v?.id) || undefined;

async function findCandidates(d: CardFailDeps): Promise<any[]> {
  const out: any[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await d.ddb.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'begins_with(sk, :p) AND paymentFlow = :f AND chargeStatus IN (:failed, :charging)',
      ExpressionAttributeValues: { ':p': 'encounter#', ':f': 'charge-on-approval', ':failed': 'failed', ':charging': 'charging' },
      ProjectionExpression: 'contactId, sk, paymentFlow, sku, quote, stripeMode, chargeStatus, chargeFailedAt, updatedAt, chargeInvoiceId, chargeSubscriptionId, cardFailRemindedDay1At, cardFailRemindedDay3At',
      ...(key ? { ExclusiveStartKey: key } : {}),
    }));
    out.push(...(r?.Items ?? []));
    key = r?.LastEvaluatedKey;
  } while (key);
  return out;
}

const upd = (d: CardFailDeps, e: any, expr: string, cond: string, values: Record<string, unknown>, names?: Record<string, string>) =>
  d.ddb.send(new UpdateCommand({ TableName: TABLE, Key: { contactId: e.contactId, sk: e.sk }, UpdateExpression: expr, ConditionExpression: cond, ExpressionAttributeValues: values, ...(names ? { ExpressionAttributeNames: names } : {}) }));

async function patient(d: CardFailDeps, contactId: string) {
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

async function close(d: CardFailDeps, e: any, nowIso: string, res: CardFailResult): Promise<void> {
  try {
    await upd(d, e, 'SET chargeStatus = :closed, chargeClosedAt = :now, updatedAt = :now', 'chargeStatus = :failed', { ':closed': 'closed', ':now': nowIso, ':failed': 'failed' });
  } catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
  res.closed++;
  const p = await patient(d, e.contactId);
  if (!p.email) return;
  try { await d.sendClosed(p.email, p.first, String(e.sku ?? '')); }
  catch { console.error('[push-patch-reminder] charge-closed email failed', { sk: e.sk }); }
}

async function reconcile(d: CardFailDeps, e: any, nowIso: string, res: CardFailResult): Promise<void> {
  const eid = String(e.sk).replace('encounter#', '');
  const stripe = await d.stripeFor(e.stripeMode);
  let paid: { amountCents: number; invoiceId?: string; subscriptionId?: string } | null = null;
  if (e.chargeInvoiceId) {
    const inv = await stripe.invoices.retrieve(e.chargeInvoiceId);
    if (inv.status === 'paid') paid = { amountCents: Number(inv.amount_paid ?? inv.total), invoiceId: e.chargeInvoiceId };
  } else if (e.chargeSubscriptionId) {
    const sub = await stripe.subscriptions.retrieve(e.chargeSubscriptionId, { expand: ['latest_invoice'] });
    if (sub.status === 'active') {
      const inv = idOf(sub.latest_invoice);
      paid = { amountCents: Number(sub.latest_invoice?.amount_paid ?? e.quote?.amountCents ?? 0), ...(inv ? { invoiceId: inv } : {}), subscriptionId: e.chargeSubscriptionId };
    }
  }
  const cond = 'chargeStatus = :charging AND updatedAt = :seen';
  const seen = { ':charging': 'charging', ':seen': e.updatedAt, ':now': nowIso };
  try {
    if (paid) await upd(d, e, 'SET chargeStatus = :paid, chargedAt = :now, chargedCents = :cents, updatedAt = :now', cond, { ...seen, ':paid': 'paid', ':cents': paid.amountCents });
    else await upd(d, e, 'SET chargeStatus = :failed, chargeFailedAt = :now, chargeFailReason = :why, updatedAt = :now', cond, { ...seen, ':failed': 'failed', ':why': 'stuck-charging' });
  } catch (err) { if (isCondFail(err)) { res.skipped++; return; } throw err; }
  if (paid) { await d.settle({ contactId: e.contactId, encounterId: eid, charge: { kind: 'paid', ...paid } } as any); res.reconciledPaid++; }
  else { await d.handleFailure({ contactId: e.contactId, encounterId: eid, reason: 'stuck-charging' }); res.reconciledFailed++; }
}

export async function sweepCardFail(d: CardFailDeps): Promise<CardFailResult> {
  const now = d.now(), nowIso = now.toISOString();
  const found = await findCandidates(d);
  const res: CardFailResult = { scanned: found.length, reminded: 0, closed: 0, reconciledPaid: 0, reconciledFailed: 0, skipped: 0, failed: 0 };
  for (const e of found) {
    try {
      if (e.paymentFlow !== 'charge-on-approval') { res.skipped++; continue; }
      if (e.chargeStatus === 'charging') {
        if (now.getTime() - Date.parse(e.updatedAt ?? '') >= STUCK_MS) await reconcile(d, e, nowIso, res); else res.skipped++;
      } else if (e.chargeStatus === 'failed' && e.chargeFailedAt) {
        const days = Math.floor((now.getTime() - Date.parse(e.chargeFailedAt)) / DAY);
        if (days >= 7) await close(d, e, nowIso, res);
        else if (days >= 3 && !e.cardFailRemindedDay3At) await remind(d, e, 3, nowIso, res);
        else if (days >= 1 && !e.cardFailRemindedDay1At && !e.cardFailRemindedDay3At) await remind(d, e, 1, nowIso, res);
        else res.skipped++;
      }
    } catch { res.failed++; console.error('[push-patch-reminder] card-fail error', { sk: e.sk }); }
  }
  console.log('[push-patch-reminder] card-fail sweep', res);
  return res;
}
