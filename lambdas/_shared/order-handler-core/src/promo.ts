// Promotion-code attribution for paid sessions. Stripe puts `discounts` and
// `total_details.amount_discount` on the session without any expand.
import { commissionUSD, laneOfSku, lookupPartnerCredit, type PartnerCredit } from '@my4mlife/push-patch-decision-core';

type Stripeish = { promotionCodes?: { retrieve: (id: string) => Promise<{ code?: string; active?: boolean; metadata?: Record<string, string> | null }> } };
type PromoSession = {
  discounts?: Array<{ coupon?: unknown; promotion_code?: string | { id?: string; code?: string; metadata?: Record<string, string> | null } | null }> | null;
  total_details?: { amount_discount?: number | null } | null;
  metadata?: Record<string, string> | null;
};
export type Promo = { promoCode: string; discountUSD: number } & PartnerCredit;

// Checkout-era partner coupons only apply to Push Patch products, so a session with no sku is a patch.
const laneOf = (s: PromoSession) => (s.metadata?.['skuIds'] ? laneOfSku(s.metadata['skuIds'].trim()) : 'push-patch');

/** Code text (uppercase) + dollars off, or undefined when no promotion code was used. Retrieve failure falls back to the id and flags the partner credit. */
export async function resolvePromo(stripe: unknown, session: PromoSession, buyerEmail?: string): Promise<Promo | undefined> {
  const pc = session.discounts?.[0]?.promotion_code;
  if (!pc) return undefined;
  const discountUSD = (session.total_details?.amount_discount ?? 0) / 100;
  const id = typeof pc === 'string' ? pc : (pc.id ?? '');
  let code = typeof pc === 'string' ? undefined : pc.code;
  let metadata = typeof pc === 'string' ? undefined : pc.metadata;
  if (!code && typeof pc === 'string') {
    try {
      const r = await (stripe as Stripeish).promotionCodes!.retrieve(pc);
      code = r.code;
      metadata = r.metadata;
    } catch (err) {
      console.error('[order-handler] promotion code lookup failed; using id', { error: (err as { name?: string })?.name ?? 'Error' });
    }
  }
  if (!code && !id) return undefined;
  if (!code) return { promoCode: id, discountUSD, partnerCreditPending: true }; // lookup failed: it may be a partner code
  const promoCode = code.toUpperCase();
  if (metadata?.['partner'] === 'true') {
    return { promoCode, discountUSD, partnerCode: promoCode, partnerCommissionUSD: commissionUSD({ meta: metadata, active: true, lane: laneOf(session), buyerEmail, refill: false }) };
  }
  return { promoCode, discountUSD };
}

/** Ref-link credit for a paid session (no discount code involved). Never throws; see lookupPartnerCredit. */
export async function sessionCredit(stripe: unknown, session: PromoSession, buyerEmail?: string): Promise<PartnerCredit & { partnerRef?: string }> {
  const partnerRef = session.metadata?.['partnerRef'];
  if (!partnerRef) return {};
  return { partnerRef, ...(await lookupPartnerCredit({ stripe: async () => stripe, partnerRef, lane: laneOf(session), buyerEmail, refill: false })) };
}

/** HTML line for internal order emails; empty when no promo. */
export const promoLine = (p: Promo | undefined): string =>
  p ? `Promo code: ${p.promoCode.replace(/[<>&"']/g, '')} (&minus;$${p.discountUSD.toFixed(2)})` : '';
