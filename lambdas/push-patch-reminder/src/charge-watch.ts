// Charge-on-approval watchers (run from the card-fail sweep's single Scan). Neither one charges anything.
// (1) Paid but never fulfilled, 30+ min after the charge: settle again (idempotent); still unfulfilled -> alert TJ once.
// (2) Approved (script-written) but the charge was never claimed, 15+ min: alert TJ once.
import type { CardFailDeps, CardFailResult } from './card-fail';
import { upd, isCondFail } from './card-fail';

const MIN = 60_000;
const older = (iso: unknown, now: Date, ms: number) => now.getTime() - Date.parse(String(iso ?? '')) >= ms;
const eidOf = (e: any) => String(e.sk).replace('encounter#', '');

async function stampOnce(d: CardFailDeps, e: any, field: string, now: Date): Promise<boolean> {
  try { await upd(d, e, `SET ${field} = :now`, `attribute_not_exists(${field})`, { ':now': now.toISOString() }); return true; }
  catch (err) { if (isCondFail(err)) return false; throw err; }
}

export async function sweepPaidUnsettled(d: CardFailDeps, e: any, now: Date, res: CardFailResult): Promise<void> {
  if (!older(e.chargedAt, now, 30 * MIN) || e.settleAlertedAt) { res.skipped++; return; }
  const r = await d.settle({ contactId: e.contactId, encounterId: eidOf(e), charge: { amountCents: Number(e.chargedCents ?? e.quote?.amountCents ?? 0),
    ...(e.chargeInvoiceId ? { invoiceId: e.chargeInvoiceId } : {}), ...(e.chargeSubscriptionId ? { subscriptionId: e.chargeSubscriptionId } : {}) } } as any);
  if (r?.fulfilled) { res.settled++; return; }
  if (!(await stampOnce(d, e, 'settleAlertedAt', now))) return;
  await d.alert('[ACTION NEEDED] Charged order still not fulfilled', `A paid order is still not fulfilled after a retry.\n\nContact: ${e.contactId}\nEncounter: ${eidOf(e)}`, e.stripeMode === 'test').catch(() => {});
  res.alerted++;
}

export async function sweepApprovalStuck(d: CardFailDeps, e: any, now: Date, res: CardFailResult): Promise<void> {
  if (!older(e.decidedAt, now, 15 * MIN) || e.chargeStuckAlertedAt) { res.skipped++; return; }
  if (!(await stampOnce(d, e, 'chargeStuckAlertedAt', now))) return;
  await d.alert('[ACTION NEEDED] Approved order was never charged', `The physician approved this order but the card was never charged.\n\nContact: ${e.contactId}\nEncounter: ${eidOf(e)}`, e.stripeMode === 'test').catch(() => {});
  res.alerted++;
}
