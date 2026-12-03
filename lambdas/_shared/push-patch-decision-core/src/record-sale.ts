// Charge on approval: the sale is recorded when the card is charged, not at checkout. Reproduces the
// side effects process-event.ts ran on checkout.session.completed (Orders row, Contact -> customer + LTV,
// Touchpoint, promo/partner attribution). No customer email here (decide sends sendApprovedCharged).
// Replay-safe: the conditional Orders put is the "new order" signal, so LTV happens once.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { deriveContactId } from '@my4mlife/contact-id';
import { upsertContact } from '@my4mlife/contact-upsert';
import { getStripeClient } from '@my4mlife/stripe-client';

type Charge = { amountCents: number; invoiceId?: string; subscriptionId?: string; promoHonored?: boolean };
type Deps = { ddb?: any; stripe?: any; upsert?: (ddb: any, input: any) => Promise<void>; now?: () => Date };
type Attribution = { promoCode: string; partnerCode?: string; partnerCommissionUSD?: number };

const isCcf = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';

/** Same partner rule as order-handler-core promo.ts: Stripe promo metadata partner=true + commission. */
async function attribution(quote: any, stripe: () => Promise<any>): Promise<Attribution | undefined> {
  if (!quote?.promoCode && !quote?.promotionCodeId) return undefined;
  const promoCode = String(quote.promoCode ?? quote.promotionCodeId).toUpperCase();
  if (!quote.promotionCodeId) return { promoCode };
  try {
    const r = await (await stripe()).promotionCodes.retrieve(quote.promotionCodeId);
    if (r?.metadata?.['partner'] === 'true') {
      const c = Number(r.metadata['commission']);
      return { promoCode, partnerCode: promoCode, partnerCommissionUSD: Number.isFinite(c) ? c : 0 };
    }
  } catch (err) {
    console.error('[record-sale] promotion code lookup failed; no partner credit', { error: (err as { name?: string })?.name ?? 'Error' });
  }
  return { promoCode };
}

export async function recordSale(a: { enc: any; contactId: string; encounterId: string; email: string; firstName?: string; charge: Charge; deps?: Deps }): Promise<{ newOrder: boolean }> {
  const { enc, charge, email } = a;
  const orderId = charge.invoiceId ?? charge.subscriptionId;
  if (!orderId) throw new Error('recordSale: charge has no invoiceId or subscriptionId');
  const ddb = a.deps?.ddb ?? DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
  const now = (a.deps?.now ?? (() => new Date()))().toISOString();
  const quote = enc.quote ?? {};
  const mode = enc.stripeMode === 'live' ? 'live' : 'test';
  const amountUSD = charge.amountCents / 100;
  const promo = await attribution(quote, async () => a.deps?.stripe ?? getStripeClient({ modeOverride: enc.stripeMode }));
  const discountUSD = promo ? Math.max(0, ((quote.listCents ?? charge.amountCents) - charge.amountCents) / 100) : 0;

  let newOrder = true;
  try {
    await ddb.send(new PutCommand({ TableName: 'Orders', ConditionExpression: 'attribute_not_exists(orderId)', Item: {
      orderId, contactId: a.contactId, email, amountUSD, currency: 'usd', paymentStatus: 'paid', paymentFlow: 'charge-on-approval',
      encounterId: a.encounterId, skuId: quote.skuId, mode, createdAt: now,
      ...(promo ? { promoCode: promo.promoCode, discountUSD, ...(quote.promotionCodeId ? { promoCodeId: quote.promotionCodeId } : {}),
        ...(promo.partnerCode ? { partnerCode: promo.partnerCode, partnerCommissionUSD: promo.partnerCommissionUSD } : {}) } : {}),
      ...(quote.partnerRef ? { partnerRef: quote.partnerRef } : {}),
      ...(charge.promoHonored ? { promoHonored: true } : {}),
    } }));
  } catch (err) {
    if (!isCcf(err)) throw err;
    newOrder = false;
  }

  const sku = String(quote.skuId ?? '').trim();
  const contactKey = email ? deriveContactId(email) : a.contactId;
  if (email) {
    await (a.deps?.upsert ?? upsertContact)(ddb, {
      email,
      ...(a.firstName ? { firstName: a.firstName } : {}),
      source: sku ? `purchase:${sku}` : 'purchase',
      ...(sku ? { skus: [sku] } : {}),
      ...(newOrder ? { amountUSD } : {}),
      ...(enc.stripeCustomerId ? { stripeCustomerId: enc.stripeCustomerId } : {}),
      ...(promo ? { tags: [`promo:${promo.promoCode}`, ...(promo.partnerCode ? [`partner:${promo.partnerCode}`] : [])] } : {}),
      ...(promo?.partnerCode ? { partnerCode: promo.partnerCode } : {}),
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
