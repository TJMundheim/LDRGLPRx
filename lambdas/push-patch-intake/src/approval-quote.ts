// The quote half of the charge-on-approval flow, shared by prepareApproval (real orders) and quote.ts (read-only price preview),
// so the amount shown to the customer can never drift from the amount charged. Writes nothing; creates no Stripe object.
import { getStripeClient } from '@my4mlife/stripe-client';
import { buildOrderQuote, offersOpen, freeBookEligible, freeBookOpen, resolveOffer, stackKind, type OrderQuote, type QuotePromo, type QuoteLane } from '@my4mlife/push-patch-checkout';
import { checkPromo } from './promo-check';
import { lookupPartnerPromo, PARTNER_RETRY, type PartnerPromo } from './partner-ref';
import { hasPriorGlp1Order } from './glp1-history';

export interface QuoteArgs { lane: QuoteLane; skuId: string; autoShip?: boolean; mode: 'test' | 'live'; contactId: string; raw: unknown }
export type Quoted =
  | { ok: true; quote: OrderQuote; stripe: any; partnerRef?: string }
  | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Quoted => ({ ok: false, status, error });

export async function quoteOrder(a: QuoteArgs): Promise<Quoted> {
  const r = (a.raw ?? {}) as { promoCode?: unknown; ref?: unknown };
  const stripe = (await getStripeClient({ modeOverride: a.mode })) as any;
  const base = { lane: a.lane, skuId: a.skuId, mode: a.mode, autoShip: a.autoShip };
  const list = buildOrderQuote(base);
  if (!list) return fail(503, 'product not yet available');
  let price: { unit_amount?: number | null; product?: string | { id: string } | null };
  try { price = await stripe.prices.retrieve(list.priceId); } catch { price = {}; }
  if (price.unit_amount !== list.listCents) {
    console.error('[push-patch-intake] quote/price mismatch; refusing to show a wrong amount', { sku: a.skuId, mode: a.mode, quoted: list.listCents, stripe: price.unit_amount ?? null });
    return fail(503, 'Pricing is being updated. Please try again shortly.');
  }
  const productId = typeof price.product === 'string' ? price.product : (price.product?.id ?? '');
  let promo: QuotePromo | undefined;
  let partner: PartnerPromo | undefined;
  const patch = a.lane === 'push-patch';
  // promo codes and partner discounts are Push Patch only; on GLP-1 a ref is credit only
  const patchAuto = patch && a.autoShip === true; // auto-ship never stacks with a typed code or a partner discount
  const typedCode = r.promoCode !== undefined && r.promoCode !== null && r.promoCode !== '';
  if (patchAuto && typedCode) return fail(400, "Codes can't be combined with auto-ship.");
  if (patch && typedCode) {
    promo = (await checkPromo(stripe, r.promoCode, productId, list.listCents)) ?? undefined;
    if (!promo) return fail(400, "That code isn't valid for this order.");
  } else {
    try { // Stripe errors are already logged; never continue as if there were no partner
      partner = await lookupPartnerPromo(async () => stripe, r.ref);
      if (patchAuto && partner && !partner.ambassador) return fail(400, 'Auto-ship is not available with this link.');
      if (patch && !patchAuto && partner?.promotionCodeId) promo = (await checkPromo(stripe, partner.partnerRef, productId, list.listCents, true)) ?? undefined;
    } catch { return fail(503, PARTNER_RETRY); }
  }
  const partnerRef = partner?.partnerRef;
  const now = new Date();
  let hasPrior = false;
  const nyNeeds = !patch && !stackKind(a.skuId) && a.autoShip !== true && offersOpen(now); // only the New Year $50 needs it: auto-ship and stacks never read the history, so no 503 from it
  const bookNeeds = !patch && freeBookOpen(now); // the free e-book is for a first GLP order of any kind (stacks and auto-ship included); the one history read serves both
  let priorKnown = true;
  if (nyNeeds || bookNeeds) {
    try { hasPrior = await hasPriorGlp1Order(a.contactId, a.mode); } catch (e) {
      console.error('[push-patch-intake] order history read failed', { error: (e as { name?: string })?.name ?? 'Error' });
      if (nyNeeds) return fail(503, 'We could not confirm your price just now. Please try again in a minute.'); // never guess a price
      priorKnown = false; // the book is a bonus: skip it rather than block the order
    }
  }
  const offer = resolveOffer({ lane: a.lane, skuId: a.skuId, now, hasPriorGlp1Order: hasPrior, ambassador: partner?.ambassador === true, autoShip: a.autoShip === true });
  const freeBook = priorKnown && freeBookEligible({ lane: a.lane, now, hasPriorGlp1Order: hasPrior });
  const quote = buildOrderQuote({ ...base, promo, offer, partnerRef, freeBook });
  return quote ? { ok: true, quote, stripe, partnerRef } : fail(503, 'product not yet available');
}
