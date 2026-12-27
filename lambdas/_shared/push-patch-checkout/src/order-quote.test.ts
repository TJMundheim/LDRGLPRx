import { describe, it, expect } from 'vitest';
import prices from './push-patch-prices.json';
import glp1 from './glp1-prices.json';
import { buildOrderQuote, toQuoteMetadata, fromQuoteMetadata } from './order-quote';

const pp = prices as unknown as { test: Record<string, string>; live: Record<string, string>; refill: { live: Record<string, string> } };
const g = glp1 as unknown as { test: Record<string, string>; live: Record<string, string>; refill: { test: Record<string, string>; live: Record<string, string> } };

describe('buildOrderQuote', () => {
  it('push-patch list price', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live' })!;
    expect(q).toMatchObject({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', priceId: pp.live['push-patch-nad-ghk'], listCents: 70000, amountCents: 70000, autoShip: false });
    expect(q.intervalDays).toBeUndefined();
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-motsc-ghk', mode: 'test' })!.amountCents).toBe(79500);
  });
  it('push-patch auto-ship bills the 6-week refill price, no promo, renewal at the discounted price', () => {
    const off = { offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', amountOffCents: 10000, recurring: true } as const;
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-wolverine', mode: 'live', autoShip: true, offer: off, partnerRef: 'ANN', promo: { promotionCodeId: 'p', code: 'C', couponId: 'co', amountOffCents: 5000 } })!;
    expect(q).toMatchObject({ autoShip: true, intervalDays: 42, priceId: pp.refill.live['push-patch-wolverine'], listCents: 65000, amountCents: 55000, renewalCents: 55000, offerId: 'patch-autoship-100', partnerRef: 'ANN' });
    expect(q.promotionCodeId).toBeUndefined();
    expect(fromQuoteMetadata(toQuoteMetadata(q))).toEqual(q);
  });
  it('push-patch one set carries no auto-ship fields', () => {
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-wolverine', mode: 'live' })).toMatchObject({ autoShip: false });
  });
  it('GLP-1 one-time vs auto-ship', () => {
    const once = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live' })!;
    expect(once).toMatchObject({ priceId: g.live['glp1-sema'], listCents: 32500, amountCents: 32500, autoShip: false });
    expect(once.intervalDays).toBeUndefined();
    const auto = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', autoShip: true })!;
    expect(auto).toMatchObject({ priceId: g.refill.live['glp1-sema'], amountCents: 32500, autoShip: true, intervalDays: 28 });
  });
  it.each([['glp1-sema', 32500], ['glp1-tirzep', 35000], ['glp1-reta', 39500]])('%s lists at %i cents, one-time and auto-ship', (skuId, cents) => {
    for (const autoShip of [false, true]) expect(buildOrderQuote({ lane: 'glp1', skuId, mode: 'test', autoShip })).toMatchObject({ listCents: cents, amountCents: cents });
  });
  it('GLP list cents match the Stripe price script', async () => {
    const lib = '../../../../infra/scripts/rx-refill-prices-lib.mjs';
    const { RX_PRICES, GLP1_SKUS } = await import(/* @vite-ignore */ lib);
    expect(GLP1_SKUS).toHaveLength(3);
    for (const skuId of GLP1_SKUS) {
      const q = buildOrderQuote({ lane: 'glp1', skuId, mode: 'test', autoShip: true })!;
      expect([q.listCents, q.intervalDays]).toEqual([RX_PRICES[skuId].amountCents, RX_PRICES[skuId].intervalDays]);
    }
  });
  it('$250 off', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', promo: { promotionCodeId: 'promo_1', code: 'NOEXCUSES', couponId: 'co_1', amountOffCents: 25000 } })!;
    expect(q).toMatchObject({ listCents: 70000, amountCents: 45000, promotionCodeId: 'promo_1', promoCode: 'NOEXCUSES', couponId: 'co_1' });
  });
  it('percent off rounds to cents', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-glutathione-ghk', mode: 'live', promo: { promotionCodeId: 'p', code: 'HALF', percentOff: 33.33 } })!;
    expect(q.amountCents).toBe(550 * 100 - Math.round(55000 * 0.3333));
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', promo: { promotionCodeId: 'p', code: 'H', percentOff: 50 } })!.amountCents).toBe(35000);
  });
  it('floors at 0', () => {
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-glutathione-ghk', mode: 'live', promo: { promotionCodeId: 'p', code: 'BIG', amountOffCents: 99999 } })!.amountCents).toBe(0);
  });
  it('attribution-only keeps amount, keeps promo ids', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', partnerRef: 'heritage', promo: { promotionCodeId: 'p', code: 'HER', amountOffCents: 25000, attributionOnly: true } })!;
    expect(q).toMatchObject({ amountCents: 70000, promotionCodeId: 'p', promoCode: 'HER', partnerRef: 'heritage' });
  });
  const glpOffer = { offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 } as const;
  const patchOffer = { offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', amountOffCents: 10000 } as const;
  it.each([['glp1-sema', 27500], ['glp1-tirzep', 30000], ['glp1-reta', 34500]])('first-order offer: %s quoted at %i', (skuId, cents) => {
    const q = buildOrderQuote({ lane: 'glp1', skuId, mode: 'test', autoShip: true, offer: glpOffer })!;
    expect(q).toMatchObject({ amountCents: cents, listCents: cents + 5000, offerId: 'ny27-glp-50', couponId: 'ny27-glp-50' });
    expect(q.promotionCodeId).toBeUndefined();
  });
  it('patch offer takes $100 off and keeps the ambassador ref', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'test', partnerRef: 'ANN', offer: patchOffer })!;
    expect(q).toMatchObject({ listCents: 70000, amountCents: 60000, offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', partnerRef: 'ANN' });
    expect(q.promotionCodeId).toBeUndefined();
  });
  it('a promo code and an offer never stack: the code wins', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'test', offer: patchOffer, promo: { promotionCodeId: 'p', code: 'C', couponId: 'co', amountOffCents: 5000 } })!;
    expect(q).toMatchObject({ amountCents: 65000, promotionCodeId: 'p', couponId: 'co' });
    expect(q.offerId).toBeUndefined();
  });
  it('GLP-1 ignores promo codes but keeps the partner ref for credit', () => {
    const q = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-tirzep', mode: 'test', partnerRef: 'x', promo: { promotionCodeId: 'p', code: 'C', amountOffCents: 25000 } })!;
    expect(q.amountCents).toBe(35000);
    expect(q.promotionCodeId).toBeUndefined();
    expect(q.promoCode).toBeUndefined();
    expect(q.partnerRef).toBe('x');
  });
  it('unknown sku null', () => {
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'nope', mode: 'live' })).toBeNull();
    expect(buildOrderQuote({ lane: 'glp1', skuId: 'push-patch-nad-ghk', mode: 'live' })).toBeNull();
  });
});

