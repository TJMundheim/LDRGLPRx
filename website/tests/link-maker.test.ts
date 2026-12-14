import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { slugify, buildLink, PLACEMENTS, DESTINATIONS } from '../src/scripts/link-maker';

describe('slugify', () => {
  it('lowercases and dashes', () => expect(slugify('Dec weight post')).toBe('dec-weight-post'));
  it('strips junk and collapses dashes', () => expect(slugify('  Hello!!  --  World?? ')).toBe('hello-world'));
  it('keeps . _ -', () => expect(slugify('a_b.c-d')).toBe('a_b.c-d'));
  it('caps at 60', () => expect(slugify('a'.repeat(100)).length).toBe(60));
});

describe('buildLink', () => {
  it('builds a tagged link', () => {
    expect(buildLink({ path: '/go/glp-1', placement: 'facebook-post', name: 'Dec weight post' }))
      .toBe('https://my4mlife.com/go/glp-1?utm_source=facebook&utm_medium=post&utm_campaign=dec-weight-post');
  });
  it('maps ads to paid', () => {
    expect(buildLink({ path: '/', placement: 'instagram-ad', name: 'x' })).toContain('utm_source=instagram&utm_medium=paid');
  });
  it('rejects bad path by falling back to /', () => {
    expect(buildLink({ path: 'nope', placement: 'other', name: 'x' })).toContain('https://my4mlife.com/?utm_source=other&utm_medium=referral');
  });
  it('omits campaign when name empty', () => {
    expect(buildLink({ path: '/consult', placement: 'email', name: '!!' })).not.toContain('utm_campaign');
  });
  it('has the 8 placements', () => expect(PLACEMENTS.length).toBe(8));
  it('destinations exist as pages', () => {
    for (const d of DESTINATIONS.filter((x) => x.path !== '/')) {
      const rel = d.path.slice(1);
      const ok = ['.astro', '/index.astro'].some((e) => { try { readFileSync(new URL(`../src/pages/${rel}${e}`, import.meta.url)); return true; } catch { return false; } });
      expect(ok, d.path).toBe(true);
    }
  });
});

describe('link maker page', () => {
  const page = readFileSync(new URL('../src/pages/link-maker.astro', import.meta.url), 'utf8');
  it('is noindex and uses the module', () => {
    expect(page).toContain('noindex, nofollow');
    expect(page).toContain('../scripts/link-maker');
    expect(page).toContain("'m4m-links'");
  });
  it('is excluded from the sitemap', () => {
    expect(readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8')).toContain('link-maker');
  });
});
