import { describe, it, expect } from 'vitest';
import { offersOpen, resolveOffer, isRecurringCoupon } from './offers';

const OPEN = new Date('2026-12-20T12:00:00Z');
const LAST = new Date('2027-01-16T05:59:59Z'); // 2027-01-15 23:59:59 Central
const CLOSED = new Date('2027-01-16T06:00:00Z');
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
  it.each([GLP, PATCH])('open through 11:59:59 p.m. Central on January 15, gone one second later', (i) => {
    expect(resolveOffer({ ...i, now: LAST })).not.toBeNull();
    expect(resolveOffer({ ...i, now: new Date(CLOSED.getTime() - 1) })).not.toBeNull();
    expect(resolveOffer({ ...i, now: CLOSED })).toBeNull();
  });
  it('offersOpen matches the same boundary', () => {
    expect(offersOpen(LAST)).toBe(true);
    expect(offersOpen(CLOSED)).toBe(false);
  });

  const AS = { ...GLP, autoShip: true };
  const AUTO = { offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountOffCents: 5000, recurring: true };
  it('GLP auto-ship: always the $50 forever offer, any date, prior order or link', () => {
    expect(resolveOffer(AS)).toEqual(AUTO);
    expect(resolveOffer({ ...AS, now: CLOSED, hasPriorGlp1Order: true, ambassador: true })).toEqual(AUTO);
    expect(resolveOffer({ ...AS, now: new Date('2028-06-01T00:00:00Z') })).toEqual(AUTO);
  });
  it('GLP one month and patch rules are unchanged by autoShip false/undefined', () => {
    expect(resolveOffer({ ...GLP, autoShip: false })?.offerId).toBe('ny27-glp-50');
    expect(resolveOffer({ ...GLP, now: CLOSED })).toBeNull();
    expect(resolveOffer({ ...PATCH, autoShip: false })?.offerId).toBe('ny27-patch-100');
  });
});
describe('patch auto-ship', () => {
  const PA = { lane: 'push-patch' as const, now: OPEN, hasPriorGlp1Order: false, ambassador: false, autoShip: true };
  const AUTO = { offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', amountOffCents: 10000, recurring: true };
  it('always $100 forever: any date, with or without an ambassador link, never the ambassador offer on top', () => {
    expect(resolveOffer(PA)).toEqual(AUTO);
    expect(resolveOffer({ ...PA, ambassador: true })).toEqual(AUTO);
    expect(resolveOffer({ ...PA, now: CLOSED })).toEqual(AUTO);
    expect(resolveOffer({ ...PA, ambassador: true, now: new Date('2028-01-01T00:00:00Z') })).toEqual(AUTO);
  });
  it('one set is unchanged: ambassador $100 in the window, nothing otherwise', () => {
    expect(resolveOffer({ ...PA, autoShip: false, ambassador: true })?.offerId).toBe('ny27-patch-100');
    expect(resolveOffer({ ...PA, autoShip: false })).toBeNull();
  });
  it('GLP auto-ship is still its own offer', () => {
    expect(resolveOffer({ ...PA, lane: 'glp1' })?.offerId).toBe('glp-autoship-50');
  });
});
describe('isRecurringCoupon', () => {
  const ok = { duration: 'forever', valid: true, amount_off: 5000, currency: 'usd' };
  it('accepts only a valid forever coupon of exactly the amount', () => {
    expect(isRecurringCoupon(ok, 5000)).toBe(true);
    for (const bad of [{ ...ok, duration: 'once' }, { ...ok, valid: false }, { ...ok, amount_off: 4000 }, { ...ok, currency: 'cad' }, null, undefined]) expect(isRecurringCoupon(bad as never, 5000)).toBe(false);
  });
});

import { freeBookEligible, freeBookOpen, FREE_BOOK_CLOSES_AT } from './offers';
describe('freeBookEligible', () => {
  const base = { lane: 'glp1' as const, now: new Date('2027-01-05T12:00:00Z'), hasPriorGlp1Order: false };
  it('first GLP order in the window qualifies', () => expect(freeBookEligible(base)).toBe(true));
  it('prior GLP order, refill and Push Patch do not', () => {
    expect(freeBookEligible({ ...base, hasPriorGlp1Order: true })).toBe(false);
    expect(freeBookEligible({ ...base, isRefill: true })).toBe(false);
    expect(freeBookEligible({ ...base, lane: 'push-patch' })).toBe(false);
  });
  it('open at 05:59:59Z on Feb 1 (Jan 31 11:59:59 p.m. Central), closed at 06:00:00Z', () => {
    expect(FREE_BOOK_CLOSES_AT).toBe(Date.parse('2027-02-01T06:00:00Z'));
    expect(freeBookEligible({ ...base, now: new Date('2027-02-01T05:59:59Z') })).toBe(true);
    expect(freeBookEligible({ ...base, now: new Date('2027-02-01T06:00:00Z') })).toBe(false);
    expect(freeBookOpen(new Date('2027-02-01T06:00:00Z'))).toBe(false);
  });
  it('still open after the New Year $50 closed', () => expect(freeBookEligible({ ...base, now: new Date('2027-01-20T12:00:00Z') })).toBe(true));
});
