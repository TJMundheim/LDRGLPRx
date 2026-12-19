// Partner credits for payouts / statements / --pay, read from the Orders table (checkout-era, charge-on-approval,
// renewals and one-box refills all write one row per payment, so each order counts exactly once).
// The commission rule is imported from the Lambda code so there is only one copy. No client identity leaves a credit.
import { createRequire } from 'node:module';
import { laneOfSku, commissionUSD, pickPartner, isStackSku } from '../../lambdas/_shared/push-patch-decision-core/src/partner-credit.ts';
import { creditsPartner } from './push-patch-partner-month.mjs';

const REFILL = 'push-patch-refill';
const REFUND_WINDOW_S = 30 * 86400; // signed agreements: a full refund within 30 days after payment cancels the commission; a later one does not
const aws = createRequire(new URL('../../lambdas/_shared/push-patch-decision-core/package.json', import.meta.url));
export const ddbLib = () => aws('@aws-sdk/lib-dynamodb');
export const makeDdb = () => ddbLib().DynamoDBDocumentClient.from(new (aws('@aws-sdk/client-dynamodb').DynamoDBClient)({ region: 'us-east-2' }));
export const refOf = (id) => String(id).slice(-6);
export const chicagoDate = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'America/Chicago' });

/** All paid Orders rows for one Stripe mode. */
export async function loadOrders({ ddb = makeDdb(), mode }) {
  const { ScanCommand } = ddbLib(), out = [];
  let ExclusiveStartKey;
  do {
    const r = await ddb.send(new ScanCommand({ TableName: 'Orders', ExclusiveStartKey,
      ProjectionExpression: 'orderId, createdAt, #m, kind, paymentStatus, skuId, sku, boxNumber, refillStatus, amountUSD, email, partnerCode, partnerRef, partnerCommissionUSD, partnerCreditPending, promoCode, promoCodeId',
      FilterExpression: '#m = :m AND paymentStatus = :paid', ExpressionAttributeNames: { '#m': 'mode' }, ExpressionAttributeValues: { ':m': mode, ':paid': 'paid' } }));
    out.push(...(r.Items ?? []));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return out;
}
/** gte/lte are unix seconds, both inclusive (see monthBounds). */
export const inRange = (orders, { gte, lte } = {}) => orders.filter((o) => {
  const t = Date.parse(o.createdAt);
  return (gte === undefined || t >= gte * 1000) && (lte === undefined || t < (lte + 1) * 1000);
});

/** The Stripe charge behind an order id: cs_ (Checkout), in_ (invoice) or sub_ (its first invoice). */
export async function stripeOrder(stripe, id) {
  if (id.startsWith('cs_')) {
    const session = await stripe.checkout.sessions.retrieve(id, { expand: ['payment_intent.latest_charge', 'invoice.charge'] });
    return { session, sku: session.metadata?.skuIds?.trim(), charge: session.payment_intent?.latest_charge ?? session.invoice?.charge };
  }
  if (id.startsWith('in_')) return { charge: (await stripe.invoices.retrieve(id, { expand: ['charge'] })).charge };
  if (id.startsWith('sub_')) {
    for await (const inv of stripe.invoices.list({ subscription: id, limit: 100, expand: ['data.charge'] })) if (inv.billing_reason === 'subscription_create') return { charge: inv.charge };
    return {};
  }
  throw new Error(`Order ...${refOf(id)}: unknown order id type, cannot check for a refund`);
}
export const fullyRefunded = (ch, amountCents) => !!ch?.refunded || (amountCents > 0 && (ch?.amount_refunded ?? 0) >= amountCents);

/** Newest `created` (unix seconds) in a Stripe list, 0 when empty. */
export async function newest(items) { let t = 0; for await (const x of items) t = Math.max(t, x.created ?? 0); return t; }

/** Every dispute on the charge is closed as won, so the money stayed with us. */
async function disputesWon(stripe, charge) {
  let n = 0;
  for await (const d of stripe.disputes.list({ charge, limit: 100 })) { if (d.status !== 'won') return false; n++; }
  return n > 0;
}

/** A paid GLP stack refill that went to the provider instead of shipping, or that stopped before its box was known. Other products count as before. */
const stackNotShipped = (o, sku) => o.kind === REFILL && isStackSku(sku) && (o.refillStatus === 'routed' || (o.boxNumber === undefined && !!o.refillStatus && o.refillStatus !== 'pharmacy-order-pending'));

/** One credit per partner order. `refunded` = full refund inside the window, `held` = disputed and not won, or a stack refill that did not ship: neither is owed. `review` = a person should look. */
export async function creditOrders({ stripe, partners, orders }) {
  const out = [];
  for (const o of orders) {
    let code = o.partnerCode ?? o.partnerRef, info, partner, review;
    const recorded = !!o.partnerCode && o.partnerCommissionUSD !== undefined && !o.partnerCreditPending;
    if (!code && o.partnerCreditPending) { // the promo code could not be read when the card was charged
      partner = partners.find((p) => [o.promoCodeId, o.promoCode].includes(p.id) || p.code === o.promoCode);
      if (!partner) continue; // an ordinary promo code
    } else if (!code && o.orderId.startsWith('cs_') && o.kind !== REFILL) { // checkout-era row written before credits were stored
      info = await stripeOrder(stripe, o.orderId);
      partner = partners.find((p) => creditsPartner(p, info.session));
    }
    code = String(code ?? partner?.code ?? '').toUpperCase();
    if (!code) continue;
    partner ??= pickPartner(partners.filter((p) => p.code === code));
    const sku = o.skuId ?? o.sku;
    const credit = { code, orderId: o.orderId, at: Date.parse(o.createdAt), gross: Math.round((o.amountUSD ?? 0) * 100) };
    if (recorded && !o.partnerCommissionUSD) { out.push({ ...credit, sku, cents: 0, refunded: false }); continue; } // $0: nothing to check
    info ??= await stripeOrder(stripe, o.orderId);
    credit.sku = sku ?? info.sku;
    if (recorded) credit.cents = Math.round(o.partnerCommissionUSD * 100);
    else {
      credit.cents = partner ? 100 * commissionUSD({ meta: partner.metadata, active: partner.active === true, lane: laneOfSku(credit.sku), buyerEmail: o.email, refill: o.kind === REFILL, sku: credit.sku, boxNumber: o.boxNumber }) : 0;
      if (!partner) review = `no partner code ${code} in Stripe`;
      else if (o.partnerCode || o.partnerRef || o.partnerCreditPending) review = 'credit was not recorded when the card was charged; recomputed now';
      if (partner && o.kind === REFILL && credit.sku?.endsWith('-super') && isStackSku(credit.sku) && o.boxNumber === undefined) review = [review, 'no box number on this super stack refill, so no patch commission was counted'].filter(Boolean).join('; ');
    }
    if (!recorded && stackNotShipped(o, credit.sku)) { credit.cents = 0; credit.held = true; review = 'paid GLP stack refill, not known to have shipped: settle it (ship or refund), then record the credit by hand'; }
    const ch = info.charge, notes = review ? [review] : [];
    if (!ch && credit.gross > 0) notes.push('no Stripe charge found, so a refund could not be ruled out');
    if (fullyRefunded(ch, credit.gross)) { // the date it became a full refund decides
      credit.refundedAt = ch.id ? await newest(stripe.refunds.list({ charge: ch.id, limit: 100 })) : 0;
      credit.refunded = credit.refundedAt <= (ch.created ?? credit.at / 1000) + REFUND_WINDOW_S;
      if (!credit.refunded) notes.push('refunded in full more than 30 days after payment, so the commission stands');
    }
    if (ch?.disputed && !(await disputesWon(stripe, ch.id))) { credit.held = true; notes.push('the charge is disputed (chargeback); decide by hand'); }
    out.push({ refunded: false, ...credit, chargeId: ch?.id, ...(notes.length ? { review: notes.join('; ') } : {}) });
  }
  return out;
}
export const owed = (credits) => credits.filter((c) => !c.refunded && !c.held && c.cents > 0);
