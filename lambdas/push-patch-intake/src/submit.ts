// Shared hand-off for an intake, used by the legacy post-payment POST and by finalize:
// conditional encounter -> record -> consents -> packet -> ONE provider email -> contact -> signed copy.
import { encounterIdFor, createEncounter, deleteEncounter, upsertRecord, laneOf, type PaidSession, type ApprovalFields } from './record';
import { parseScreening } from './screening';
import { captureContact } from './contact';
import { markIntakeSubmitted } from './marker';
import { recordConsents, sendSignedCopy } from './consent';
import { generatePacket, sendProviderReview } from './provider-email';
import { sendGlp1Review } from './provider-email-glp1';
import { plainGlpScreening, stackScreening } from './stack-review';
import { stackKind } from '@my4mlife/push-patch-checkout';
import type { Glp1Pending } from './pending';
import type { HealthFields } from './validate';
import type { ShipTo } from './ship';

export type SubmitResult = 'ok' | 'already' | 'record-failed' | 'handoff-failed';

export interface SubmitInput {
  contactId: string; session: PaidSession; sku: string; shipTo: ShipTo; body: HealthFields;
  name: string; email: string;
  /** When the buyer signed (consent time); the record/encounter timestamps are always "now". */
  consentAt: string; ip?: string; userAgent?: string;
  /** Legacy path only: stamp the Touchpoints marker. Finalize leaves it to order-handler. */
  stampMarker: boolean;
  /** GLP-1 lane only: the pending form's extras (lane itself comes from the session metadata). */
  glp1?: Glp1Pending;
  /** care coordinator call (GLP-1 only) and the consent wording that was signed (set only when the page showed it). */
  followUpCall?: boolean; consentVersion?: string;
  /** Charge-on-approval flow only: card saved, nothing charged yet. */
  approval?: ApprovalFields;
  /** GLP-1 lane only: lines about a GLP this patient already has (active-orders.ts). */
  warnings?: string[];
}

export async function submitIntake(i: SubmitInput): Promise<SubmitResult> {
  const { contactId, session, sku, shipTo, body, name, email } = i;
  const lane = laneOf(session);
  const encounterId = encounterIdFor(session.id, lane);
  const ts = new Date().toISOString();
  const parsed = parseScreening(session.metadata);
  const g = lane === 'glp1' ? i.glp1 : undefined;
  const screening = !g ? parsed : stackKind(sku) ? stackScreening(parsed, g.health) : plainGlpScreening(parsed, g.health);
  const testOrder = session.metadata?.['test_price'] === 'true';
  const testMode = session.livemode === false || i.approval?.stripeMode === 'test';
  const amountCents = i.approval ? i.approval.quote.amountCents : session.amount_total;
  const pi = session.payment_intent;
  const paymentIntentId = typeof pi === 'string' ? pi : (pi?.id ?? '');

  let created = false;
  try {
    if ((await createEncounter({
      contactId, encounterId, sku, sessionId: session.id, paymentIntentId, shipTo, ts,
      amountCents, currency: i.approval ? 'usd' : session.currency, testOrder, lane, approval: i.approval,
      followUpCall: lane === 'glp1' && i.followUpCall === true, warnings: i.warnings,
    })) === 'duplicate') return 'already';
    created = true;
    await upsertRecord({ contactId, name, email, body, shipTo, screening, ts, consentAt: i.consentAt, lane, v2Consent: !!i.approval, consentVersion: i.consentVersion, sku, encounterId });
  } catch (e) {
    console.error('[push-patch-intake] record write failed', { sessionId: session.id, error: String(e) });
    if (created) await deleteEncounter(contactId, encounterId);
    return 'record-failed';
  }

  // Consents first so the packet and provider email can show them; a failed write never blocks the hand-off.
  const consentLine = await recordConsents({ contactId, encounterId, typedName: body.consentName, at: i.consentAt, ip: i.ip, userAgent: i.userAgent });
  try {
    const packetUrl = await generatePacket(contactId, encounterId);
    if (g) {
      const denied = 'denied' in parsed ? parsed.denied : [];
      await sendGlp1Review({ contactId, encounterId, sku, packetUrl, consentLine, patientName: name, autoShip: session.metadata?.['autoShip'] === 'true', health: g.health, denied, suitableArea: 'suitableArea' in parsed && parsed.suitableArea, warnings: i.warnings, testOrder, testMode });
    } else await sendProviderReview({ contactId, encounterId, sku, packetUrl, consentLine, patientName: name, screening: parsed, testOrder, testMode, autoShip: session.metadata?.['q_autoShip'] === 'true' });
  } catch (e) {
    console.error('[push-patch-intake] provider hand-off failed', { sessionId: session.id, error: String(e) });
    await deleteEncounter(contactId, encounterId);
    return 'handoff-failed';
  }

  if (i.stampMarker) await markIntakeSubmitted(contactId, session.id, ts);
  const cleanEmail = email.trim().toLowerCase();
  await captureContact({ email: cleanEmail, fullName: name, phone: body.phone });
  await sendSignedCopy({ typedName: body.consentName, at: i.consentAt, email: cleanEmail, name });
  return 'ok';
}
