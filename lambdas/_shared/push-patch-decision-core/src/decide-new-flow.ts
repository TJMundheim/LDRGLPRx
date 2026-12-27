// Charge-on-approval branch of decide(): approve = claim -> charge the saved card -> (paid) record the sale,
// grant refills, fulfil, email the amount; (failed) card-failed email, nothing fulfilled. Decline = nothing charged.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getStripeClient } from '@my4mlife/stripe-client';
import { sendApprovedCharged, sendCardFailed, sendDeclinedNothingCharged, alertTj } from './emails';
import { fulfillPushPatch, fulfillGlp1 } from './fulfill';
import { chargeApprovedOrder } from './charge';
import { recordSaleSafely } from './record-sale-safely';
import { buildCardUpdateUrl } from './card-update-link';
import { pickProvider } from './signing-provider';
import { buildRefillAuth, grantRefills, partnerRefFromSession } from './refill-auth';
import { rxProduct } from './rx-products';
import { doseProblem } from './dose-gate';
import { whatToPlace } from './stack-alert';
import { sendFreeBookOnce } from './free-book';
import type { DecideArgs, Outcome } from './decide';

export type Transition = (to: string, extra: Record<string, string | number>) => Promise<boolean>;
type Ctx = { a: DecideArgs; enc: any; demo: any; sku: string; transition: Transition };
const DEFAULT_REFILLS = 8;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
const TABLE = process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
const allOk = async (jobs: Promise<void>[]): Promise<boolean> => (await Promise.allSettled(jobs)).every((r) => r.status === 'fulfilled');
const clampRefills = (n?: number): number => Math.min(8, Math.max(0, Math.floor(n ?? DEFAULT_REFILLS)));
const lost: Outcome = { kind: 'already-decided', state: 'decided' };

export async function approveNewFlow({ a, enc, demo, sku, transition }: Ctx): Promise<Outcome> {
  const glp1 = enc.lane === 'glp1';
  const dose = a.dose?.trim();
  const noDose = glp1 ? doseProblem(sku, dose) : undefined;
  if (noDose) return { kind: 'dose-required', message: noDose };
  const stripe = await getStripeClient({ modeOverride: enc.stripeMode });
  const rawSession = await stripe.checkout.sessions.retrieve(enc.sessionId, {});
  const autoShip = !!enc.quote?.autoShip; // the session is setup-mode; the quote is the truth
  const session = { ...rawSession, metadata: { ...(rawSession.metadata ?? {}), autoShip: String(autoShip) } };
  const prov = await pickProvider(a.providerId);
  if (!(await transition('script-written', { decidedBy: a.decidedBy, approvedRefills: clampRefills(a.refills), ...(glp1 && { dose: dose as string }), ...(prov && { signedByProviderId: prov.id, signedByName: prov.name }) }))) return lost;

  const r = await chargeApprovedOrder({ contactId: a.contactId, encounterId: a.encounterId });
  if (r.kind === 'already') return lost;
  if (r.kind === 'overquote') {
    console.error('[decide] OVERQUOTE: invoice total exceeds the quote; nothing charged. Needs TJ.', { encounterId: a.encounterId, totalCents: r.totalCents });
    return { kind: 'approved', mailOk: true, charge: 'overquote' };
  }
  if (r.kind === 'pending') return { kind: 'approved', mailOk: true, charge: 'pending' }; // the reconcile sweep resolves it from Stripe
  if (r.kind === 'needs-review') return { kind: 'approved', mailOk: true, charge: 'needs-review' }; // TJ already alerted by the charger
  if (r.kind === 'failed') return { kind: 'approved', mailOk: await handleChargeFailure(a), charge: 'failed' };
  const s = await settleApprovedCharge({ contactId: a.contactId, encounterId: a.encounterId, charge: r, refills: a.refills, provider: prov ?? undefined, session, dose });
  return { kind: 'approved', mailOk: s.mailOk && s.fulfilled, charge: 'paid' };
}

type Lookup = { enc: any; demo: any; sku: string };
async function load(contactId: string, encounterId: string): Promise<Lookup> {
  const get = async (sk: string) => (await ddb.send(new GetCommand({ TableName: TABLE, Key: { contactId, sk }, ConsistentRead: true }))).Item;
  const enc = await get(`encounter#${encounterId}`);
  if (!enc) throw new Error('encounter not found');
  return { enc, demo: (await get('record'))?.demographics ?? {}, sku: String(enc.sku ?? '') };
}

