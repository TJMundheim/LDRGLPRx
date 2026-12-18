import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolvePromo, promoLine, sessionCredit } from './promo.js';

const retrieve = vi.fn();
const stripe = { promotionCodes: { retrieve } } as never;
const withDiscount = (extra: Record<string, unknown> = {}) => ({
  discounts: [{ coupon: 'push-patch-150', promotion_code: 'promo_1' }],
  total_details: { amount_discount: 15000 },
  ...extra,
});

beforeEach(() => { vi.clearAllMocks(); vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('resolvePromo', () => {
  it('returns undefined and never calls Stripe when there is no discount', async () => {
    expect(await resolvePromo(stripe, {})).toBeUndefined();
    expect(await resolvePromo(stripe, { discounts: [], total_details: { amount_discount: 0 } })).toBeUndefined();
    expect(await resolvePromo(stripe, { discounts: [{ coupon: 'c', promotion_code: null }] })).toBeUndefined();
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('resolves the id to the uppercased code text and dollars off', async () => {
    retrieve.mockResolvedValue({ code: 'wolfpack' });
    expect(await resolvePromo(stripe, withDiscount())).toEqual({ promoCode: 'WOLFPACK', discountUSD: 150 });
    expect(retrieve).toHaveBeenCalledWith('promo_1');
  });

  it('uses an expanded promotion_code object without a retrieve', async () => {
    const s = withDiscount({ discounts: [{ coupon: 'c', promotion_code: { id: 'promo_1', code: 'Alpha' } }] });
    expect(await resolvePromo(stripe, s)).toEqual({ promoCode: 'ALPHA', discountUSD: 150 });
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('falls back to the id when the retrieve fails, logging only the error name', async () => {
    retrieve.mockRejectedValue(Object.assign(new Error('boom a@b.co'), { name: 'StripeError' }));
    expect(await resolvePromo(stripe, withDiscount())).toEqual({ promoCode: 'promo_1', discountUSD: 150, partnerCreditPending: true });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('a@b.co');
  });

  it('tolerates a Stripe client with no promotionCodes resource', async () => {
    expect(await resolvePromo({} as never, withDiscount())).toEqual({ promoCode: 'promo_1', discountUSD: 150, partnerCreditPending: true });
  });
});

describe('resolvePromo partner attribution', () => {
  const partner = { code: 'glowspa', metadata: { partner: 'true', commission: '150' } };
  it('adds partnerCode + partnerCommissionUSD when the code has metadata.partner=true', async () => {
    retrieve.mockResolvedValue(partner);
    expect(await resolvePromo(stripe, withDiscount())).toEqual({ promoCode: 'GLOWSPA', discountUSD: 150, partnerCode: 'GLOWSPA', partnerCommissionUSD: 150 });
  });
  it('uses metadata on an expanded promotion_code object', async () => {
    const s = withDiscount({ discounts: [{ coupon: 'c', promotion_code: { id: 'promo_1', ...partner } }] });
    expect(await resolvePromo(stripe, s)).toMatchObject({ partnerCode: 'GLOWSPA', partnerCommissionUSD: 150 });
    expect(retrieve).not.toHaveBeenCalled();
  });
  it('non-partner codes (or partner != "true") carry no partner fields', async () => {
    retrieve.mockResolvedValue({ code: 'x', metadata: { partner: 'false', commission: '100' } });
    expect(await resolvePromo(stripe, withDiscount())).toEqual({ promoCode: 'X', discountUSD: 150 });
  });
  it('a non-numeric commission yields 0, never NaN', async () => {
    retrieve.mockResolvedValue({ code: 'x', metadata: { partner: 'true', commission: 'abc' } });
    expect(await resolvePromo(stripe, withDiscount())).toMatchObject({ partnerCode: 'X', partnerCommissionUSD: 0 });
  });
  it('retrieve failure flags the credit as pending and does not throw', async () => {
    retrieve.mockRejectedValue(new Error('down'));
    expect(await resolvePromo(stripe, withDiscount())).toEqual({ promoCode: 'promo_1', discountUSD: 150, partnerCreditPending: true });
  });
});

describe('sessionCredit (checkout-era sessions)', () => {
  const list = vi.fn();
  const st = { promotionCodes: { retrieve, list } } as never;
  const HERITAGE = { code: 'HERITAGE', active: true, metadata: { partner: 'true', clientDiscount: '0', commission: '200', email: 'h@x.com' } };
  it('a ref-only session (no discount) credits the partner', async () => {
    list.mockResolvedValue({ data: [HERITAGE] });
    expect(await sessionCredit(st, { metadata: { partnerRef: 'HERITAGE', skuIds: 'push-patch-glow' } }, 'p@x.com')).toEqual({ partnerRef: 'HERITAGE', partnerCode: 'HERITAGE', partnerCommissionUSD: 200 });
  });
  it('GLP sku uses commissionGlp1 and an own order earns 0', async () => {
    retrieve.mockResolvedValue({ code: 'amb1', metadata: { partner: 'true', commission: '100', commissionGlp1: '50', email: 'amb@x.com' } });
    const s = withDiscount({ metadata: { skuIds: 'glp1-sema' } });
    expect(await resolvePromo(stripe, s, 'p@x.com')).toMatchObject({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
    expect(await resolvePromo(stripe, s, 'AMB@x.com')).toMatchObject({ partnerCode: 'AMB1', partnerCommissionUSD: 0 });
  });
  it('no ref: nothing', async () => expect(await sessionCredit(st, { metadata: {} }, 'p@x.com')).toEqual({}));
});

describe('promoLine', () => {
  it('formats the internal-email line, empty without a promo', () => {
    expect(promoLine({ promoCode: 'WOLFPACK', discountUSD: 150 })).toBe('Promo code: WOLFPACK (&minus;$150.00)');
    expect(promoLine(undefined)).toBe('');
  });
});
