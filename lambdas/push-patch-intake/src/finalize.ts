// Invoked synchronously by order-handler-core ({ mode:'finalize', sessionId, intakeId }) after Stripe
// confirms payment. Moves the pending intake through the shared hand-off. Replay-safe: the conditional
// encounter put means a repeat is 'already'. A failed hand-off rolls back and THROWS so Stripe retries.
import { resolveContactId } from '@my4mlife/contact-id';
import { paidSession, savedCardSession } from './http';
import { stripeShipTo } from './ship';
import { encounterExists, encounterIdFor, laneOf } from './record';
import { getPending, deletePending } from './pending';
import { submitIntake } from './submit';
import { notifyOrder } from './order-notify';
import { activeOrderWarnings } from './active-orders';

export type FinalizeResult = { result: 'ok' | 'already' | 'missing' };

/** `mode` ('test'|'live' from the order-handler payload) picks the Stripe client; absent = STRIPE_MODE env. */
export async function finalize(sessionId: string, intakeId: string, mode?: 'test' | 'live'): Promise<FinalizeResult> {
  const paid = await paidSession(sessionId, mode);
  const saved = paid ? null : await savedCardSession(sessionId, mode);
  if (!paid && !saved) throw new Error('payment not found for this session');
  const { session, sku } = (paid ?? saved)!;
  const approval = saved ? {
    stripeMode: saved.quote.mode, stripeCustomerId: saved.customerId, paymentMethodId: saved.paymentMethodId, quote: saved.quote,
    ...(session.metadata?.['walkthrough'] === 'true' ? { walkthrough: true } : {}),
  } : undefined;
  const contactId = resolveContactId({ metadataContactId: session.metadata?.['contactId'], email: session.customer_details?.email })!;

  // The pending item is deleted on success, so a replay must see the encounter first.
  if (await encounterExists(contactId, session.id, laneOf(session))) return { result: 'already' };
  const pending = await getPending(contactId, intakeId);
  if (!pending) return { result: 'missing' };
  const shipTo = stripeShipTo(session.shipping_details ?? saved?.session.collected_information?.shipping_details);
  if (!shipTo) return { result: 'missing' };

  const warnings = laneOf(session) === 'glp1' ? await activeOrderWarnings({
    contactId, emails: [pending.email, session.customer_details?.email], encounterId: encounterIdFor(session.id, 'glp1'), sku,
    mode: session.livemode === false || saved?.quote.mode === 'test' ? 'test' : 'live',
  }) : [];
  const out = await submitIntake({
    contactId, session, sku, shipTo, body: approval && session.metadata?.['phone'] ? { ...pending, phone: session.metadata['phone'] } : pending,
    name: `${pending.firstName} ${pending.lastName}`.trim(), email: pending.email,
    consentAt: pending.signedAt, ip: pending.ip, userAgent: pending.userAgent, stampMarker: false, glp1: pending.glp1, approval,
    followUpCall: pending.followUpCall, consentVersion: pending.consentVersion, warnings,
  });
  if (out === 'already') return { result: 'already' };
  if (out !== 'ok') throw new Error(`push-patch finalize failed: ${out}`);
  await deletePending(contactId, intakeId);
  await notifyOrder(session, pending, sku, laneOf(session), warnings); // best-effort, never throws
  return { result: 'ok' };
}
