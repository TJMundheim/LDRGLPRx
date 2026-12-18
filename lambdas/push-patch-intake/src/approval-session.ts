// Charge-on-approval branch shared by pre-intake.ts and pre-intake-glp1.ts: resolve the flow, validate the
// quote against Stripe, apply the partner ref / promo / first-order offer, and build the setup-mode Checkout params. Nothing here writes to the database.
import { getStripeClient } from '@my4mlife/stripe-client';
import {
  buildOrderQuote, buildApprovalSessionParams, resolveFlow, isWalkthroughToken, offersOpen, resolveOffer, type QuotePromo, type QuoteLane,
} from '@my4mlife/push-patch-checkout';
import { checkPromo } from './promo-check';
import { lookupPartnerPromo, PARTNER_RETRY, type PartnerPromo } from './partner-ref';
import { hasPriorGlp1Order } from './glp1-history';

export const WALKTHROUGH_EXPIRED = 'This walkthrough link has expired. Ask Dr. TJ for a new one.';

/** A request carrying `w` that does not validate FAILS CLOSED (`rejected`): it must never fall back to the live flow. */
export const resolveRequestFlow = async (raw: unknown, lane: QuoteLane) => {
  const w = (raw as { w?: unknown } | null)?.w;
  const hasW = typeof w === 'string' && w !== '';
  const valid = hasW ? await isWalkthroughToken(w) : false;
  return {
    ...resolveFlow({
      lane, envLanes: process.env['CHARGE_ON_APPROVAL_LANES'],
      walkthroughValid: valid, liveMode: process.env['STRIPE_MODE'] === 'live' ? 'live' : 'test',
    }),
    rejected: hasW && !valid,
    token: valid ? (w as string) : undefined,
  };
};

export interface ApprovalArgs {
  lane: QuoteLane; skuId: string; autoShip?: boolean; mode: 'test' | 'live'; walkthrough: boolean; walkthroughToken?: string; raw: unknown;
  contactId: string; intakeId: string; screenMeta: Record<string, string>; email: string; firstName: string; phone: string;
}
type Prepared = { ok: true; params: unknown; stripe: { checkout: { sessions: { create: (p: never) => Promise<{ url?: string | null }> } } } } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Prepared => ({ ok: false, status, error });

export async function prepareApproval(a: ApprovalArgs): Promise<Prepared> {
  const r = (a.raw ?? {}) as { promoCode?: unknown; ref?: unknown; marketingConsent?: unknown };
  if (a.phone.replace(/\D/g, '').length < 10) return fail(400, 'Please enter a mobile phone number with at least 10 digits.');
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
  const patch = a.lane === 'push-patch'; // promo codes and partner discounts are Push Patch only; on GLP-1 a ref is credit only
  if (patch && r.promoCode !== undefined && r.promoCode !== null && r.promoCode !== '') {
    promo = (await checkPromo(stripe, r.promoCode, productId, list.listCents)) ?? undefined;
    if (!promo) return fail(400, "That code isn't valid for this order.");
  } else {
    try { // Stripe errors are already logged; never continue as if there were no partner
      partner = await lookupPartnerPromo(async () => stripe, r.ref);
      if (patch && partner?.promotionCodeId) promo = (await checkPromo(stripe, partner.partnerRef, productId, list.listCents, true)) ?? undefined;
    } catch { return fail(503, PARTNER_RETRY); }
  }
  const partnerRef = partner?.partnerRef;
  const now = new Date();
  let hasPrior = false;
  if (!patch && offersOpen(now)) {
    try { hasPrior = await hasPriorGlp1Order(a.contactId, a.mode); } catch (e) {
      console.error('[push-patch-intake] order history read failed; refusing to guess the price', { error: (e as { name?: string })?.name ?? 'Error' });
      return fail(503, 'We could not confirm your price just now. Please try again in a minute.');
    }
  }
  const offer = resolveOffer({ lane: a.lane, now, hasPriorGlp1Order: hasPrior, ambassador: partner?.ambassador === true });
  const quote = buildOrderQuote({ ...base, promo, offer, partnerRef });
  const params = quote && buildApprovalSessionParams(quote, {
    contactId: a.contactId, intakeId: a.intakeId, screenMeta: a.screenMeta, email: a.email, firstName: a.firstName, phone: a.phone,
    partnerRef, marketingConsent: r.marketingConsent === true, walkthrough: a.walkthrough, walkthroughToken: a.walkthroughToken,
  });
  return params ? { ok: true, params, stripe } : fail(503, 'product not yet available');
}
