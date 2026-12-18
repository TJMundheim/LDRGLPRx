// Monthly partner views shared by statements / connect / payouts: America/Chicago month bounds,
// per-partner order rows built from Orders credits (no client identity ever leaves a row).
import { readFileSync } from 'node:fs';
import { pickPartner } from '../../lambdas/_shared/push-patch-decision-core/src/partner-credit.ts';
import { RX_PRODUCTS } from '../../lambdas/_shared/push-patch-decision-core/src/rx-products.ts';
const TZ = 'America/Chicago';
const promoId = (d) => (typeof d.promotion_code === 'string' ? d.promotion_code : d.promotion_code?.id);

function chicagoMidnight(y, m) { // first of month 00:00 CT -> unix seconds (DST-safe)
  const want = `${y}-${String(m).padStart(2, '0')}-01 00:00:00`;
  for (const off of [5, 6]) {
    const t = Date.UTC(y, m - 1, 1) + off * 3600e3;
    if (new Date(t).toLocaleString('sv-SE', { timeZone: TZ, hourCycle: 'h23' }) === want) return t / 1000;
  }
  throw new Error(`Could not resolve ${want} ${TZ}`);
}
export function monthBounds(month) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month ?? '');
  if (!m) throw new Error('--month must be YYYY-MM');
  const y = Number(m[1]), n = Number(m[2]);
  return { gte: chicagoMidnight(y, n), lte: (n === 12 ? chicagoMidnight(y + 1, 1) : chicagoMidnight(y, n + 1)) - 1 };
}

export const parseBlends = (src) => Object.fromEntries([...src.matchAll(/skuId:\s*'([^']+)',\s*name:\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
/** Product names by sku: patches from the website data, GLPs from the refill catalog. */
export const loadBlendNames = (root) => ({ ...Object.fromEntries(Object.entries(RX_PRODUCTS).map(([k, v]) => [k, v.name])), ...parseBlends(readFileSync(`${root}/website/src/data/pushPatch.ts`, 'utf8')) });

/** Checkout-era sessions only: a session counts for a partner by its discount promotion code, or (clientDiscount '0' partners only) by metadata.partnerRef. */
export function creditsPartner(partner, s) {
  if ((s.discounts ?? []).some((d) => promoId(d) === partner.id)) return true;
  return partner.metadata?.clientDiscount === '0' && !!partner.code && s.metadata?.partnerRef === partner.code;
}

/** Statement rows for one partner: not refunded or disputed, earning more than $0, oldest first. */
export function monthRows(partner, credits, names) {
  return credits
    .filter((c) => c.code === partner.code && !c.refunded && !c.held && c.cents > 0)
    .sort((a, b) => a.at - b.at)
    .map((c) => ({ date: new Date(c.at).toLocaleDateString('sv-SE', { timeZone: TZ }), blend: names[c.sku] ?? 'My4MLife order', orderRef: String(c.orderId).slice(-6), cents: c.cents }));
}
export const partnerCents = (rows) => rows.reduce((a, r) => a + r.cents, 0);

export async function loadPartners(stripe, onlyCode) {
  const out = [];
  for await (const p of stripe.promotionCodes.list({ limit: 100, ...(onlyCode ? { code: onlyCode } : {}) })) if (p.metadata?.partner === 'true') out.push(p);
  return out;
}
/** A reused code word appears once: the active partner code, else the newest. */
export const uniquePartners = (partners) => [...new Set(partners.map((p) => p.code))].map((c) => pickPartner(partners.filter((p) => p.code === c)));
