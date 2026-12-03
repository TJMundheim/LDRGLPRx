import { describe, it, expect } from 'vitest';
import prices from './push-patch-prices.json';
import glp1 from './glp1-prices.json';
import { buildOrderQuote, toQuoteMetadata, fromQuoteMetadata } from './order-quote';

const pp = prices as unknown as { test: Record<string, string>; live: Record<string, string> };
const g = glp1 as unknown as { test: Record<string, string>; live: Record<string, string>; refill: { test: Record<string, string>; live: Record<string, string> } };

describe('buildOrderQuote', () => {
  it('push-patch list price', () => {
    const q = buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live' })!;
    expect(q).toMatchObject({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', priceId: pp.live['push-patch-nad-ghk'], listCents: 70000, amountCents: 70000, autoShip: false });
    expect(q.intervalDays).toBeUndefined();
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-motsc-ghk', mode: 'test' })!.amountCents).toBe(79500);
  });
  it('push-patch never auto-ships', () => {
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-wolverine', mode: 'live', autoShip: true })!.autoShip).toBe(false);
  });
  it('GLP-1 one-time vs auto-ship', () => {
    const once = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live' })!;
    expect(once).toMatchObject({ priceId: g.live['glp1-sema'], listCents: 37500, amountCents: 37500, autoShip: false });
    expect(once.intervalDays).toBeUndefined();
    const auto = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'live', autoShip: true })!;
    expect(auto).toMatchObject({ priceId: g.refill.live['glp1-sema'], amountCents: 37500, autoShip: true, intervalDays: 28 });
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
  it('GLP-1 ignores promo and partner', () => {
    const q = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-tirzep', mode: 'test', partnerRef: 'x', promo: { promotionCodeId: 'p', code: 'C', amountOffCents: 25000 } })!;
    expect(q.amountCents).toBe(37500);
    expect(q.promotionCodeId).toBeUndefined();
    expect(q.promoCode).toBeUndefined();
    expect(q.partnerRef).toBeUndefined();
  });
  it('unknown sku null', () => {
    expect(buildOrderQuote({ lane: 'push-patch', skuId: 'nope', mode: 'live' })).toBeNull();
    expect(buildOrderQuote({ lane: 'glp1', skuId: 'push-patch-nad-ghk', mode: 'live' })).toBeNull();
  });
});

describe('quote metadata', () => {
  const cases = [
    buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', partnerRef: 'heritage', promo: { promotionCodeId: 'p', code: 'C', couponId: 'co', amountOffCents: 25000 } })!,
    buildOrderQuote({ lane: 'glp1', skuId: 'glp1-reta', mode: 'test', autoShip: true })!,
    buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-wolverine', mode: 'test' })!,
  ];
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
