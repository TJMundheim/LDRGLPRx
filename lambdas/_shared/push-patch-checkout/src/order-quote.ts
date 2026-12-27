// Pure order quote: what a patient is quoted at checkout and what is later charged on approval.
// Price ids come from the price JSON; the JSON carries no amounts, so list cents live in the maps below.
import { laneEntry } from './lanes';
import { refillPriceId } from './push-patch';
import { STACK_LIST_CENTS } from './stacks';
import type { Offer } from './offers';

export type QuoteLane = 'push-patch' | 'glp1';
export interface QuotePromo { promotionCodeId: string; code: string; couponId?: string; amountOffCents?: number; percentOff?: number; attributionOnly?: boolean }
export interface OrderQuote { lane: QuoteLane; skuId: string; mode: 'test' | 'live'; priceId: string; listCents: number; amountCents: number; autoShip: boolean; intervalDays?: number; renewalCents?: number; promotionCodeId?: string; promoCode?: string; couponId?: string; offerId?: string; partnerRef?: string; freeBook?: boolean }

// Mirrors infra/scripts/stripe-push-patch-prices.mjs BLENDS (priceUsd * 100). Keep in sync.
const PUSH_PATCH_INTERVAL_DAYS = 42; // the recurring refill price is every 6 weeks
const PUSH_PATCH_LIST_CENTS: Record<string, number> = {
  'push-patch-nad-ghk': 70000,
  'push-patch-bpc-nad-ghk': 65000,
  'push-patch-kpv-nad-ghk': 65000,
  'push-patch-nad-motsc-ghk': 79500,
  'push-patch-enhanced-glow': 65000,
  'push-patch-wolverine': 65000,
  'push-patch-glutathione-ghk': 55000,
};
// Mirrors infra/scripts/rx-refill-prices-lib.mjs (a test cross-checks it): same price one-time and every 28 days.
const GLP1_LIST_CENTS: Record<string, number> = { 'glp1-sema': 32500, 'glp1-tirzep': 35000, 'glp1-reta': 39500, ...STACK_LIST_CENTS };
const GLP1_INTERVAL_DAYS = 28;

export function buildOrderQuote(i: { lane: QuoteLane; skuId: string; mode: 'test' | 'live'; autoShip?: boolean; promo?: QuotePromo | null; offer?: Offer | null; partnerRef?: string; freeBook?: boolean }): OrderQuote | null {
  const glp1 = i.lane === 'glp1';
  const autoShip = i.autoShip === true; // patch auto-ship (2026-12-18) bills the 6-week refill price
  const entry = laneEntry(i.lane, i.skuId, i.mode, autoShip);
  const priceId = !glp1 && autoShip ? refillPriceId(i.skuId, i.mode) : entry?.priceId;
  const listCents = glp1 ? GLP1_LIST_CENTS[i.skuId] : PUSH_PATCH_LIST_CENTS[i.skuId];
  if (!entry || !priceId || listCents === undefined) return null;
  const q: OrderQuote = { lane: i.lane, skuId: i.skuId, mode: i.mode, priceId, listCents, amountCents: listCents, autoShip };
  if (autoShip) q.intervalDays = glp1 ? GLP1_INTERVAL_DAYS : PUSH_PATCH_INTERVAL_DAYS;
  const p = glp1 || autoShip ? null : i.promo; // promo codes are one-set Push Patch only: auto-ship never stacks
  if (p) {
    if (!p.attributionOnly) {
      let off = p.amountOffCents ?? 0;
      if (p.percentOff) off += Math.round((listCents * p.percentOff) / 100);
      q.amountCents = Math.max(0, listCents - off);
    }
    q.promotionCodeId = p.promotionCodeId;
    q.promoCode = p.code;
    if (p.couponId) q.couponId = p.couponId;
  } else if (i.offer) { // never stacks with a promo code
    q.amountCents = Math.max(0, listCents - i.offer.amountOffCents);
    q.couponId = i.offer.couponId;
    q.offerId = i.offer.offerId;
    if (autoShip && i.offer.recurring) q.renewalCents = q.amountCents; // forever coupon: every refill is discounted
  }
  if (i.partnerRef) q.partnerRef = i.partnerRef;
  if (i.freeBook === true && glp1) q.freeBook = true; // free e-book on a first GLP order; decided by the caller
  return q;
}

export function toQuoteMetadata(q: OrderQuote): Record<string, string> {
  const raw: Record<string, string | number | boolean | undefined> = {
    q_lane: q.lane, q_skuId: q.skuId, q_mode: q.mode, q_priceId: q.priceId,
    q_listCents: q.listCents, q_amountCents: q.amountCents, q_autoShip: q.autoShip,
    q_intervalDays: q.intervalDays, q_renewalCents: q.renewalCents, q_promotionCodeId: q.promotionCodeId, q_promoCode: q.promoCode,
    q_couponId: q.couponId, q_offerId: q.offerId, q_partnerRef: q.partnerRef, q_freeBook: q.freeBook === true ? true : undefined,
  };
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (v !== undefined) out[k] = String(v);
  return out;
}

export function fromQuoteMetadata(m: Record<string, string> | null | undefined): OrderQuote | null {
  if (!m) return null;
  const lane = m['q_lane'];
  const mode = m['q_mode'];
  const listCents = Number(m['q_listCents']);
  const amountCents = Number(m['q_amountCents']);
  if ((lane !== 'push-patch' && lane !== 'glp1') || (mode !== 'test' && mode !== 'live')) return null;
  if (!m['q_skuId'] || !m['q_priceId'] || !m['q_listCents'] || !m['q_amountCents']) return null;
  if (!Number.isFinite(listCents) || !Number.isFinite(amountCents)) return null;
  if (m['q_autoShip'] !== 'true' && m['q_autoShip'] !== 'false') return null;
  const q: OrderQuote = { lane, skuId: m['q_skuId'], mode, priceId: m['q_priceId'], listCents, amountCents, autoShip: m['q_autoShip'] === 'true' };
  if (m['q_intervalDays']) q.intervalDays = Number(m['q_intervalDays']);
  if (m['q_renewalCents'] && Number.isFinite(Number(m['q_renewalCents']))) q.renewalCents = Number(m['q_renewalCents']);
  if (m['q_promotionCodeId']) q.promotionCodeId = m['q_promotionCodeId'];
  if (m['q_promoCode']) q.promoCode = m['q_promoCode'];
  if (m['q_couponId']) q.couponId = m['q_couponId'];
  if (m['q_offerId']) q.offerId = m['q_offerId'];
  if (m['q_partnerRef']) q.partnerRef = m['q_partnerRef'];
  if (m['q_freeBook'] === 'true') q.freeBook = true;
  return q;
}
