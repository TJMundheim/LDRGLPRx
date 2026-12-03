// Charge on approval: a setup-mode "card-update" session means the patient replaced a failed card.
// Save the new card on the encounter + customer, then charge the approved order. Replay-safe.
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { chargeApprovedOrder, settleApprovedCharge, handleChargeFailure, alertTj } from '@my4mlife/push-patch-decision-core';

export const CARD_UPDATE_KIND = 'card-update';
export type CardUpdateResult = 'paid' | 'failed' | 'already' | 'skipped' | 'pending' | 'review';
const TABLE = () => process.env['PATIENT_RECORDS_TABLE'] ?? 'PatientRecords';

// The card was saved but nothing will be charged: tell TJ once per Checkout session (stamp first; a failed alert removes the stamp and throws so the webhook retries).
async function alertClosedCardUpdate(ddb: any, Key: any, sessionId: string, contactId: string, encounterId: string, enc: any): Promise<void> {
  try {
    await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, UpdateExpression: 'SET cardUpdateAlertedSessionId = :s',
      ConditionExpression: 'attribute_not_exists(cardUpdateAlertedSessionId) OR cardUpdateAlertedSessionId <> :s', ExpressionAttributeValues: { ':s': sessionId } }));
  } catch (e) { if ((e as { name?: string })?.name === 'ConditionalCheckFailedException') return; throw e; }
  try {
    await alertTj('[ACTION NEEDED] Patient updated their card on a closed/needs-review order',
      `The patient saved a new card but the order is ${enc.chargeStatus}, so nothing was charged.\n\nContact: ${contactId}\nEncounter: ${encounterId}\nStatus: ${enc.chargeStatus}`, enc.stripeMode === 'test');
  } catch (e) {
    await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, UpdateExpression: 'REMOVE cardUpdateAlertedSessionId', ConditionExpression: 'cardUpdateAlertedSessionId = :s', ExpressionAttributeValues: { ':s': sessionId } })).catch(() => {});
    throw e;
  }
}

export async function handleCardUpdate({ ddb, stripe, session }: { ddb: any; stripe: any; session: any }): Promise<CardUpdateResult> {
  const { contactId, encounterId } = (session.metadata ?? {}) as Record<string, string | undefined>;
  const siId = typeof session.setup_intent === 'string' ? session.setup_intent : session.setup_intent?.id;
  if (!contactId || !encounterId || !siId) { console.log('order-handler: card-update session missing ids', { orderId: session.id }); return 'skipped'; }
  const Key = { contactId, sk: `encounter#${encounterId}` };
  const enc = (await ddb.send(new GetCommand({ TableName: TABLE(), Key }))).Item;
  if (!enc || enc.paymentFlow !== 'charge-on-approval') { console.log('order-handler: card-update for unknown encounter', { orderId: session.id }); return 'skipped'; }
  if (enc.chargeStatus === 'paid' && !enc.genesisOrderSentAt) { // an earlier settle threw after the charge: finish it (idempotent)
    if (Date.now() - Date.parse(String(enc.chargedAt ?? '')) < 2 * 60_000) return 'already'; // a settle may still be in flight
    await settleApprovedCharge({ contactId, encounterId, charge: { amountCents: Number(enc.chargedCents ?? enc.quote?.amountCents ?? 0),
      ...(enc.chargeInvoiceId ? { invoiceId: enc.chargeInvoiceId } : {}), ...(enc.chargeSubscriptionId ? { subscriptionId: enc.chargeSubscriptionId } : {}) } });
    return 'paid';
  }
  if (enc.chargeStatus === 'closed' || enc.chargeStatus === 'needs-review') { await alertClosedCardUpdate(ddb, Key, session.id, contactId, encounterId, enc); return 'already'; }
  if (enc.chargeStatus !== 'failed') return 'already'; // replay, or already charged/closed/needs-review

  const si = await stripe.setupIntents.retrieve(siId);
  const pm: string | undefined = typeof si.payment_method === 'string' ? si.payment_method : si.payment_method?.id;
  if (!pm) { console.log('order-handler: card-update setup intent has no payment method', { orderId: session.id }); return 'skipped'; }
  if (enc.stripeCustomerId) await stripe.customers.update(enc.stripeCustomerId, { invoice_settings: { default_payment_method: pm } });
  await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, UpdateExpression: 'SET paymentMethodId = :pm, cardUpdatedAt = :now, updatedAt = :now',
    ExpressionAttributeValues: { ':pm': pm, ':now': new Date().toISOString() } }));

  const r = await chargeApprovedOrder({ contactId, encounterId });
  if (r.kind === 'paid') {
    const { kind: _k, ...charge } = r;
    await settleApprovedCharge({ contactId, encounterId, charge });
    return 'paid';
  }
  if (r.kind === 'failed') { await handleChargeFailure({ contactId, encounterId, reason: r.reason }); return 'failed'; }
  if (r.kind === 'pending') return 'pending'; // the reminder job's reconcile resolves it
  if (r.kind === 'needs-review' || r.kind === 'overquote') return 'review'; // TJ already alerted by the charger
  return 'already';
}
