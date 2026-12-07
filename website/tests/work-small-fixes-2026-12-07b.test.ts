import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('/shift-work uses the At Work employee footer', () => {
  const s = src('../src/pages/shift-work.astro');
  it('passes footer work + employee audience', () => {
    expect(s).toContain('footer="work"');
    expect(s).toContain('footerAudience="employee"');
  });
  it('shows the identity line exactly once', () => {
    expect(s.match(/\{MISSION\}/g)?.length).toBe(1);
    expect(s).toContain("import { MISSION } from '../data/work'");
    expect(src('../src/components/WorkFooter.astro')).not.toContain('identity');
  });
  it('styles the talk link in brand colors', () => {
    expect(s).toMatch(/\.sw-talk a \{[^}]*color: #0a1f44/);
  });
});

describe('/work copy', () => {
  const w = src('../src/pages/work.astro');
  it('capitalizes Our', () => {
    expect(w).toContain('Tell us about your company. Our team');
  });
  it('week 8 has context', () => {
    expect(w).toContain('Most programs stop at week 8; this one keeps going.');
    expect(w).not.toContain('It does not end at week 8');
    expect(src('../src/data/work.ts')).toContain('Most programs stop at week 8. This one keeps going');
  });
  it('sample line does not stutter', () => {
    expect(w).toContain('Example numbers to show the layout. Group totals only.');
    expect(w).not.toContain('Sample data to show');
  });
});

describe('required-star note is read aloud', () => {
  const files = ['components/WorkLeadForm.astro', 'components/WorkSignupForm.astro', 'components/CoachingPage.astro', 'components/PartnersPage.astro', 'pages/speaking.astro'];
  for (const f of files) {
    it(f, () => {
      const s = src(`../src/${f}`);
      expect(s).toMatch(/<span class="\w+-req">\*<\/span> marks a required question/);
      expect(s).not.toMatch(/aria-hidden="true">\*<\/span> marks/);
    });
  }
});

describe('404 page', () => {
  const s = src('../src/pages/404.astro');
  it('has working absolute links', () => {
    expect(s).not.toContain('index.html#treatments');
    expect(s).toContain('href="/assessment"');
    expect(s).toContain('Take the assessment');
    expect(s).toContain('href="/work"');
    expect(s).toContain('My4MLife at Work');
    expect(s).toContain('href="/blog"');
    expect(s).toContain('href="/bmi-calculator"');
  });
  it('is brand navy/gold, not legacy teal', () => {
    expect(s).not.toContain('#00b894');
    expect(s).not.toContain('--accent');
    expect(s).toContain('#0a1f44');
  });
  it('drops the redundant nav script', () => {
    expect(s).not.toContain('toggleMenu');
    expect(s).not.toContain('nav-links');
  });
});
