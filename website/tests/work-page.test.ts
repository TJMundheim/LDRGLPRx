import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const workPage = read('../src/pages/work.astro');
const form = read('../src/components/WorkLeadForm.astro');
const data = read('../src/data/work.ts');
const layout = read('../src/layouts/WorkLayout.astro');
const work = workPage + '\n' + read('../src/data/work.ts');
const one = read('../src/pages/work-one-pager.astro');
const footer = read('../src/components/Footer.astro');

describe('My4MLife at Work pages', () => {
  for (const [name, src] of [['/work', work], ['one-pager', one]] as const) {
    it(`${name}: privacy lines, in the employer's voice (TJ 2026-12-05)`, () => {
      expect(src).toContain('You see group totals. Never a person.');
      expect(src).not.toContain('Your employer never sees your data.');
      expect(src).toMatch(/group totals only/i);
      expect(src).not.toMatch(/Nothing is reported for any group under 10|Nothing for groups under 10/);
      expect(src).toContain('Every employee owns their account and keeps it, even if they change jobs.');
    });
    it(`${name}: no price or banned strings`, () => {
      expect(src).not.toMatch(/\$\s?\d/);
      expect(src).not.toMatch(/FDA-approved|retatrutide|coming soon/i);
      expect(src).not.toMatch(/\d+%\s*off/i);
      expect(src).not.toMatch(/, DC/);
    });
    it(`${name}: honest claims (no patient billing talk for employers; no unbuilt caregiver track)`, () => {
      expect(src).not.toMatch(/care is only charged/i);
      expect(src).not.toMatch(/caregiver track/i);
      expect(src).not.toMatch(/charged only if/i);
      expect(src).toMatch(/own private choice, and you never see it/);
    });
  }
  it('has the lunch-and-learn anchor and tagline', () => {
    expect(work).toContain("'lunch-and-learn'");
    expect(data).toContain("Don't lose your identity and your dignity while you still have a choice.");
    expect(work).toContain('{MISSION}');
  });
  it('MindSpan trend tile matches the stored direction (assessment total: lower is better)', () => {
    expect(workPage).toMatch(/Average MindSpan Score', p: '[^']*Lower is better\.', v: 'Down 4 points'/);
    expect(workPage).not.toContain("'+4 points'");
  });
  it('captures leads with source work', () => {
    expect(form).toContain("source: 'work'");
    expect(form).toContain('lead-capture');
  });
  it('posts the pilot form with the work-pilot form id', () => {
    expect(form).toContain("'work-pilot'");
    expect(form).toContain("partner: 'work-partner'");
    expect(form).toContain("talk: 'work-talk'");
  });
  it('/work speaks to employers only: no patient intake link, consent is about the pilot', () => {
    expect(work).not.toContain('/consult');
    expect(form).toContain('I agree to be contacted by My4MLife about a pilot.');
    expect(work).not.toMatch(/AI-assisted health communications/);
    expect(work).toContain('WorkLayout');
    expect(work).toContain('logoOnlyNav');
    expect(layout).toContain('logoOnlyNav');
  });
  it('footer links /work', () => {
    expect(footer).toContain('href="/work"');
  });
  it('one-pager is noindex', () => {
    expect(one).toMatch(/robots="noindex/);
  });
});

describe('sticky patient CTA', () => {
  it('is hidden on every /work page', () => {
    expect(read('../src/components/StickyMobileCta.astro')).toContain("path.startsWith('/work')");
  });
});