// Card failed: email the patient a secure update link. Returns whether the email went out. Never throws.
export async function handleChargeFailure(a: { contactId: string; encounterId: string; reason?: string }): Promise<boolean> {
  try {
    const { enc, demo, sku } = await load(a.contactId, a.encounterId);
    const url = await buildCardUpdateUrl(a.contactId, a.encounterId, Date.now());
    await sendCardFailed(demo.email, demo.firstName ?? '', sku, Number(enc.quote?.amountCents ?? 0), url);
    return true;
  } catch {
    console.error('[decide] CARD FAILED but the patient email could not be sent (update link or mail); contact the patient', { encounterId: a.encounterId });
    try { await alertTj('[ACTION NEEDED] Card failed but the patient could not be emailed', `The card failed and the update-card email could not be sent. Contact the patient.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}`); }
    catch { console.error('[decide] card-failed alert failed', { encounterId: a.encounterId }); }
    return false;
  }
}

const STALE_CLAIM_MS = 30 * 60 * 1000;
// A stack's alert also says what to place (the first order is always box 1). Other orders: text unchanged.
const stackNote = (sku: string, dose?: string): string => { const t = whatToPlace({ sku, box: 1, dose }); return t && `\n\n${t}`; };
const isCondFail = (e: any): boolean => e?.name === 'ConditionalCheckFailedException';
const setIf = (contactId: string, encounterId: string, field: string, cond: string): Promise<unknown> => {
  const now = new Date().toISOString();
  return ddb.send(new UpdateCommand({ TableName: TABLE, Key: { contactId, sk: `encounter#${encounterId}` },
    UpdateExpression: `SET ${field} = :now, updatedAt = :now`, ConditionExpression: cond, ExpressionAttributeValues: { ':now': now } }));
};
// Claim fulfilment BEFORE anything is sent, so a crash/retry can never place a second Genesis order. True = this pass owns it.
async function claimFulfilment(c: string, e: string): Promise<boolean> {
  try { await setIf(c, e, 'fulfilClaimedAt', 'attribute_not_exists(fulfilClaimedAt) AND attribute_not_exists(genesisOrderSentAt)'); return true; }
  catch (err) { if (isCondFail(err)) return false; throw err; }
}

