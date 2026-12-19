// New Year first-order offers (plan: docs/plan/new-year-glp-prices-ambassadors-2026-12-18.md). Pure: the server decides, the page only displays.
// Offer ids are also the literal Stripe coupon ids (created by infra/scripts/new-year-coupons.mjs, which a test cross-checks).
import type { QuoteLane } from './order-quote';

/** recurring: the coupon is `forever`, so every auto-ship renewal is discounted too (the quote then carries renewalCents). */
export interface Offer { offerId: string; couponId: string; amountOffCents: number; recurring?: boolean }

/** First closed instant: midnight Central after Sunday, January 10, 2027. The order date counts, not the approval date. */
const CLOSES_AT = Date.parse('2027-01-11T06:00:00Z');
const GLP: Offer = { offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 };
/** Dr. TJ 2026-12-18: auto-ship keeps the $50 on every order, any customer, any date. Coupon duration is `forever`. */
const AUTOSHIP: Offer = { offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountOffCents: 5000, recurring: true };
/** Dr. TJ 2026-12-18: patch auto-ship is $100 off every order, everyone, any date (plan patch-autoship-100). Never stacks with a code or the ambassador $100. */
const PATCH_AUTOSHIP: Offer = { offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', amountOffCents: 10000, recurring: true };
const PATCH: Offer = { offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', amountOffCents: 10000 };

export const GLP_AUTOSHIP_OFFER: Offer = AUTOSHIP;
export const PATCH_AUTOSHIP_OFFER: Offer = PATCH_AUTOSHIP;
/** The auto-ship offer of a lane (null = that lane has none). */
export const autoshipOfferFor = (lane: QuoteLane): Offer => (lane === 'glp1' ? AUTOSHIP : PATCH_AUTOSHIP);

/** True only for a usable `forever` coupon of exactly this amount: anything else would not discount every renewal. */
export const isRecurringCoupon = (c: { duration?: string; valid?: boolean; amount_off?: number | null; currency?: string | null } | null | undefined, amountOffCents: number): boolean =>
  !!c && c.duration === 'forever' && c.valid !== false && c.amount_off === amountOffCents && (c.currency === undefined || c.currency === 'usd');

export const offersOpen = (now: Date): boolean => now.getTime() < CLOSES_AT;

/** GLP auto-ship: $50 off every order, always. GLP one month: $50 off a first order until Jan 10, no link needed. Patch: $100 off, only through an active ambassador link. */
export function resolveOffer(i: { lane: QuoteLane; now: Date; hasPriorGlp1Order: boolean; ambassador: boolean; autoShip?: boolean }): Offer | null {
  if (i.autoShip === true) return autoshipOfferFor(i.lane); // never stacks: it replaces the New Year offer and the ambassador $100
  if (!offersOpen(i.now)) return null;
  if (i.lane === 'glp1') return i.hasPriorGlp1Order ? null : GLP;
  return i.ambassador ? PATCH : null;
}
