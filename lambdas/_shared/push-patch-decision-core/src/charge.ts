// Charge on approval: charges the saved card for an approved order. One-time = invoice (+promo) paid
// off-session; GLP-1 auto-ship = subscription. Idempotency key on every Stripe create/pay.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getStripeClient } from '@my4mlife/stripe-client';

export type ChargeResult =
  | { kind: 'paid'; amountCents: number; invoiceId?: string; subscriptionId?: string; promoHonored?: boolean }
  | { kind: 'failed'; reason: 'card_declined' | 'requires_action' | 'other'; message: string }
  | { kind: 'already'; chargeStatus: string }
  | { kind: 'overquote'; totalCents: number };

type Deps = { stripe?: any; ddb?: any; now?: () => Date };
const TABLE = () => process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
const KIND = 'approval-charge';
const isCcf = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';
const isStripeErr = (e: any) => typeof e?.type === 'string' && e.type.startsWith('Stripe');
const idOf = (v: any): string | undefined => (typeof v === 'string' ? v : v?.id) || undefined;

function classify(e: any): 'card_declined' | 'requires_action' | 'other' {
  if (e.code === 'card_declined') return 'card_declined';
  if (e.code === 'invoice_payment_intent_requires_action' || e.code === 'authentication_required') return 'requires_action';
  return 'other';
}

