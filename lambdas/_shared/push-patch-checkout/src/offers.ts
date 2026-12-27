// New Year first-order offers (plan: docs/plan/new-year-glp-prices-ambassadors-2026-12-18.md). Pure: the server decides, the page only displays.
// Offer ids are also the literal Stripe coupon ids (created by infra/scripts/new-year-coupons.mjs, which a test cross-checks).
import type { QuoteLane } from './order-quote';
import { STACK_OFF_CENTS, stackKind, type StackKind } from './stacks';

/** recurring: the coupon is `forever`, so every auto-ship renewal is discounted too (the quote then carries renewalCents). */
export interface Offer { offerId: string; couponId: string; amountOffCents: number; recurring?: boolean }

/** First closed instant: midnight Central after Friday, January 15, 2027. The order date counts, not the approval date. */
const CLOSES_AT = Date.parse('2027-01-16T06:00:00Z');
const GLP: Offer = { offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 };
/** Dr. TJ 2026-12-18: auto-ship keeps the $50 on every order, any customer, any date. Coupon duration is `forever`. */
const AUTOSHIP: Offer = { offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountOffCents: 5000, recurring: true };
/** Dr. TJ 2026-12-18: patch auto-ship is $100 off every order, everyone, any date (plan patch-autoship-100). Never stacks with a code or the ambassador $100. */
const PATCH_AUTOSHIP: Offer = { offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', amountOffCents: 10000, recurring: true };
const PATCH: Offer = { offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', amountOffCents: 10000 };
/** GLP stacks (TJ 2026-12-18): auto-ship takes the stack discount off every order; no end date. */
const STACK_AUTOSHIP: Record<StackKind, Offer> = {
  tesa: { offerId: 'glp-tesa-autoship-75', couponId: 'glp-tesa-autoship-75', amountOffCents: STACK_OFF_CENTS.tesa, recurring: true },
  super: { offerId: 'glp-super-autoship-100', couponId: 'glp-super-autoship-100', amountOffCents: STACK_OFF_CENTS.super, recurring: true },
};
/** The same discount on a one-month stack ordered through an active ambassador. No end date, no first-order rule. */
const STACK_AMBASSADOR: Record<StackKind, Offer> = {
  tesa: { offerId: 'glp-tesa-ambassador-75', couponId: 'glp-tesa-ambassador-75', amountOffCents: STACK_OFF_CENTS.tesa },
  super: { offerId: 'glp-super-ambassador-100', couponId: 'glp-super-ambassador-100', amountOffCents: STACK_OFF_CENTS.super },
};

export const GLP_AUTOSHIP_OFFER: Offer = AUTOSHIP;
export const PATCH_AUTOSHIP_OFFER: Offer = PATCH_AUTOSHIP;
/** The auto-ship offer of a sku. Always pass the sku on the glp1 lane: a stack has its own discount. */
export const autoshipOfferFor = (lane: QuoteLane, skuId?: string): Offer => {
  if (lane !== 'glp1') return PATCH_AUTOSHIP;
  const kind = stackKind(skuId);
  return kind ? STACK_AUTOSHIP[kind] : AUTOSHIP;
};

/** True only for a usable `forever` coupon of exactly this amount: anything else would not discount every renewal. */
export const isRecurringCoupon = (c: { duration?: string; valid?: boolean; amount_off?: number | null; currency?: string | null } | null | undefined, amountOffCents: number): boolean =>
  !!c && c.duration === 'forever' && c.valid !== false && c.amount_off === amountOffCents && (c.currency === undefined || c.currency === 'usd');

export const offersOpen = (now: Date): boolean => now.getTime() < CLOSES_AT;

/** GLP auto-ship: $50 off every order, always. GLP one month: $50 off a first order until Jan 15, no link needed. Patch: $100 off, only through an active ambassador link.
 * Stack: its auto-ship discount, or the same amount on one month through an active ambassador; never the New Year $50. */
export function resolveOffer(i: { lane: QuoteLane; skuId?: string; now: Date; hasPriorGlp1Order: boolean; ambassador: boolean; autoShip?: boolean }): Offer | null {
  if (i.autoShip === true) return autoshipOfferFor(i.lane, i.skuId); // never stacks: it replaces the New Year offer and the ambassador $100
  const stack = i.lane === 'glp1' ? stackKind(i.skuId) : null;
  if (stack) return i.ambassador ? STACK_AMBASSADOR[stack] : null;
  if (!offersOpen(i.now)) return null;
  if (i.lane === 'glp1') return i.hasPriorGlp1Order ? null : GLP;
  return i.ambassador ? PATCH : null;
}

/** Free "Count Yourself Skinny" e-book (TJ 2026-12-27): first closed instant is midnight Central after Sunday, January 31, 2027. The order date counts. */
export const FREE_BOOK_CLOSES_AT = Date.parse('2027-02-01T06:00:00Z');
export const freeBookOpen = (now: Date): boolean => now.getTime() < FREE_BOOK_CLOSES_AT;

/** A customer's first GLP order in the window gets the book. Refills, auto-ship renewals (they never pass through here) and Push Patch do not. */
export const freeBookEligible = (i: { lane: QuoteLane; now: Date; hasPriorGlp1Order: boolean; isRefill?: boolean }): boolean =>
  i.lane === 'glp1' && !i.isRefill && !i.hasPriorGlp1Order && freeBookOpen(i.now);