// Everything that follows a successful charge (approval, card-updated retry, stuck-charge reconcile). Idempotent:
// recordSale keys on the invoice/subscription, an existing refillAuth is kept, and an encounter already stamped
// genesisOrderSentAt skips fulfilment and the email. Returns { mailOk, fulfilled }; an incomplete result alerts TJ (ids only).
// Refills: explicit arg, else the count stored at approval (enc.approvedRefills), else the default for legacy encounters.
export async function settleApprovedCharge(a: { contactId: string; encounterId: string; charge: { amountCents: number; invoiceId?: string; subscriptionId?: string; promoHonored?: boolean };
  refills?: number; provider?: { id: string; name: string }; session?: any; dose?: string }): Promise<{ mailOk: boolean; fulfilled: boolean }> {
  const { enc, demo, sku } = await load(a.contactId, a.encounterId);
  const glp1 = enc.lane === 'glp1';
  const autoShip = !!enc.quote?.autoShip;
  const stripe = await getStripeClient({ modeOverride: enc.stripeMode });
  const raw = a.session ?? await stripe.checkout.sessions.retrieve(enc.sessionId, {});
  const session = { ...raw, metadata: { ...(raw.metadata ?? {}), autoShip: String(autoShip) } };
  const providerName = a.provider?.name ?? enc.signedByName;
  const providerId = a.provider?.id ?? enc.signedByProviderId;
  const dose = a.dose ?? enc.dose;
  await recordSaleSafely({ enc, contactId: a.contactId, encounterId: a.encounterId, email: demo.email, firstName: demo.firstName, charge: a.charge }); // never throws: the charge stands
  await sendFreeBookOnce({ contactId: a.contactId, encounterId: a.encounterId, enc, email: demo.email, firstName: demo.firstName }); // never throws; the charge stands, and a replay of settle retries a failed send
  const refills = clampRefills(a.refills ?? (typeof enc.approvedRefills === 'number' ? enc.approvedRefills : undefined));
  let granted = !!enc.refillAuth;
  // Auto-ship with no authorized refill (or a failed grant) must not bill again: no later renewal could ship, so end it at period end.
  // Returns true when it is certain no further charge will happen (or it was never auto-ship).
  const stopAutoShip = async (grantFailed: boolean): Promise<boolean> => {
    if (!autoShip || !a.charge.subscriptionId) return true;
    const test = enc.stripeMode === 'test';
    try { await stripe.subscriptions.update(a.charge.subscriptionId, { cancel_at_period_end: true }); }
    catch {
      console.error('[decide] auto-ship-stop-failed', { encounterId: a.encounterId });
      try { await alertTj('[ACTION NEEDED] Auto-ship could not be ended', `An approved auto-ship order has no usable refill authorization and its subscription could not be set to end. Cancel it in Stripe.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}`, test); } catch { /* logged */ }
      return false;
    }
    if (grantFailed) {
      try { await alertTj('[ACTION NEEDED] Auto-ship ended: refills could not be set up', `The refill authorization could not be saved for an approved auto-ship order, so auto-ship was ended (set to stop after this order). The patient was told this is a single order. To continue, grant the refills by hand and create a new subscription for the patient, or ask them to reorder.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}`, test); } catch { console.error('[decide] grant-failed alert failed', { encounterId: a.encounterId }); }
    }
    return true;
  };
  let autoShipEnded = true;
  if (refills === 0 && !granted) autoShipEnded = await stopAutoShip(false);
  if (refills > 0 && !granted) {
    try {
      const partnerRef = enc.quote?.partnerRef ?? await partnerRefFromSession(session, stripe);
      const auth = buildRefillAuth({ refills, sku, ...(glp1 && { product: sku }), authorizedBy: providerName ?? String(enc.decidedBy ?? 'physician'),
        ...(providerId && { signedByProviderId: providerId }), partnerRef, now: new Date() });
      await grantRefills(a.contactId, a.encounterId, autoShip && a.charge.subscriptionId ? { ...auth, mode: 'auto', subscriptionId: a.charge.subscriptionId } : auth);
      granted = true;
    } catch { console.error('[decide] refill-grant-failed'); autoShipEnded = await stopAutoShip(true); }
  }
  // The email promises a next order only when auto-ship really continues; a single order says so; if we could not end it, say nothing either way.
  const continues = autoShip && granted;
  if (enc.genesisOrderSentAt) return { mailOk: true, fulfilled: true }; // already fulfilled and emailed on an earlier pass
  if (!(await claimFulfilment(a.contactId, a.encounterId))) return lostFulfilClaim(a.contactId, a.encounterId);
  const ctx = { contactId: a.contactId, encounterId: a.encounterId, enc, demo, session, sku, granted, providerName, dose };
  const mailOk = await allOk([...(glp1 ? fulfillGlp1(ctx) : fulfillPushPatch(ctx)),
    sendApprovedCharged(demo.email, demo.firstName ?? '', sku, a.charge.amountCents, { autoShip: continues, ...(autoShip && !granted && autoShipEnded ? { singleOrder: true } : {}), intervalDays: rxProduct(sku)?.intervalDays ?? 42, renewalCents: Number(enc.quote?.renewalCents ?? enc.quote?.listCents ?? a.charge.amountCents), autoShipPrice: continues && enc.quote?.renewalCents !== undefined })]);
  let fulfilled = false;
  try { fulfilled = !!(await load(a.contactId, a.encounterId)).enc.genesisOrderSentAt; } catch { /* treated as not fulfilled */ }
  if (!mailOk || !fulfilled) {
    const next = fulfilled ? 'The order itself went out; only an email failed. Nothing will be retried automatically.' : 'The system will NOT resend the order automatically (to avoid a duplicate). Check Genesis/pharmacy, and place the order by hand if it is missing.';
    try { await alertTj('[ACTION NEEDED] Charged order not completed', `The card was charged but the order did not fully complete.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}\nFulfilled: ${fulfilled ? 'yes' : 'no'}\nEmails sent: ${mailOk ? 'yes' : 'no'}\n\n${next}${fulfilled ? '' : stackNote(sku, dose)}`, enc.stripeMode === 'test'); }
    catch { console.error('[decide] charged-order alert failed', { encounterId: a.encounterId }); }
  }
  return { mailOk, fulfilled };
}

// Another pass already claimed fulfilment. Done -> report fulfilled. Claimed but unstamped past 30 min -> alert TJ once, never resend.
async function lostFulfilClaim(contactId: string, encounterId: string): Promise<{ mailOk: boolean; fulfilled: boolean }> {
  const { enc, sku } = await load(contactId, encounterId);
  if (enc.genesisOrderSentAt) return { mailOk: true, fulfilled: true };
  const age = Date.now() - Date.parse(String(enc.fulfilClaimedAt ?? ''));
  if (age > STALE_CLAIM_MS) {
    try {
      await setIf(contactId, encounterId, 'fulfilAlertedAt', 'attribute_not_exists(fulfilAlertedAt)');
      await alertTj('[ACTION NEEDED] Order may not have been placed — check Genesis/pharmacy before re-sending', `A charged order was started but never confirmed. It will NOT be resent automatically.\n\nContact: ${contactId}\nEncounter: ${encounterId}${stackNote(sku, enc.dose)}`, enc.stripeMode === 'test');
    } catch (e) { if (!isCondFail(e)) console.error('[decide] stale-claim alert failed', { encounterId }); }
  }
  return { mailOk: false, fulfilled: false };
}

export async function declineNewFlow({ a, demo, sku, transition }: Ctx): Promise<Outcome> {
  if (!(await transition('declined', { decidedBy: a.decidedBy, chargeStatus: 'not-charged', declinedAt: new Date().toISOString() }))) return lost;
  const mailOk = await allOk([sendDeclinedNothingCharged(demo.email, demo.firstName ?? '', sku)]);
  return { kind: 'declined', mailOk, newFlow: true };
}
