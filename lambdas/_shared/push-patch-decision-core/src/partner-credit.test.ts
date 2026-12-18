import { describe, it, expect, vi, beforeEach } from 'vitest';
import { commissionUSD, laneOfSku, lookupPartnerCredit } from './partner-credit';

const AMB = { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email: 'amb@x.com', business: 'Amb' };
const HERITAGE = { partner: 'true', clientDiscount: '0', commission: '200', email: 'h@x.com' };
const base = { meta: AMB, lane: 'glp1' as const, buyerEmail: 'p@x.com', active: true, refill: false };
beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('laneOfSku', () => {
  it('only patches and GLPs have a commission lane', () => {
    expect(['glp1-reta', 'push-patch-wolverine', 'gut-brain-rx', '', undefined].map(laneOfSku)).toEqual(['glp1', 'push-patch', undefined, undefined, undefined]);
  });
});

describe('commissionUSD', () => {
  it('GLP uses commissionGlp1, patch uses commission', () => {
    expect(commissionUSD(base)).toBe(50);
    expect(commissionUSD({ ...base, lane: 'push-patch' })).toBe(100);
  });
  it('HERITAGE: $200 on a patch, $0 on a GLP (commissionGlp1 missing)', () => {
    expect(commissionUSD({ ...base, meta: HERITAGE, lane: 'push-patch' })).toBe(200);
    expect(commissionUSD({ ...base, meta: HERITAGE })).toBe(0);
  });
  it('own order is $0, ignoring case and spaces', () => expect(commissionUSD({ ...base, buyerEmail: ' AMB@X.com ' })).toBe(0));
  it('a refill needs an active code; a first order does not', () => {
    expect(commissionUSD({ ...base, refill: true, active: false })).toBe(0);
    expect(commissionUSD({ ...base, refill: true })).toBe(50);
    expect(commissionUSD({ ...base, active: false })).toBe(50);
  });
  it('other products, non-partner codes and bad numbers are $0', () => {
    expect(commissionUSD({ ...base, lane: undefined })).toBe(0);
    expect(commissionUSD({ ...base, meta: { ...AMB, partner: 'false' } })).toBe(0);
    expect(commissionUSD({ ...base, meta: { ...AMB, commissionGlp1: 'abc' } })).toBe(0);
    expect(commissionUSD({ ...base, meta: { ...AMB, commissionGlp1: '-5' } })).toBe(0);
  });
});

describe('lookupPartnerCredit', () => {
  const mk = (rows: any[], one?: any) => ({ promotionCodes: { retrieve: vi.fn(async () => one), list: vi.fn(async () => ({ data: rows })) } });
  const ask = (stripe: any, o: any = {}) => lookupPartnerCredit({ stripe: async () => stripe, lane: 'glp1', buyerEmail: 'p@x.com', refill: false, ...o });

  it('resolves a ref link by code text', async () => {
    const s = mk([{ code: 'AMB1', active: true, metadata: AMB }]);
    expect(await ask(s, { partnerRef: 'amb1' })).toEqual({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
    expect(s.promotionCodes.list.mock.calls[0]![0 as never]).toMatchObject({ code: 'AMB1' });
  });
  it('a promotion code id wins over the ref; a non-partner code falls back to the ref', async () => {
    const other = { code: 'GLOW', active: true, metadata: { partner: 'true', commission: '1', commissionGlp1: '7' } };
    expect(await ask(mk([{ code: 'AMB1', active: true, metadata: AMB }], other), { promotionCodeId: 'promo_1', partnerRef: 'AMB1' })).toEqual({ partnerCode: 'GLOW', partnerCommissionUSD: 7 });
    expect(await ask(mk([{ code: 'AMB1', active: true, metadata: AMB }], { code: 'SAVE', active: true, metadata: {} }), { promotionCodeId: 'promo_1', partnerRef: 'AMB1' })).toEqual({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('a reused word prefers the active partner code', async () => {
    const s = mk([{ code: 'AMB1', active: false, metadata: { ...AMB, commissionGlp1: '9' } }, { code: 'AMB1', active: true, metadata: AMB }]);
    expect(await ask(s, { partnerRef: 'AMB1', refill: true })).toEqual({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('inactive code on a refill: credited at $0, not pending', async () => {
    expect(await ask(mk([{ code: 'AMB1', active: false, metadata: AMB }]), { partnerRef: 'AMB1', refill: true })).toEqual({ partnerCode: 'AMB1', partnerCommissionUSD: 0 });
  });
  it('no code at all: nothing, and Stripe is never touched', async () => {
    const stripe = vi.fn();
    expect(await lookupPartnerCredit({ stripe, lane: 'glp1', refill: false })).toEqual({});
    expect(stripe).not.toHaveBeenCalled();
  });
  it('a plain promo code: no credit and no flag', async () => {
    expect(await ask(mk([], { code: 'SAVE', active: true, metadata: {} }), { promotionCodeId: 'promo_1' })).toEqual({});
  });
  it('Stripe failure, or a ref with no partner code behind it, is flagged and never thrown', async () => {
    const down = { promotionCodes: { list: vi.fn().mockRejectedValue(new Error('down')) } };
    expect(await ask(down, { partnerRef: 'AMB1' })).toEqual({ partnerCreditPending: true });
    expect(await lookupPartnerCredit({ stripe: async () => { throw new Error('secrets'); }, partnerRef: 'AMB1', lane: 'glp1', refill: true })).toEqual({ partnerCreditPending: true });
    expect(await ask(mk([]), { partnerRef: 'AMB1' })).toEqual({ partnerCreditPending: true });
  });
});
