// The one rule for what a partner or ambassador earns on a paid order. Used by first orders (record-sale),
// renewals and one-box refills (order-handler-core) and the payout scripts, which import this file directly:
// keep it free of imports and of TypeScript syntax that Node cannot strip.
export type CreditLane = 'push-patch' | 'glp1';
export type PartnerCredit = { partnerCode?: string; partnerCommissionUSD?: number; partnerCreditPending?: true };
type Meta = Record<string, string> | null | undefined;
type PromoCode = { code?: string; active?: boolean; metadata?: Meta };
// sku + boxNumber matter only for GLP stacks: boxNumber 1 = the first order, n = refill n-1.
type Rule = { lane: CreditLane | undefined; buyerEmail?: string; refill: boolean; sku?: string; boxNumber?: number };

/** Commissions are paid on patches and GLPs only; every other sku has no lane. */
export const laneOfSku = (sku: string | undefined): CreditLane | undefined =>
  sku?.startsWith('glp1-') ? 'glp1' : sku?.startsWith('push-patch-') ? 'push-patch' : undefined;

/** GLP stacks. Own copy of the sku and box rules in push-patch-checkout/src/stacks.ts (a test compares them): this file stays import-free. */
export const isStackSku = (sku: string | undefined): boolean => /^glp1-(sema|tirzep|reta)-(tesa|super)$/.test(sku ?? '');
export const boxHasPatchSet = (sku: string | undefined, box: number): boolean => isStackSku(sku) && !!sku?.endsWith('-super') && Number.isInteger(box) && box >= 1 && (box - 1) % 3 < 2;

const norm = (s: string | undefined) => (s ?? '').trim().toLowerCase();
const dollars = (v: string | undefined) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };

/** Whole rule, pure. Own order = 0; a refill needs the code to still be active; a missing amount = 0.
 * A stack pays ambassadors only: the GLP amount + the tesamorelin amount + the patch amount when that box has a patch set. */
export function commissionUSD(i: Rule & { meta: Meta; active: boolean }): number {
  const m = i.meta;
  if (m?.['partner'] !== 'true' || (i.refill && !i.active)) return 0;
  if (norm(m['email']) && norm(m['email']) === norm(i.buyerEmail)) return 0;
  if (isStackSku(i.sku)) {
    if (m['type'] !== 'ambassador') return 0;
    const box = i.boxNumber ?? (i.refill ? 0 : 1); // a refill with no box on file never guesses a patch set
    return dollars(m['commissionGlp1']) + dollars(m['commissionTesa']) + (boxHasPatchSet(i.sku, box) ? dollars(m['commission']) : 0);
  }
  return dollars(i.lane === 'glp1' ? m['commissionGlp1'] : i.lane === 'push-patch' ? m['commission'] : undefined);
}

/** A code word can be reused in Stripe: take the active partner code, else the newest partner code (Stripe lists newest first). */
export const pickPartner = <T extends PromoCode>(rows: T[]): T | undefined => {
  const partners = rows.filter((p) => p.metadata?.['partner'] === 'true');
  return partners.find((p) => p.active) ?? partners[0];
};

// Short limits: this runs before fulfilment, so a slow Stripe must not use up the Lambda's time.
const QUICK = { timeout: 8000, maxNetworkRetries: 1 };

/**
 * Looks the code up in Stripe (promotion code id first, then the ref link's code). Never throws: when the credit
 * cannot be decided the order is flagged partnerCreditPending and the payouts report lists it.
 */
export async function lookupPartnerCredit(i: Rule & { stripe: () => Promise<any>; promotionCodeId?: string; partnerRef?: string }): Promise<PartnerCredit> {
  const ref = i.partnerRef?.trim().toUpperCase();
  if (!i.promotionCodeId && !ref) return {};
  try {
    const { promotionCodes } = await i.stripe();
    let hit: PromoCode | undefined = i.promotionCodeId ? pickPartner([await promotionCodes.retrieve(i.promotionCodeId, QUICK)]) : undefined;
    if (!hit && ref) {
      hit = pickPartner<PromoCode>((await promotionCodes.list({ code: ref, limit: 10 }, QUICK)).data);
      if (!hit) { console.error('[partner-credit] no partner code for ref; credit pending'); return { partnerCreditPending: true }; }
    }
    if (!hit) return {}; // an ordinary promo code
    return { partnerCode: String(hit.code ?? ref).toUpperCase(), partnerCommissionUSD: commissionUSD({ ...i, meta: hit.metadata, active: hit.active === true }) };
  } catch (err) {
    console.error('[partner-credit] lookup failed; credit pending', { error: (err as { name?: string })?.name ?? 'Error' });
    return { partnerCreditPending: true };
  }
}
