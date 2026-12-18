import { describe, it, expect } from 'vitest';
import { offersOpen, resolveOffer } from './offers';

const OPEN = new Date('2026-12-20T12:00:00Z');
const LAST = new Date('2027-01-11T05:59:59Z'); // 2027-01-10 23:59:59 Central
const CLOSED = new Date('2027-01-11T06:00:00Z');
const GLP = { lane: 'glp1' as const, now: OPEN, hasPriorGlp1Order: false, ambassador: false };
const PATCH = { lane: 'push-patch' as const, now: OPEN, hasPriorGlp1Order: false, ambassador: true };

describe('resolveOffer', () => {
  it('GLP: $50 off a first GLP order, no link needed', () => {
    expect(resolveOffer(GLP)).toEqual({ offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', amountOffCents: 5000 });
  });
  it('GLP: an ambassador link does not change the $50', () => {
    expect(resolveOffer({ ...GLP, ambassador: true })?.amountOffCents).toBe(5000);
  });
  it('GLP: none for a returning GLP patient', () => {
    expect(resolveOffer({ ...GLP, hasPriorGlp1Order: true })).toBeNull();
  });
  it('patch: $100 off only with an active ambassador ref', () => {
    expect(resolveOffer(PATCH)).toEqual({ offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', amountOffCents: 10000 });
    expect(resolveOffer({ ...PATCH, ambassador: false })).toBeNull();
  });
  it('patch: a past GLP order is irrelevant', () => {
    expect(resolveOffer({ ...PATCH, hasPriorGlp1Order: true })?.offerId).toBe('ny27-patch-100');
  });
  it.each([GLP, PATCH])('open through 11:59:59 p.m. Central on January 10, gone one second later', (i) => {
    expect(resolveOffer({ ...i, now: LAST })).not.toBeNull();
    expect(resolveOffer({ ...i, now: new Date(CLOSED.getTime() - 1) })).not.toBeNull();
    expect(resolveOffer({ ...i, now: CLOSED })).toBeNull();
  });
  it('offersOpen matches the same boundary', () => {
    expect(offersOpen(LAST)).toBe(true);
    expect(offersOpen(CLOSED)).toBe(false);
  });
});
