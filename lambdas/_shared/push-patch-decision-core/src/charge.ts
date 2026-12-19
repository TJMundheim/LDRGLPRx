// Charge on approval: charges the saved card for an approved order. One-time = invoice (+promo) paid
// off-session; GLP-1 auto-ship = subscription. Idempotency key on every Stripe create/pay.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getStripeClient } from '@my4mlife/stripe-client';
import { alertTj } from './emails';

export type ChargeResult =
  | { kind: 'paid'; amountCents: number; invoiceId?: string; subscriptionId?: string; promoHonored?: boolean }
  | { kind: 'failed'; reason: 'card_declined' | 'requires_action' | 'other'; message: string }
  | { kind: 'already'; chargeStatus: string }
  | { kind: 'overquote'; totalCents: number }
  | { kind: 'pending'; message: string } // ambiguous Stripe error: chargeStatus stays 'charging'; the reconcile sweep resolves it
  | { kind: 'needs-review'; reason: string }; // not a card problem: TJ alerted, patient not emailed

type Deps = { stripe?: any; ddb?: any; now?: () => Date };
const TABLE = () => process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
const KIND = 'approval-charge';
const isCcf = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';
const isStripeErr = (e: any) => typeof e?.type === 'string' && e.type.startsWith('Stripe');
const idOf = (v: any): string | undefined => (typeof v === 'string' ? v : v?.id) || undefined;

const CARD_CODES = ['card_declined', 'invoice_payment_intent_requires_action', 'authentication_required'];
const isCardErr = (e: any) => e.type === 'StripeCardError' || CARD_CODES.includes(e.code);
// Deterministic Stripe rejections (bad price, missing customer, auth): a person must look. Anything else is ambiguous.
const isConfigErr = (e: any) => ['StripeInvalidRequestError', 'StripePermissionError', 'StripeAuthenticationError', 'StripeIdempotencyError'].includes(e.type);

function classify(e: any): 'card_declined' | 'requires_action' | 'other' {
  if (e.code === 'card_declined') return 'card_declined';
  if (e.code === 'invoice_payment_intent_requires_action' || e.code === 'authentication_required') return 'requires_action';
  return 'other';
}

export type ExistingCharge =
  | { state: 'none' }
  | { state: 'paid'; amountCents: number; invoiceId?: string; subscriptionId?: string }
  | { state: 'payable'; invoiceId: string; draft: boolean; totalCents: number; subscriptionId?: string };

