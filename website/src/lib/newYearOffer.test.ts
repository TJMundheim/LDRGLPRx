import { describe, it, expect } from 'vitest';
import { NY_OFFER_END_ISO, isNewYearOfferOpen, offerHideScript, ambassadorLineScript, GLP1_FIRST_ORDER_OFF_USD } from './newYearOffer';

describe('new year offer window', () => {
  it('ends at 2027-01-11T06:00:00Z (end of Jan 10, Central)', () => {
    expect(NY_OFFER_END_ISO).toBe('2027-01-11T06:00:00Z');
  });
  it('is open one second before and closed at the instant', () => {
    expect(isNewYearOfferOpen(new Date('2027-01-11T05:59:59Z'))).toBe(true);
    expect(isNewYearOfferOpen(new Date('2027-01-11T06:00:00Z'))).toBe(false);
    expect(isNewYearOfferOpen(new Date('2027-02-01T00:00:00Z'))).toBe(false);
  });
  it('is open today', () => {
    expect(isNewYearOfferOpen(new Date('2026-12-18T12:00:00Z'))).toBe(true);
  });
  it('first-order discount is $50', () => { expect(GLP1_FIRST_ORDER_OFF_USD).toBe(50); });
  it('the browser script hides marked elements at the same instant', () => {
    const s = offerHideScript();
    expect(s).toContain('2027-01-11T06:00:00Z');
    expect(s).toContain('data-ny-offer');
  });
  // Runs the real browser script against a fake page and reports whether the $100 line became visible.
  const shows = (search: string, now = '2026-12-20T12:00:00Z') => {
    const els = [{ hidden: true }, { hidden: true }]; // hero line + the one above the blends
    const doc = { addEventListener: (_: string, f: () => void) => f(), querySelectorAll: (q: string) => (q === '[data-pp-ambassador]' ? els : []) };
    class FakeDate extends Date { static now() { return Date.parse(now); } }
    new Function('location', 'document', 'Date', ambassadorLineScript())({ search }, doc, FakeDate);
    expect(els[0]!.hidden).toBe(els[1]!.hidden);
    return !els[0]!.hidden;
  };
  it('the $100 line needs a=1 and a well-formed ref', () => {
    expect(shows('?ref=ROBIN-1&a=1')).toBe(true);
    expect(shows('?ref=%20robin-1%20&a=1')).toBe(true); // same trim + uppercase as the stored ref
    for (const s of ['?a=1', '?a=1&ref=', '?a=1&ref=X', '?a=1&ref=bad%20code!', '?ref=ROBIN-1', '?ref=ROBIN-1&a=2', '']) expect(shows(s), s).toBe(false);
  });
  it('the $100 line stays hidden after the window closes', () => {
    expect(shows('?ref=ROBIN-1&a=1', '2027-01-11T06:00:00Z')).toBe(false);
  });
});
