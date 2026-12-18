// Per-patient refill price (refillAuth.specialPrice, set by `push-patch-promo.mjs refill-price`). Present = it must be
// valid and match Stripe exactly, or the page refuses. It never falls back to the list price.
import { getStripeClient } from '@my4mlife/stripe-client';

export interface SpecialPrice { amountCents: number; onceId: string; recurringId: string }
type Price = { active?: boolean; currency?: string; unit_amount?: number | null; recurring?: { interval?: string; interval_count?: number } | null; metadata?: Record<string, string> | null };

const isPriceId = (v: unknown): v is string => typeof v === 'string' && v.startsWith('price_');

/** undefined = no special price (use the catalog); 'invalid' = refuse; otherwise verified against Stripe. */
export async function resolveSpecialPrice(raw: unknown, sku: string, intervalDays: number): Promise<SpecialPrice | 'invalid' | undefined> {
  if (raw === undefined) return undefined;
  const s = raw as Partial<SpecialPrice> | null;
  if (!s || !Number.isInteger(s.amountCents) || s.amountCents! <= 0 || !isPriceId(s.onceId) || !isPriceId(s.recurringId)) return 'invalid';
  try {
    const stripe = await getStripeClient();
    const [once, rec] = (await Promise.all([stripe.prices.retrieve(s.onceId), stripe.prices.retrieve(s.recurringId)])) as Price[];
    const same = (p: Price) => p.active === true && p.currency === 'usd' && p.unit_amount === s.amountCents && p.metadata?.['product'] === sku;
    const ok = same(once!) && !once!.recurring && same(rec!) && rec!.recurring?.interval === 'day' && rec!.recurring.interval_count === intervalDays;
    return ok ? (s as SpecialPrice) : 'invalid';
  } catch { return 'invalid'; }
}
