// Validate a customer-typed promotion code against Stripe for the charge-on-approval quote.
// A failed rule = null (the caller says "isn't valid"). A Stripe error is also null, unless `rethrow` (partner links) is set.
import type { QuotePromo } from '@my4mlife/push-patch-checkout';

const CODE = /^[A-Z0-9_-]{2,40}$/;
type Coupon = { id: string; valid?: boolean; amount_off?: number | null; percent_off?: number | null; applies_to?: { products?: string[] } | null };
type Restrictions = { minimum_amount?: number | null; minimum_amount_currency?: string | null; first_time_transaction?: boolean | null };
type PromoRow = { id: string; code: string; active?: boolean; metadata?: Record<string, string> | null; restrictions?: Restrictions | null; expires_at?: number | null; max_redemptions?: number | null; times_redeemed?: number; coupon: Coupon };
type PromoLister = { promotionCodes: { list: (p: { code: string; active: true; expand: string[] }) => Promise<{ data: PromoRow[] }> } };

export async function checkPromo(stripe: unknown, raw: unknown, productId: string, listCents: number, rethrow = false): Promise<QuotePromo | null> {
  const code = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (!CODE.test(code)) return null;
  try {
    const p = (await (stripe as PromoLister).promotionCodes.list({ code, active: true, expand: ['data.coupon'] })).data[0];
    if (!p || p.active === false || !p.coupon || p.coupon.valid === false) return null;
    if (p.expires_at && p.expires_at * 1000 <= Date.now()) return null;
    if (p.max_redemptions && (p.times_redeemed ?? 0) >= p.max_redemptions) return null;
    // clientDiscount '0' partner codes exist only for partner credit; a typed one must never discount.
    if (p.metadata?.['clientDiscount'] === '0') return null;
    const r = p.restrictions;
    if (r?.first_time_transaction) return null; // cannot be verified before the charge
    if (r?.minimum_amount) {
      const usd = !r.minimum_amount_currency || r.minimum_amount_currency.toLowerCase() === 'usd';
      if (!usd || r.minimum_amount > listCents) return null;
    }
    const only = p.coupon.applies_to?.products;
    if (only && !only.includes(productId)) return null;
    return {
      promotionCodeId: p.id, code: p.code, couponId: p.coupon.id,
      ...(p.coupon.amount_off ? { amountOffCents: p.coupon.amount_off } : {}),
      ...(p.coupon.percent_off ? { percentOff: p.coupon.percent_off } : {}),
    };
  } catch (e) {
    console.error('[push-patch-intake] promo check failed', { error: (e as { name?: string })?.name ?? 'Error' });
    if (rethrow) throw e;
    return null;
  }
}
