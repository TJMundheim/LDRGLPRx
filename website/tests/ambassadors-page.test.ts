import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const comp = readFileSync(new URL('../src/components/AmbassadorsPage.astro', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/pages/ambassadors.astro', import.meta.url), 'utf8');
const cfg = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
const glp = readFileSync(new URL('../src/components/glp1/Glp1Landing.astro', import.meta.url), 'utf8');
const pp = readFileSync(new URL('../src/components/push-patch/PushPatchLanding.astro', import.meta.url), 'utf8');
const nav = readFileSync(new URL('../src/components/Navbar.astro', import.meta.url), 'utf8');

describe('/ambassadors', () => {
  it('posts to the contact form with formId ambassador-application, with a honeypot', () => {
    expect(comp).toContain("formId: 'ambassador-application'");
    expect(comp).toContain('/api/contact-form');
    expect(comp).toContain('attachHoneypot');
  });
  it('states the pay rules', () => {
    for (const t of ['$50', 'refills', '$100', 'Push Patch', 'monthly', 'refunded', 'own orders', 'I earn a commission', 'medical advice']) {
      expect(comp.toLowerCase()).toContain(t.toLowerCase());
    }
  });
  it('says GLP weight loss meds, never a medicine name', () => {
    expect(comp).toContain('Say “GLP weight loss meds” and never name a specific medicine.');
    for (const bad of [/semaglutide/i, /tirzepatide/i, /\breta\b/i, /ozempic|wegovy|zepbound|mounjaro/i]) expect(comp).not.toMatch(bad);
  });
  it('states refunds the way the agreement does: 30 days, taken from the next payout', () => {
    expect(comp).toContain('If an order is refunded or charged back within 30 days after payment, no commission is owed on it. If we already paid you for it, we subtract it from your next payout.');
    expect(comp).not.toContain('Orders that are refunded do not count');
  });
  it('keeps forbidden words out', () => {
    for (const bad of [/retatrutide/i, /genesis/i, /FDA-approved/i, /, DC/, /chiropract/i, /drtj@/i, /coming soon/i]) expect(comp).not.toMatch(bad);
  });
  it('is not in the main nav and is kept out of search', () => {
    expect(nav).not.toContain('/ambassadors');
    expect(page).toContain('noindex');
    expect(cfg).toContain('ambassadors');
  });
});

describe('GLP page: optional care coordinator call', () => {
  it('has an unchecked, optional box beside the phone field', () => {
    const box = glp.match(/<input[^>]*id="g1-call"[^>]*>/)![0];
    expect(box).toContain('type="checkbox"');
    expect(box).not.toMatch(/checked|required/);
    expect(glp).toContain('Yes, call me after I&rsquo;m approved');
    expect(glp).toContain('Optional and free. A care coordinator calls you within one business day to walk you through what&rsquo;s in your delivery, how refills work and what happens next. Medical questions go to the physician.');
    expect(glp).toContain("followUpCall: $<HTMLInputElement>('g1-call').checked");
    expect(glp.indexOf('id="g1-call"')).toBeGreaterThan(glp.indexOf('id="g1-phone"'));
    expect(glp.indexOf('id="g1-call"')).toBeLessThan(glp.indexOf('id="g1-dob"'));
  });
  it('mentions the call near the DFW line and keeps the phone help true', () => {
    expect(glp).toContain('Want a real person? Check the box on the form and a care coordinator will call you after you&rsquo;re approved. No call unless you ask.');
    expect(glp).not.toContain('Used only if the physician needs to reach you.');
  });
});

describe('GLP page and patch page', () => {
  it('GLP page shows offer through the tested helper and captures ref', () => {
    expect(glp).toContain('isNewYearOfferOpen');
    expect(glp).toContain('data-ny-offer');
    expect(glp).toContain("'pp-ref'");
    expect(glp).toMatch(/greater Dallas/);
    expect(glp).not.toMatch(/\$375/);
  });
  it('patch page line is gated by the tested script (a=1, a ref and the deadline), and not stored', () => {
    expect(pp).toContain('ambassadorLineScript()');
    expect(pp.match(/data-pp-ambassador hidden>\$100 off is applied/g)).toHaveLength(2); // hero and above the blends
    expect(pp).not.toMatch(/setItem\([^)]*'a'/);
  });
});
