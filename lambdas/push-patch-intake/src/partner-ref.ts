// Partner attribution: ?ref=CODE -> active Stripe promotion code flagged metadata.partner === 'true'.
// Unknown, inactive or malformed = undefined (checkout proceeds at list price). A Stripe error THROWS: callers answer with a
// retryable 503, because guessing "not a partner" would silently drop the customer's discount and the partner's credit.
const REF = /^[A-Z0-9-]{2,30}$/;

/** `ambassador` (metadata type=ambassador) unlocks the ambassador-link offer; legacy partners never have it. */
export interface PartnerPromo { promotionCodeId?: string; partnerRef: string; ambassador?: true }
export const PARTNER_RETRY = 'We could not confirm your link just now. Please try again in a minute.';
type PromoLister = { promotionCodes: { list: (p: { code: string; active: true; limit: 1 }) => Promise<{ data: Array<{ id: string; code?: string; metadata?: Record<string, string> | null }> }> } };

/** Trim + uppercase + validate; undefined when absent or malformed. */
export function normalizeRef(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const ref = raw.trim().toUpperCase();
  return REF.test(ref) ? ref : undefined;
}

export async function lookupPartnerPromo(getStripe: () => Promise<unknown>, raw: unknown): Promise<PartnerPromo | undefined> {
  const ref = normalizeRef(raw);
  if (!ref) return undefined;
  try {
    const stripe = (await getStripe()) as PromoLister;
    const hit = (await stripe.promotionCodes.list({ code: ref, active: true, limit: 1 })).data[0];
    if (!hit || hit.metadata?.['partner'] !== 'true') return undefined;
    const who = { partnerRef: ref, ...(hit.metadata['type'] === 'ambassador' ? { ambassador: true as const } : {}) };
    // clientDiscount '0' = no client discount: attribution only (the code is never applied at checkout).
    return hit.metadata['clientDiscount'] === '0' ? who : { promotionCodeId: hit.id, ...who };
  } catch (e) {
    console.error('[push-patch-intake] partner ref lookup failed', { error: (e as { name?: string })?.name ?? 'Error' });
    throw e;
  }
}
