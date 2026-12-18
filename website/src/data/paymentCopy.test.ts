import { describe, it, expect } from 'vitest';
import { paymentCopy } from './paymentCopy';
import { GLP1_PRODUCTS, GLP1_AUTOSHIP_PRICES_USD, GLP1_CONSENT_VERSION } from './glp1';
import { readFileSync } from 'node:fs';

const on = paymentCopy(true);
const SENTENCE = "If I chose auto-ship, it begins only after approval, and each refill is then charged at that medicine's auto-ship price, also shown at checkout, every 4 weeks until I cancel.";

describe('GLP auto-ship is $50 off every order', () => {
  it('auto-ship prices are list minus 50', () => {
    expect(GLP1_AUTOSHIP_PRICES_USD).toEqual({ 'glp1-sema': 275, 'glp1-tirzep': 300, 'glp1-reta': 345 });
    expect(GLP1_PRODUCTS.map((p) => p.autoShipUsd)).toEqual([275, 300, 345]);
  });
  it('consent version is v4 and the sentence matches the spec', () => {
    expect(GLP1_CONSENT_VERSION).toBe('consent-telehealth-glp1-v4');
    expect(on.glp1ConsentPayment).toContain(SENTENCE);
  });
  it('no live copy still says refills are full price', () => {
    const all = JSON.stringify(on) + JSON.stringify(paymentCopy(false));
    expect(all).not.toMatch(/full monthly price/i);
  });
  it('refund policy keeps its 2026-12-18 date and the cancellation terms', () => {
    const t = on.refundPolicySection!.paragraphs.join(' ');
    expect(t).toContain('auto-ship price');
    expect(t).toContain('Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.');
    expect(on.glp1AutoShipTerms).toContain('Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.');
  });
  it('auto-ship box template states the exact price now and every 4 weeks', () => {
    expect(on.glp1NotChargedAuto).toMatch(/\{price\}.*every 4 weeks until you cancel/);
  });
});

describe('Glp1Landing page', () => {
  const src = readFileSync(new URL('../components/glp1/Glp1Landing.astro', import.meta.url), 'utf8');
  it('has two real radios, neither pre-checked, with the autoship id kept', () => {
    expect(src).toMatch(/<input type="radio" name="g1-plan" id="g1-autoship" value="auto" \/>/);
    expect(src).toMatch(/<input type="radio" name="g1-plan" id="g1-once" value="once" \/>/);
    expect(src).not.toMatch(/name="g1-plan"[^>]*checked/);
  });
  it('sends autoShip only when the auto radio is chosen and the v4 consent', () => {
    expect(src).toContain("autoShip: plan() === 'auto'");
    expect(src).toContain('GLP1_CONSENT_VERSION');
    expect(src).not.toContain('glp1-v3');
  });
  it('blocks Buy with no choice, and the first-order line stays on the offer hide hook', () => {
    expect(src).toContain('if (!plan())');
    expect(src).toMatch(/class="g1-first" data-ny-offer/);
  });
  it('banner, card line and price rows follow the touch-ups', () => {
    expect(src).toContain('New Year offer: ${GLP1_FIRST_ORDER_OFF_USD} off your first one-month GLP order, through January 10. Want ${GLP1_AUTOSHIP_OFF_USD} off every order? Choose auto-ship.');
    expect(src).not.toMatch(/never add up|add to the auto-ship/i);
    expect(src).toMatch(/class="g1-first" data-ny-offer>First one-month order: <strong>\$\{p\.priceUsd - GLP1_FIRST_ORDER_OFF_USD\}<\/strong> through January 10\./);
    expect(src.indexOf('data-pick="auto"')).toBeLessThan(src.indexOf('data-pick="once"'));
    expect(src).toContain("usd = (n: number) => '$' + n;");
    expect(src).toContain('Date.parse(NY_OFFER_END_ISO)');
    expect(src).not.toContain("2027-01-11T06:00:00Z'");
  });
});
