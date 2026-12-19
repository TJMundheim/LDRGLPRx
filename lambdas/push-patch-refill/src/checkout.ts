import { getStripeClient } from '@my4mlife/stripe-client';
import { pushPatchEntry, refillPriceId, rxRefillPriceId, isGlp1Sku, autoshipOfferFor, PATCH_AUTOSHIP_OFFER, isRecurringCoupon, type Offer } from '@my4mlife/push-patch-checkout';
import type { SpecialPrice } from './special-price';

export type Mode = 'auto' | 'one';
export const stripeMode = (): 'test' | 'live' => (process.env.STRIPE_MODE === 'live' ? 'live' : 'test');
const base = () => process.env.REFILL_BASE_URL ?? 'https://v9svm8ds74.execute-api.us-east-2.amazonaws.com/api/push-patch-refill';
const priceFor = (sku: string, mode: Mode, product?: string): string | undefined =>
  product ? rxRefillPriceId(product, mode === 'auto' ? 'recurring' : 'once', stripeMode())
    : mode === 'auto' ? refillPriceId(sku, stripeMode()) : pushPatchEntry(sku, stripeMode())?.priceId;

/** True when a Stripe price is configured for this sku/product + mode in the current STRIPE_MODE. */
export const hasPrice = (sku: string, mode: Mode, product?: string): boolean => !!priceFor(sku, mode, product);

// product = manual-pharmacy Rx catalog id (e.g. gut-brain-rx); absent = Push Patch.
export interface Input { contactId: string; encounterId: string; sku: string; email: string; partnerRef?: string; mode: Mode; product?: string; special?: SpecialPrice; patchDiscount?: boolean }
const specialId = (i: Input): string | undefined => (i.special ? (i.mode === 'auto' ? i.special.recurringId : i.special.onceId) : undefined);
/** The auto-ship offer a reorder gets: GLP at list ($50; a stack has its own discount), Push Patch at list when the patient is eligible ($100). Special prices and Gut-Brain Rx get none. */
export const autoshipOffer = (i: Pick<Input, 'mode' | 'product' | 'special' | 'patchDiscount'>): Offer | undefined =>
  i.mode !== 'auto' || i.special ? undefined : isGlp1Sku(i.product ?? '') ? autoshipOfferFor('glp1', i.product) : !i.product && i.patchDiscount ? PATCH_AUTOSHIP_OFFER : undefined;
export const autoshipCoupon = (i: Pick<Input, 'mode' | 'product' | 'special' | 'patchDiscount'>): string | undefined => autoshipOffer(i)?.couponId;
/** The coupon must really be a valid forever coupon of the shared amount, or no checkout is created (never a full-price subscription). */
export async function autoshipCouponOk(offer: Offer): Promise<boolean> {
  try { return isRecurringCoupon(await (await getStripeClient()).coupons.retrieve(offer.couponId), offer.amountOffCents); } catch { return false; }
}
export const usdLabel = (cents: number): string => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Stripe Checkout params. Ship-to comes from the parent encounter, so no address collection. Null if the price is not configured. */
export function buildParams(i: Input): Record<string, unknown> | null {
  const price = specialId(i) ?? priceFor(i.sku, i.mode, i.product);
  if (!price) return null;
  const metadata = { kind: 'push-patch-refill', contactId: i.contactId, encounterId: i.encounterId, skuIds: i.sku,
    ...(i.partnerRef ? { partnerRef: i.partnerRef } : {}), changeAnswer: 'no', mode: i.mode,
    ...(i.product ? { fulfillment: 'manual', product: i.product } : {}) };
  return {
    mode: i.mode === 'auto' ? 'subscription' : 'payment',
    line_items: [{ price, quantity: 1 }],
    customer_email: i.email, metadata,
    ...(autoshipCoupon(i) ? { discounts: [{ coupon: autoshipCoupon(i) }] } : {}),
    success_url: `${base()}?done=1${i.product ? '&rx=1' : ''}`, cancel_url: `${base()}?done=0`,
    ...(i.mode === 'auto' ? { subscription_data: { metadata } } : { customer_creation: 'always', payment_intent_data: { receipt_email: i.email } }),
  };
}

/** Per-box price in cents from the Stripe price amount. Undefined on any failure. */
export async function priceCents(sku: string, mode: Mode, product?: string): Promise<number | undefined> {
  const id = priceFor(sku, mode, product);
  if (!id) return undefined;
  try { return (await (await getStripeClient()).prices.retrieve(id)).unit_amount ?? undefined; } catch { return undefined; }
}
/** Per-box price label like "$650". */
export async function priceLabel(sku: string, mode: Mode, product?: string): Promise<string | undefined> {
  const cents = await priceCents(sku, mode, product);
  return cents === undefined ? undefined : usdLabel(cents);
}

// The key must change whenever the params do (price, partner ref), or Stripe rejects the second click.
export async function createCheckout(i: Input, exp: number): Promise<string | null> {
  const params = buildParams(i);
  if (!params) return null;
  const s = await (await getStripeClient()).checkout.sessions.create(params as never, { idempotencyKey: `refill-${i.encounterId}-${exp}-${i.mode}${i.special ? `-${specialId(i)}` : ''}${autoshipCoupon(i) ? `-${autoshipCoupon(i)}` : ''}${i.partnerRef ? `-${i.partnerRef}` : ''}` });
  return s.url ?? null;
}