// What Stripe already holds for this encounter's approval charge (survives a lost chargeInvoiceId/chargeSubscriptionId).
// Also used by the reconcile sweep. Matches on metadata.encounterId + kind 'approval-charge'.
export async function findExistingCharge(stripe: any, enc: any): Promise<ExistingCharge> {
  const customer = enc.stripeCustomerId;
  const encounterId = String(enc.sk ?? '').replace(/^encounter#/, '');
  const mine = (o: any) => o?.metadata?.kind === KIND && o?.metadata?.encounterId === encounterId;
  const quoted = Number(enc.quote?.amountCents ?? 0);
  const fromInvoice = async (raw: any, subscriptionId?: string): Promise<ExistingCharge> => {
    const inv = typeof raw === 'string' ? await stripe.invoices.retrieve(raw) : raw;
    if (!inv?.id) return { state: 'none' };
    const sub = subscriptionId ? { subscriptionId } : {};
    if (inv.status === 'paid') return { state: 'paid', amountCents: Number(inv.amount_paid ?? inv.total ?? quoted), invoiceId: inv.id, ...sub };
    if (inv.status === 'open') return { state: 'payable', invoiceId: inv.id, draft: false, totalCents: Number(inv.total ?? quoted), ...sub };
    if (inv.status === 'draft' && Number(inv.total ?? 0) > 0) return { state: 'payable', invoiceId: inv.id, draft: true, totalCents: Number(inv.total), ...sub };
    return { state: 'none' };
  };
  if (enc.quote?.autoShip) {
    const subs = (await stripe.subscriptions.list({ customer, status: 'all', limit: 20, expand: ['data.latest_invoice'] })).data.filter(mine);
    const live = subs.find((x: any) => x.status === 'active' || x.status === 'trialing');
    if (live) {
      const li = live.latest_invoice;
      return { state: 'paid', amountCents: Number(li?.amount_paid ?? quoted), subscriptionId: live.id, ...(idOf(li) ? { invoiceId: idOf(li) } : {}) };
    }
    const open = subs.find((x: any) => x.status === 'incomplete' || x.status === 'past_due');
    return open?.latest_invoice ? fromInvoice(open.latest_invoice, open.id) : { state: 'none' };
  }
  const invs = (await stripe.invoices.list({ customer, limit: 20 })).data.filter(mine);
  const paid = invs.find((i: any) => i.status === 'paid' && Number(i.amount_paid ?? 0) > 0);
  if (paid) return fromInvoice(paid);
  for (const i of invs) { const r = await fromInvoice(i); if (r.state === 'payable') return r; }
  return { state: 'none' };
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

  const alertReview = async (reason: string, detail: string) => {
    await set({ chargeStatus: 'needs-review', chargeFailedAt: nowIso, chargeReviewReason: reason });
    try { await alertTj('[ACTION NEEDED] Approved order not charged: needs review', `An approved order was NOT charged and needs a person.\n\nReason: ${reason}\n${detail}\nContact: ${a.contactId}\nEncounter: ${a.encounterId}`, enc.stripeMode === 'test'); }
    catch { console.error('[charge] needs-review alert failed', { encounterId: a.encounterId }); }
    return { kind: 'needs-review', reason } as ChargeResult;
  };
  if (!quote?.priceId || !enc.stripeCustomerId || !enc.paymentMethodId) return alertReview('missing-quote-or-card', 'The encounter has no quote, customer or saved card.');

  const stripe = a.deps?.stripe ?? await getStripeClient({ modeOverride: enc.stripeMode });
  const idem = (step: string) => ({ idempotencyKey: `approval:${a.encounterId}:${attempt}:${step}` });
  const customer = enc.stripeCustomerId;
  const meta = { kind: KIND, contactId: a.contactId, encounterId: a.encounterId, skuIds: quote.skuId, lane: quote.lane };
  let promoHonored = false;

  const markPaid = async (amount: number, inv?: string, sub?: string) => {
    await set({ chargeStatus: 'paid', chargedAt: nowIso, chargedCents: amount, ...(inv ? { chargeInvoiceId: inv } : {}), ...(sub ? { chargeSubscriptionId: sub } : {}), ...(promoHonored ? { promoHonored: true } : {}) });
    return { kind: 'paid', amountCents: amount, ...(inv ? { invoiceId: inv } : {}), ...(sub ? { subscriptionId: sub } : {}), ...(promoHonored ? { promoHonored: true } : {}) } as ChargeResult;
  };
  // An offer is a coupon, a promo code a promotion code; the quote carries one or neither. A quote with renewalCents (glp-autoship-50) uses a `forever` coupon on the subscription, so every refill is discounted;
  // an older `once` offer (ny27-glp-50) discounts only the first invoice and renews at list, as those quotes said.
  const discount = quote.offerId ? { coupon: quote.couponId } : quote.promotionCodeId ? { promotion_code: quote.promotionCodeId } : undefined;
  const discounts = discount ? { discounts: [discount] } : {};
  const overquote = async (total: number, detail: string): Promise<ChargeResult> => {
    await alertReview('overquote', `Stripe total ${total} cents exceeds the quote of ${quote.amountCents} cents; ${detail} and nothing was charged.`);
    return { kind: 'overquote', totalCents: total };
  };
  // Finalize (if still a draft) and guard against an invoice above the quote. Returns an overquote result or null.
  const guardTotal = async (id: string, draft: boolean): Promise<ChargeResult | null> => {
    const total = draft ? Number((await stripe.invoices.finalizeInvoice(id)).total) : -1;
    if (draft) await set({ chargeInvoiceId: id });
    if (draft && total > quote.amountCents) {
      await stripe.invoices.voidInvoice(id);
      return overquote(total, 'the invoice was voided');
    }
    return null;
  };
  const payInvoice = async (id: string, sub?: string) => {
    const paid = await stripe.invoices.pay(id, { payment_method: enc.paymentMethodId, off_session: true }, idem('pay'));
    if (paid.status !== 'paid') throw Object.assign(new Error('invoice not paid'), { type: 'StripeError', code: 'invoice_not_paid' });
    return markPaid(Number(paid.amount_paid ?? quote.amountCents), id, sub);
  };

  try {
    let invoiceId: string | undefined = enc.chargeInvoiceId;
    let subId: string | undefined;
    let draft = false;
    if (quote.autoShip || !invoiceId) {
      const ex = await findExistingCharge(stripe, { ...enc, sk: Key.sk });
      if (ex.state === 'paid') return markPaid(ex.amountCents, ex.invoiceId, ex.subscriptionId);
      if (ex.state === 'payable') { invoiceId = ex.invoiceId; subId = ex.subscriptionId; draft = ex.draft; if (subId) await set({ chargeSubscriptionId: subId }); }
    }
    if (invoiceId && !draft) {
      const old = await stripe.invoices.retrieve(invoiceId);
      if (old.status === 'paid') return markPaid(Number(old.amount_paid ?? old.total), invoiceId, subId);
      if (old.status !== 'open') invoiceId = undefined; // void/uncollectible: replaced below
      else if (Number(old.total) > quote.amountCents) { await stripe.invoices.voidInvoice(invoiceId); return overquote(Number(old.total), 'the invoice was voided'); }
    }
    if (!invoiceId && quote.autoShip) {
      // Creating the subscription charges at once, so price the first invoice beforehand. A missing total also refuses.
      const items = [{ price: quote.priceId }];
      if (quote.renewalCents !== undefined) { // the quote promised discounted refills (GLP $50, Push Patch $100): the coupon must really repeat, or refuse before any charge
        const c = await stripe.coupons.retrieve(quote.couponId);
        if (c?.duration !== 'forever' || c?.valid === false || Number(c?.amount_off) !== Number(quote.listCents) - Number(quote.renewalCents))
          return alertReview('coupon-not-recurring', `Coupon ${quote.couponId} is not a valid forever coupon for the ${quote.renewalCents}-cent renewal price; no subscription was created.`);
      }
      const total = Number((await stripe.invoices.createPreview({ customer, subscription_details: { items }, ...discounts })).total);
      if (!(total <= quote.amountCents)) return overquote(total, 'no subscription was created');
      const sub = await stripe.subscriptions.create({
        customer, items, ...discounts, default_payment_method: enc.paymentMethodId, off_session: true,
        payment_behavior: 'error_if_incomplete', expand: ['latest_invoice'],
        metadata: { ...meta, ...(quote.lane === 'glp1' ? { fulfillment: 'manual', product: quote.skuId } : {}), ...(quote.partnerRef ? { partnerRef: quote.partnerRef } : {}) },
      }, idem('subscription'));
      return markPaid(Number(sub.latest_invoice?.amount_paid ?? quote.amountCents), idOf(sub.latest_invoice), sub.id);
    }
    if (!invoiceId) {
      const make = async (withPromo: boolean) => {
        const inv = await stripe.invoices.create({
          customer, collection_method: 'charge_automatically', auto_advance: false, pending_invoice_items_behavior: 'exclude',
          ...(withPromo ? discounts : {}), metadata: meta,
        }, idem(withPromo ? 'invoice' : 'invoice-nopromo'));
        await stripe.invoiceItems.create(withPromo
          ? { customer, price: quote.priceId, invoice: inv.id }
          : { customer, amount: quote.amountCents, currency: 'usd', description: `Order ${quote.skuId}`, invoice: inv.id },
        idem(withPromo ? 'item' : 'item-nopromo'));
        return inv.id as string;
      };
      try { invoiceId = await make(true); } catch (e: any) {
        if (!(discount && isStripeErr(e) && /promotion|coupon/i.test(String(e.message)))) throw e;
        promoHonored = true; invoiceId = await make(false);
      }
      draft = true;
    }
    const over = await guardTotal(invoiceId, draft);
    if (over) return over;
    return await payInvoice(invoiceId, subId);
  } catch (e: any) {
    if (!isStripeErr(e)) throw e;
    if (isCardErr(e)) {
      const reason = classify(e);
      await set({ chargeStatus: 'failed', chargeFailedAt: nowIso, chargeFailReason: reason });
      return { kind: 'failed', reason, message: String(e.message ?? '') };
    }
    if (isConfigErr(e)) return alertReview('stripe-rejected', `Stripe rejected the request (${String(e.code ?? e.type)}).`);
    return { kind: 'pending', message: String(e.message ?? '') }; // leave 'charging'; reconcile reads Stripe
  }
}
