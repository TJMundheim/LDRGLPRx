import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const work = read('../src/pages/work.astro');
const one = read('../src/pages/work-one-pager.astro');
const footer = read('../src/components/Footer.astro');

describe('My4MLife at Work pages', () => {
  for (const [name, src] of [['/work', work], ['one-pager', one]] as const) {
    it(`${name}: privacy lines`, () => {
      expect(src).toContain('Your employer never sees your data.');
      expect(src).toMatch(/group totals only/i);
      expect(src).toMatch(/under 10/);
      expect(src).toContain('Every employee owns their account and keeps it, even if they change jobs.');
    });
    it(`${name}: no price or banned strings`, () => {
      expect(src).not.toMatch(/\$\s?\d/);
      expect(src).not.toMatch(/FDA-approved|retatrutide|coming soon/i);
      expect(src).not.toMatch(/\d+%\s*off/i);
      expect(src).not.toMatch(/, DC/);
    });
    it(`${name}: honest claims (only some care is charged on approval; no unbuilt caregiver track)`, () => {
      expect(src).not.toMatch(/care is only charged/i);
      expect(src).not.toMatch(/caregiver track/i);
      expect(src).toContain('Many treatments are charged only if the physician approves.');
    });
  }
  it('has the lunch-and-learn anchor and tagline', () => {
    expect(work).toContain("'lunch-and-learn'");
    expect(work).toContain("Don't lose your identity and your dignity while you still have a choice.");
  });
  it('captures leads with source work', () => {
    expect(work).toContain("source: 'work'");
    expect(work).toContain('lead-capture');
  });
  it('posts the pilot form with the work-pilot form id', () => {
    expect(work).toContain("formId: 'work-pilot'");
  });
  it('footer links /work', () => {
    expect(footer).toContain('href="/work"');
  });
  it('one-pager is noindex', () => {
    expect(one).toMatch(/robots="noindex/);
  });
});