export async function chargeApprovedOrder(a: { contactId: string; encounterId: string; deps?: Deps }): Promise<ChargeResult> {
  const ddb = a.deps?.ddb ?? DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
  const nowIso = (a.deps?.now ?? (() => new Date()))().toISOString();
  const Key = { contactId: a.contactId, sk: `encounter#${a.encounterId}` };
  const set = async (fields: Record<string, unknown>) => {
    const keys = Object.keys(fields);
    await ddb.send(new UpdateCommand({ TableName: TABLE(), Key,
      UpdateExpression: `SET ${[...keys.map((k) => `${k} = :${k}`), 'updatedAt = :updatedAt'].join(', ')}`,
      ExpressionAttributeValues: { ...Object.fromEntries(keys.map((k) => [`:${k}`, fields[k]])), ':updatedAt': nowIso } }));
  };

  const enc = (await ddb.send(new GetCommand({ TableName: TABLE(), Key }))).Item;
  if (!enc || enc.paymentFlow !== 'charge-on-approval') throw new Error('not a charge-on-approval encounter');
  const quote = enc.quote;
  if (!quote?.priceId) throw new Error('encounter has no quote');

  let attempt: number;
  try {
    const r = await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, ReturnValues: 'ALL_NEW',
      UpdateExpression: 'SET chargeStatus = :charging, chargeAttempt = if_not_exists(chargeAttempt, :zero) + :one, updatedAt = :now',
      ConditionExpression: 'chargeStatus IN (:awaiting, :failed)',
      ExpressionAttributeValues: { ':charging': 'charging', ':zero': 0, ':one': 1, ':now': nowIso, ':awaiting': 'awaiting-approval', ':failed': 'failed' } }));
    attempt = Number(r?.Attributes?.chargeAttempt ?? (enc.chargeAttempt ?? 0) + 1);
  } catch (e) {
    if (!isCcf(e)) throw e;
    const cur = (await ddb.send(new GetCommand({ TableName: TABLE(), Key }))).Item;
    return { kind: 'already', chargeStatus: String(cur?.chargeStatus ?? enc.chargeStatus ?? 'unknown') };
  }

  const stripe = a.deps?.stripe ?? await getStripeClient({ modeOverride: enc.stripeMode });
  const idem = (step: string) => ({ idempotencyKey: `approval:${a.encounterId}:${attempt}:${step}` });
  const customer = enc.stripeCustomerId;
  const meta = { kind: KIND, contactId: a.contactId, encounterId: a.encounterId, skuIds: quote.skuId, lane: quote.lane };
  let invoiceId: string | undefined = enc.chargeInvoiceId;
  let promoHonored = false;

  try {
    if (quote.autoShip) {
      const sub = await stripe.subscriptions.create({
        customer, items: [{ price: quote.priceId }], default_payment_method: enc.paymentMethodId, off_session: true,
        payment_behavior: 'error_if_incomplete', expand: ['latest_invoice'],
        metadata: { ...meta, fulfillment: 'manual', product: quote.skuId, ...(quote.partnerRef ? { partnerRef: quote.partnerRef } : {}) },
      }, idem('subscription'));
      const amount = Number(sub.latest_invoice?.amount_paid ?? quote.amountCents);
      const inv = idOf(sub.latest_invoice);
      await set({ chargeStatus: 'paid', chargedAt: nowIso, chargedCents: amount, chargeSubscriptionId: sub.id, ...(inv ? { chargeInvoiceId: inv } : {}) });
      return { kind: 'paid', amountCents: amount, ...(inv ? { invoiceId: inv } : {}), subscriptionId: sub.id };
    }

    // Reuse the open invoice from a failed attempt; a void/uncollectible one is replaced.
    let reuse = false;
    if (invoiceId) {
      const old = await stripe.invoices.retrieve(invoiceId);
      if (old.status === 'paid') {
        await set({ chargeStatus: 'paid', chargedAt: nowIso, chargedCents: Number(old.amount_paid ?? old.total), chargeInvoiceId: invoiceId });
        return { kind: 'paid', amountCents: Number(old.amount_paid ?? old.total), invoiceId };
      }
      reuse = old.status === 'open';
    }
    if (!reuse) {
      const make = async (withPromo: boolean) => {
        const inv = await stripe.invoices.create({
          customer, collection_method: 'charge_automatically', auto_advance: false, pending_invoice_items_behavior: 'exclude',
          ...(withPromo && quote.promotionCodeId ? { discounts: [{ promotion_code: quote.promotionCodeId }] } : {}), metadata: meta,
        }, idem(withPromo ? 'invoice' : 'invoice-nopromo'));
        await stripe.invoiceItems.create(withPromo
          ? { customer, price: quote.priceId, invoice: inv.id }
          : { customer, amount: quote.amountCents, currency: 'usd', description: `Order ${quote.skuId}`, invoice: inv.id },
        idem(withPromo ? 'item' : 'item-nopromo'));
        return inv.id as string;
      };
      let draftId: string;
      try { draftId = await make(true); } catch (e: any) {
        if (!(quote.promotionCodeId && isStripeErr(e) && /promotion|coupon/i.test(String(e.message)))) throw e;
        promoHonored = true; draftId = await make(false);
      }
      const fin = await stripe.invoices.finalizeInvoice(draftId);
      invoiceId = draftId;
      await set({ chargeInvoiceId: draftId });
      if (Number(fin.total) > quote.amountCents) {
        await stripe.invoices.voidInvoice(draftId);
        await set({ chargeStatus: 'failed', chargeFailedAt: nowIso, chargeFailReason: 'overquote' });
        return { kind: 'overquote', totalCents: Number(fin.total) };
      }
    }
    const paid = await stripe.invoices.pay(invoiceId, { payment_method: enc.paymentMethodId, off_session: true }, idem('pay'));
    if (paid.status !== 'paid') throw Object.assign(new Error('invoice not paid'), { type: 'StripeError', code: 'invoice_not_paid' });
    const amount = Number(paid.amount_paid ?? quote.amountCents);
    await set({ chargeStatus: 'paid', chargedAt: nowIso, chargedCents: amount, chargeInvoiceId: invoiceId, ...(promoHonored ? { promoHonored: true } : {}) });
    return { kind: 'paid', amountCents: amount, invoiceId, ...(promoHonored ? { promoHonored: true } : {}) };
  } catch (e: any) {
    if (!isStripeErr(e)) throw e;
    const reason = classify(e);
    await set({ chargeStatus: 'failed', chargeFailedAt: nowIso, chargeFailReason: reason });
    return { kind: 'failed', reason, message: String(e.message ?? '') };
  }
}
