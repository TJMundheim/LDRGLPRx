import { describe, it, expect } from 'vitest';
import { NY_OFFER_END_ISO, isNewYearOfferOpen, offerHideScript, ambassadorLineScript, FREE_BOOK_END_ISO, FREE_BOOK_LINE, isFreeBookOpen, freeBookHideScript, GLP1_FIRST_ORDER_OFF_USD } from './newYearOffer';

describe('new year offer window', () => {
  it('ends at 2027-01-16T06:00:00Z (end of Jan 15, Central)', () => {
    expect(NY_OFFER_END_ISO).toBe('2027-01-16T06:00:00Z');
  });
  it('is open one second before and closed at the instant', () => {
    expect(isNewYearOfferOpen(new Date('2027-01-16T05:59:59Z'))).toBe(true);
    expect(isNewYearOfferOpen(new Date('2027-01-16T06:00:00Z'))).toBe(false);
    expect(isNewYearOfferOpen(new Date('2027-02-01T00:00:00Z'))).toBe(false);
  });
  it('is open today', () => {
    expect(isNewYearOfferOpen(new Date('2026-12-18T12:00:00Z'))).toBe(true);
  });
  it('first-order discount is $50', () => { expect(GLP1_FIRST_ORDER_OFF_USD).toBe(50); });
  it('the browser script hides marked elements at the same instant', () => {
    const s = offerHideScript();
    expect(s).toContain('2027-01-16T06:00:00Z');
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
    expect(shows('?ref=ROBIN-1&a=1', '2027-01-16T06:00:00Z')).toBe(false);
  });
});

describe('free e-book display window', () => {
  it('ends at 2027-02-01T06:00:00Z (end of Jan 31, Central)', () => { expect(FREE_BOOK_END_ISO).toBe('2027-02-01T06:00:00Z'); });
  it('is open one second before and closed at the instant, and outlives the $50 offer', () => {
    expect(isFreeBookOpen(new Date('2027-02-01T05:59:59Z'))).toBe(true);
    expect(isFreeBookOpen(new Date('2027-02-01T06:00:00Z'))).toBe(false);
    expect(isFreeBookOpen(new Date('2027-01-20T12:00:00Z'))).toBe(true);
    expect(isNewYearOfferOpen(new Date('2027-01-20T12:00:00Z'))).toBe(false);
  });
  it('the browser script hides [data-free-book] only from the end instant', () => {
    const s = freeBookHideScript();
    expect(s).toContain('2027-02-01T06:00:00Z');
    expect(s).toContain('data-free-book');
    const run = (now: string) => {
      const els = [{ hidden: false }];
      class FakeDate extends Date { static now() { return Date.parse(now); } }
      new Function('document', 'Date', s)({ querySelectorAll: (q: string) => (q === '[data-free-book]' ? els : []) }, FakeDate);
      return els[0]!.hidden;
    };
    expect(run('2027-02-01T05:59:59Z')).toBe(false);
    expect(run('2027-02-01T06:00:00Z')).toBe(true);
  });
  it('the line carries no medicine name, price or order detail', () => {
    expect(FREE_BOOK_LINE).toBe("Free with your first GLP order in January: the Count Yourself Skinny e-book, emailed once you're approved.");
  });
});

import { readFileSync } from 'node:fs';
describe('GLP order page free-book line', () => {
  const src = readFileSync(new URL('../components/glp1/Glp1Landing.astro', import.meta.url), 'utf8');
  it('has one data-free-book line, hidden by its own script after the window, never on the stack page', () => {
    expect(src.match(/data-free-book/g)).toHaveLength(1);
    expect(src).toMatch(/const freeBookOpen = isFreeBookOpen\(\) && !SUPER;/);
    expect(src).toContain('{freeBookOpen && <script is:inline set:html={freeBookHideScript()} />}');
  });
});
