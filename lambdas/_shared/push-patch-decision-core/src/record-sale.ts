// Charge on approval: the sale is recorded when the card is charged, not at checkout. Reproduces the
// side effects process-event.ts ran on checkout.session.completed (Orders row, Contact -> customer + LTV,
// Touchpoint, promo/partner attribution). No customer email here (decide sends sendApprovedCharged).
// Replay-safe: the conditional Orders put is the "new order" signal, so LTV happens once.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { deriveContactId } from '@my4mlife/contact-id';
import { upsertContact } from '@my4mlife/contact-upsert';
import { getStripeClient } from '@my4mlife/stripe-client';
import { laneOfSku, isStackSku, lookupPartnerCredit } from './partner-credit';

type Charge = { amountCents: number; invoiceId?: string; subscriptionId?: string; promoHonored?: boolean };
type Deps = { ddb?: any; stripe?: any; upsert?: (ddb: any, input: any) => Promise<void>; now?: () => Date };

const isCcf = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';

export async function recordSale(a: { enc: any; contactId: string; encounterId: string; email: string; firstName?: string; charge: Charge; deps?: Deps }): Promise<{ newOrder: boolean }> {
  const { enc, charge, email } = a;
  const orderId = charge.invoiceId ?? charge.subscriptionId;
  if (!orderId) throw new Error('recordSale: charge has no invoiceId or subscriptionId');
  const ddb = a.deps?.ddb ?? DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
  const now = (a.deps?.now ?? (() => new Date()))().toISOString();
  const quote = enc.quote ?? {};
  const mode = enc.stripeMode === 'live' ? 'live' : 'test';
  const amountUSD = charge.amountCents / 100;
  const promoCode = quote.promoCode || quote.promotionCodeId ? String(quote.promoCode ?? quote.promotionCodeId).toUpperCase() : undefined;
  const box = isStackSku(quote.skuId) ? { boxNumber: 1 } : {}; // a stack's first order; payouts recompute from it
  const credit = await lookupPartnerCredit({ stripe: async () => a.deps?.stripe ?? getStripeClient({ modeOverride: enc.stripeMode }),
    promotionCodeId: quote.promotionCodeId, partnerRef: quote.partnerRef, lane: quote.lane ?? laneOfSku(quote.skuId), buyerEmail: email, refill: false, sku: quote.skuId, ...box });
  const discountUSD = promoCode ? Math.max(0, ((quote.listCents ?? charge.amountCents) - charge.amountCents) / 100) : 0;

  let newOrder = true;
  try {
    await ddb.send(new PutCommand({ TableName: 'Orders', ConditionExpression: 'attribute_not_exists(orderId)', Item: {
      orderId, contactId: a.contactId, email, amountUSD, currency: 'usd', paymentStatus: 'paid', paymentFlow: 'charge-on-approval',
      encounterId: a.encounterId, skuId: quote.skuId, ...box, mode, createdAt: now,
      ...(promoCode ? { promoCode, discountUSD, ...(quote.promotionCodeId ? { promoCodeId: quote.promotionCodeId } : {}) } : {}),
      ...credit,
      ...(quote.partnerRef ? { partnerRef: quote.partnerRef } : {}),
      ...(charge.promoHonored ? { promoHonored: true } : {}),
    } }));
  } catch (err) {
    if (!isCcf(err)) throw err;
    newOrder = false;
  }

  const sku = String(quote.skuId ?? '').trim();
  const tags = [...(promoCode ? [`promo:${promoCode}`] : []), ...(credit.partnerCode ? [`partner:${credit.partnerCode}`] : [])];
  const contactKey = email ? deriveContactId(email) : a.contactId;
  if (email) {
    await (a.deps?.upsert ?? upsertContact)(ddb, {
      email,
      ...(a.firstName ? { firstName: a.firstName } : {}),
      source: sku ? `purchase:${sku}` : 'purchase',
      ...(sku ? { skus: [sku] } : {}),
      ...(newOrder ? { amountUSD } : {}),
      ...(enc.stripeCustomerId ? { stripeCustomerId: enc.stripeCustomerId } : {}),
      ...(tags.length ? { tags } : {}),
      ...(credit.partnerCode ? { partnerCode: credit.partnerCode } : {}),
      stage: 'customer',
      event: { type: 'purchase' },
    });
  }
  await ddb.send(new UpdateCommand({ TableName: 'Contact', Key: { contactId: contactKey },
    UpdateExpression: 'SET lastPurchaseAt = :now, updatedAt = :now, hasUsedFirstPurchaseDiscount = :true',
    ExpressionAttributeValues: { ':now': now, ':true': true } }));

  try {
    await ddb.send(new PutCommand({ TableName: 'Touchpoints', ConditionExpression: 'attribute_not_exists(sk)',
      Item: { contactId: a.contactId, sk: `sale#${orderId}`, eventType: 'charge-on-approval', encounterId: a.encounterId, email, mode, ts: now } }));
  } catch (err) {
    if (!isCcf(err)) throw err;
  }

  return { newOrder };
}
