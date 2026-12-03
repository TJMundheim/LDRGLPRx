// GET ?session_id= -> where the buyer's order is. 'complete': the encounter exists. 'processing': a live
// pending intake awaits finalize (the thank-you page polls). 'needs-form': legacy or expired -> post-payment form.
import { resolveContactId } from '@my4mlife/contact-id';
import type { PaidSession } from './record';
import type { SavedCardSession } from './http';
import { encounterExists, laneOf } from './record';
import { getPending } from './pending';
import { stripeShipTo, type ShipTo } from './ship';

export type OrderStatus = { status: 'complete' | 'processing' } | { status: 'needs-form'; shipTo?: ShipTo };

export async function orderStatus(session: PaidSession): Promise<OrderStatus> {
  const contactId = resolveContactId({ metadataContactId: session.metadata?.['contactId'], email: session.customer_details?.email })!;
  if (await encounterExists(contactId, session.id, laneOf(session))) return { status: 'complete' };
  const intakeId = session.metadata?.['intakeId']?.trim();
  if (intakeId && (await getPending(contactId, intakeId))) return { status: 'processing' };
  // Legacy form: the buyer confirms the Stripe address (absent -> the form asks for one).
  const shipTo = stripeShipTo(session.shipping_details);
  return shipTo ? { status: 'needs-form', shipTo } : { status: 'needs-form' };
}

/** Mode encoded in a Stripe Checkout session id; undefined -> the Lambda's configured mode. */
export const modeFromSessionId = (id: string): 'test' | 'live' | undefined =>
  id.startsWith('cs_test_') ? 'test' : id.startsWith('cs_live_') ? 'live' : undefined;

/** Charge-on-approval (setup-mode) order: the card is saved, nothing is charged. Never needs-form. */
export async function cardSavedStatus(session: SavedCardSession): Promise<{ status: 'complete' | 'processing'; cardSaved: true }> {
  const contactId = resolveContactId({ metadataContactId: session.metadata?.['contactId'], email: session.customer_details?.email })!;
  if (await encounterExists(contactId, session.id, laneOf(session))) return { status: 'complete', cardSaved: true };
  return { status: 'processing', cardSaved: true };
}
