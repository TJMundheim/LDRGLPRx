import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkPromo } from './promo-check';

const NOW = Date.parse('2026-12-03T12:00:00Z');
const row = (o: any = {}, c: any = {}) => ({ id: 'promo_1', code: 'SAVE50', active: true, expires_at: null, max_redemptions: null, times_redeemed: 0, coupon: { id: 'co_1', valid: true, amount_off: 5000, ...c }, ...o });
const stripe = (data: any[]) => ({ promotionCodes: { list: vi.fn(async () => ({ data })) } });

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW); });
afterEach(() => vi.useRealTimers());

describe('checkPromo', () => {
  it('lists active codes with the coupon expanded and returns a QuotePromo', async () => {
    const s = stripe([row()]);
    expect(await checkPromo(s, ' save50 ', 'prod_1', 70000)).toEqual({ promotionCodeId: 'promo_1', code: 'SAVE50', couponId: 'co_1', amountOffCents: 5000 });
    expect(s.promotionCodes.list).toHaveBeenCalledWith({ code: 'SAVE50', active: true, expand: ['data.coupon'] });
  });
  it('percent coupons', async () => {
    expect(await checkPromo(stripe([row({}, { amount_off: null, percent_off: 50 })]), 'SAVE50', 'p', 70000)).toMatchObject({ percentOff: 50 });
  });
  it.each([
    ['no match', []],
    ['inactive', [row({ active: false })]],
    ['expired', [row({ expires_at: NOW / 1000 - 1 })]],
    ['redeemed out', [row({ max_redemptions: 3, times_redeemed: 3 })]],
    ['coupon invalid', [row({}, { valid: false })]],
    ['other product only', [row({}, { applies_to: { products: ['prod_x'] } })]],
  ])('null when %s', async (_n, data) => { expect(await checkPromo(stripe(data as any[]), 'SAVE50', 'prod_1', 70000)).toBeNull(); });
  it('accepts a coupon restricted to this product, and an unexpired / not-maxed code', async () => {
    expect(await checkPromo(stripe([row({ expires_at: NOW / 1000 + 100, max_redemptions: 3, times_redeemed: 2 }, { applies_to: { products: ['prod_1'] } })]), 'SAVE50', 'prod_1', 70000)).not.toBeNull();
  });
  it.each([
    ['minimum above list price', [row({ restrictions: { minimum_amount: 99999999, minimum_amount_currency: 'usd' } })]],
    ['non-usd minimum', [row({ restrictions: { minimum_amount: 100, minimum_amount_currency: 'eur' } })]],
    ['first-time-transaction only', [row({ restrictions: { first_time_transaction: true } })]],
    ['partner credit-only (clientDiscount 0)', [row({ metadata: { partner: 'true', clientDiscount: '0' } })]],
  ])('null when %s', async (_n, data) => { expect(await checkPromo(stripe(data as any[]), 'SAVE50', 'prod_1', 70000)).toBeNull(); });
  it('accepts a $250-off code on a $700 product, and a minimum at or below the list price', async () => {
    expect(await checkPromo(stripe([row({ restrictions: { minimum_amount: 70000, minimum_amount_currency: 'usd', first_time_transaction: false } }, { amount_off: 25000 })]), 'SAVE50', 'prod_1', 70000)).toMatchObject({ amountOffCents: 25000 });
    expect(await checkPromo(stripe([row({ metadata: { partner: 'true', clientDiscount: '50' } })]), 'SAVE50', 'prod_1', 70000)).not.toBeNull();
  });
  it('null for malformed input without calling Stripe, and when Stripe throws', async () => {
    const s = stripe([row()]);
    expect(await checkPromo(s, 123, 'p', 70000)).toBeNull();
    expect(await checkPromo(s, 'a b!', 'p', 70000)).toBeNull();
    expect(s.promotionCodes.list).not.toHaveBeenCalled();
    expect(await checkPromo({ promotionCodes: { list: async () => { throw new Error('x'); } } }, 'SAVE50', 'p', 70000)).toBeNull();
  });
});
