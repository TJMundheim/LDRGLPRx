import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../src/pages/stephanie.astro');
const mode = read('../src/lib/siteMode.ts');
const config = read('../astro.config.mjs');
const consult = read('../src/pages/consult.astro');

describe('/stephanie ambassador page', () => {
  it('is hidden until approved, like /heritage', () => {
    expect(mode).toMatch(/const STEPHANIE_APPROVED = false/);
    expect(mode).toContain('export const SHOW_STEPHANIE = STEPHANIE_APPROVED ||');
    expect(mode).toContain("PUBLIC_SHOW_STEPHANIE === '1'");
    expect(page).toContain("SHOW_STEPHANIE ? 'index,follow' : 'noindex,follow'");
    expect(config).toContain('SHOW_STEPHANIE');
    expect(config).toContain('(SHOW_STEPHANIE || !/\\/stephanie\\/?$/.test(page))');
  });
  it('has the photo slot, TODOs, disclosure and DFW line', () => {
    expect(page).toContain("/images/partners/stephanie/stephanie.jpg");
    expect(page).toContain('TODO: Stephanie approves her note');
    expect(page).not.toContain('PLACEHOLDER');
    expect(page).toContain("I'm a My4MLife ambassador, and I earn a commission when you order through my page.");
    expect(page).toContain('one of our own care coordinators (not a delivery company)');
    expect(page).toContain('A personal recommendation from Stephanie');
  });
  it('routes each card with her code', () => {
    expect(page).toContain('/go/glp-1?ref=STEPHANIE');
    expect(page).toContain('/go/push-patch?ref=STEPHANIE&a=1');
    expect(page).toContain('/consult?lane=peptides&ref=STEPHANIE');
    expect(page).toContain('/consult?lane=menopause-hrt&sex=female&ref=STEPHANIE');
  });
  it('v2 note, hormone card, other-peptides card', () => {
    const note = page.match(/const note = "([^"]*)"/)![1];
    expect(note).toContain("I trust the My4MLife team, and I've seen how well they take care of people. If you've been thinking about your weight, your recovery, or your hormones, this is where I'd start.");
    expect(note).not.toContain('Dr. TJ');
    expect(page).toContain('/consult?lane=menopause-hrt&sex=female&ref=STEPHANIE');
    expect(page).toContain('$249');
    expect(page).toContain("does not include your first month's medication");
    expect(page).toContain('Interested in other peptides?');
    expect(page).not.toMatch(/tesamorelin/i);
    expect(page).toContain('A six-week supply ships at once: six patches, one applied each week');
  });
  it('has women and men hormone cards', () => {
    expect(page).toContain('/consult?lane=testosterone-ed&sex=male&ref=STEPHANIE');
    expect(page).toContain('regen-ridge.jpg');
    expect(page).toContain('w3-02.jpg');
    expect(page).toContain("Men's hormones");
    expect(page).toContain('hormones for women and men');
    expect(page.match(/does not include your first month's medication/g)!.length).toBeGreaterThanOrEqual(2);
    expect(page).toContain('hormoneCards = [womens, mens]');
  });
  it('every /go/ and /consult link carries ref=STEPHANIE', () => {
    const links = [...page.matchAll(/(?:href[:=]\s*['"])(\/(?:go|consult)[^'"]*)['"]/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const l of links) expect(l).toContain('ref=STEPHANIE');
  });
  it('stores the ambassador ref with the pp-ref shape', () => {
    expect(page).toContain("'pp-ref'");
    expect(page).toContain("ref: 'STEPHANIE'");
    expect(page).toContain('90 * 864e5');
    expect(page).toContain('a: 1');
  });
  it('obeys the copy rules', () => {
    for (const re of [/retatrutide/i, /FDA-approved/i, /, DC/, /coming soon/i, /\$(?!249|\{)/, /patient/i, /my results/i, /I lost/i, /glutamine/i, /aloe/i, /workbook/i]) {
      expect(page).not.toMatch(re);
    }
  });
});

describe('/consult referral attribution', () => {
  it('sets referredBy only from a validated code, outside intake/PHI', () => {
    expect(consult).toContain('/^[A-Z0-9-]{2,30}$/');
    expect(consult).toContain('contactFields.referredBy = ');
    expect(consult).toContain("'pp-ref'");
    expect(consult).not.toMatch(/intakeBody\.referredBy|referredBy:\s*ref/);
  });
});
