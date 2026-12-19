// Charge-on-approval watchers (run from the card-fail sweep's single Scan). Neither one charges anything.
// (1) Paid but never fulfilled, 30+ min after the charge: settle again (idempotent); still unfulfilled -> alert TJ once.
// (2) Approved (script-written) but the charge was never claimed, 15+ min: alert TJ once.
import type { CardFailDeps, CardFailResult } from './card-fail';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { whatToPlace } from '@my4mlife/push-patch-decision-core';
import { upd, isCondFail } from './card-fail';

const MIN = 60_000;
const older = (iso: unknown, now: Date, ms: number) => now.getTime() - Date.parse(String(iso ?? '')) >= ms;
const eidOf = (e: any) => String(e.sk).replace('encounter#', '');

async function stampOnce(d: CardFailDeps, e: any, field: string, now: Date): Promise<boolean> {
  try { await upd(d, e, `SET ${field} = :now`, `attribute_not_exists(${field})`, { ':now': now.toISOString() }); return true; }
  catch (err) { if (isCondFail(err)) return false; throw err; }
}

// Stamp once, then alert. If the alert fails the stamp is removed (and the error rethrown) so the next run alerts again.
async function alertOnce(d: CardFailDeps, e: any, field: string, now: Date, subject: string, text: string): Promise<boolean> {
  if (!(await stampOnce(d, e, field, now))) return false;
  try { await d.alert(subject, text, e.stripeMode === 'test'); }
  catch (err) { await upd(d, e, `REMOVE ${field}`, 'attribute_exists(contactId)', {}).catch(() => {}); throw err; }
  return true;
}

// A candidate threw this run (settle, reconcile, Stripe...). Count it per encounter; at 4 failures in a row tell TJ once.
export async function bumpSweepFail(d: CardFailDeps, e: any, res: CardFailResult): Promise<void> {
  try {
    const r = await d.ddb.send(new UpdateCommand({ TableName: process.env['PATIENT_RECORDS_TABLE'] ?? 'PatientRecords', Key: { contactId: e.contactId, sk: e.sk },
      UpdateExpression: 'ADD sweepFailCount :one', ConditionExpression: 'attribute_exists(contactId)', ExpressionAttributeValues: { ':one': 1 }, ReturnValues: 'UPDATED_NEW' }));
    if (Number(r?.Attributes?.sweepFailCount ?? 0) < 4) return;
    if (await alertOnce(d, e, 'sweepFailAlertedAt', new Date(), '[ACTION NEEDED] Charge sweep keeps failing on an order',
      `The charge sweep has failed 4+ times on this order and keeps retrying.\n\nContact: ${e.contactId}\nEncounter: ${eidOf(e)}\nStatus: ${e.chargeStatus}`)) res.alerted++;
  } catch { console.error('[push-patch-reminder] sweep-fail bookkeeping failed', { sk: e.sk }); }
}

export async function sweepPaidUnsettled(d: CardFailDeps, e: any, now: Date, res: CardFailResult): Promise<void> {
  if (!older(e.chargedAt, now, 30 * MIN) || e.settleAlertedAt) { res.skipped++; return; }
  const r = await d.settle({ contactId: e.contactId, encounterId: eidOf(e), charge: { amountCents: Number(e.chargedCents ?? e.quote?.amountCents ?? 0),
    ...(e.chargeInvoiceId ? { invoiceId: e.chargeInvoiceId } : {}), ...(e.chargeSubscriptionId ? { subscriptionId: e.chargeSubscriptionId } : {}) } } as any);
  if (r?.fulfilled) { res.settled++; return; }
  const note = whatToPlace({ sku: String(e.sku ?? ''), box: 1, dose: e.dose }); // a GLP stack's first box; '' for other orders
  if (await alertOnce(d, e, 'settleAlertedAt', now, '[ACTION NEEDED] Charged order still not fulfilled', `A paid order is still not fulfilled after a retry.\n\nContact: ${e.contactId}\nEncounter: ${eidOf(e)}${note && `\n\n${note}`}`)) res.alerted++;
}

export async function sweepApprovalStuck(d: CardFailDeps, e: any, now: Date, res: CardFailResult): Promise<void> {
  if (!older(e.decidedAt, now, 15 * MIN) || e.chargeStuckAlertedAt) { res.skipped++; return; }
  if (await alertOnce(d, e, 'chargeStuckAlertedAt', now, '[ACTION NEEDED] Approved order was never charged', `The physician approved this order but the card was never charged.\n\nContact: ${e.contactId}\nEncounter: ${eidOf(e)}`)) res.alerted++;
}
