// New Year first-order offers (plan: docs/plan/new-year-glp-prices-ambassadors-2026-12-18.md). Pure: the server decides, the page only displays.
// Offer ids are also the literal Stripe coupon ids (created by infra/scripts/new-year-coupons.mjs, which a test cross-checks).
import type { QuoteLane } from './order-quote';

export interface Offer { offerId: string; couponId: string; amountOffCents: number }

/** First closed instant: midnight Central after Sunday, January 10, 2027. The order date counts, not the approval date. */
const CLOSES_AT = Date.parse('2027-01-11T06:00:00Z');
const GLP: Offer = { offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 };
const PATCH: Offer = { offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', amountOffCents: 10000 };

export const offersOpen = (now: Date): boolean => now.getTime() < CLOSES_AT;

/** GLP: $50 off a first GLP order, no link needed. Patch: $100 off, only through an active ambassador link. */
export function resolveOffer(i: { lane: QuoteLane; now: Date; hasPriorGlp1Order: boolean; ambassador: boolean }): Offer | null {
  if (!offersOpen(i.now)) return null;
  if (i.lane === 'glp1') return i.hasPriorGlp1Order ? null : GLP;
  return i.ambassador ? PATCH : null;
}