describe('auto-ship renewal price', () => {
  const auto = { offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountOffCents: 5000, recurring: true } as const;
  it.each([['glp1-sema', 27500], ['glp1-tirzep', 30000], ['glp1-reta', 34500]])('%s: first and renewal are %i', (skuId, cents) => {
    const q = buildOrderQuote({ lane: 'glp1', skuId, mode: 'live', autoShip: true, offer: auto })!;
    expect(q).toMatchObject({ amountCents: cents, renewalCents: cents, listCents: cents + 5000, offerId: 'glp-autoship-50' });
    expect(fromQuoteMetadata(toQuoteMetadata(q))).toEqual(q);
    expect(toQuoteMetadata(q)['q_renewalCents']).toBe(String(cents));
  });
  it('one-month and no-offer quotes carry no renewalCents', () => {
    expect(buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', autoShip: false, offer: { ...auto } })!.renewalCents).toBeUndefined();
    expect(buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', autoShip: true })!.renewalCents).toBeUndefined();
  });
});
describe('quote metadata', () => {
  const cases = [
    buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', partnerRef: 'heritage', promo: { promotionCodeId: 'p', code: 'C', couponId: 'co', amountOffCents: 25000 } })!,
    buildOrderQuote({ lane: 'glp1', skuId: 'glp1-reta', mode: 'test', autoShip: true })!,
    buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-wolverine', mode: 'test' })!,
    buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', autoShip: true, partnerRef: 'ANN', offer: { offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 } })!,
  ];
  it('a quote saved at the old $375 price round-trips unchanged', () => {
    const saved = { lane: 'glp1' as const, skuId: 'glp1-sema', mode: 'live' as const, priceId: 'price_old', listCents: 37500, amountCents: 37500, autoShip: true, intervalDays: 28 };
    expect(fromQuoteMetadata(toQuoteMetadata(saved))).toEqual(saved);
  });
  it.each(cases.map((c, i) => [i, c] as const))('round-trips %i', (_i, q) => {
    const m = toQuoteMetadata(q);
    expect(Object.keys(m).every((k) => k.startsWith('q_'))).toBe(true);
    expect(Object.values(m).every((v) => typeof v === 'string')).toBe(true);
    expect(fromQuoteMetadata(m)).toEqual(q);
  });
  it('null/invalid', () => {
    expect(fromQuoteMetadata(null)).toBeNull();
    expect(fromQuoteMetadata(undefined)).toBeNull();
    expect(fromQuoteMetadata({})).toBeNull();
    const m = toQuoteMetadata(cases[0]!);
    delete m['q_priceId'];
    expect(fromQuoteMetadata(m)).toBeNull();
  });
});

describe('freeBook flag', () => {
  it('rides the quote through metadata and is absent otherwise', async () => {
    const { buildOrderQuote, toQuoteMetadata, fromQuoteMetadata } = await import('./order-quote');
    const q = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', freeBook: true })!;
    expect(q.freeBook).toBe(true);
    expect(fromQuoteMetadata(toQuoteMetadata(q))?.freeBook).toBe(true);
    const n = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live' })!;
    expect(n.freeBook).toBeUndefined();
    expect(toQuoteMetadata(n)['q_freeBook']).toBeUndefined();
    expect(fromQuoteMetadata(toQuoteMetadata(n))?.freeBook).toBeUndefined();
  });
});
