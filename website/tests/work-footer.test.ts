import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const footer = read('../src/components/WorkFooter.astro');
const base = read('../src/layouts/BaseLayout.astro');
const wl = read('../src/layouts/WorkLayout.astro');
const priv = read('../src/pages/work/privacy.astro');
const join = read('../src/pages/work/join.astro');
const home = read('../src/pages/index.astro');

describe('WorkFooter', () => {
  it('links to the At Work and legal pages and back to My4MLife', () => {
    for (const h of ['/work/how-it-works', '/work/privacy', '/work/trust', '/work/start', '/privacy', '/terms', '/consent']) {
      expect(footer).toContain(`href="${h}"`);
    }
    expect(footer).toMatch(/<a href="\/"[^>]*>[^<]*Part of My4MLife/);
  });
  it('has no consumer product links', () => {
    expect(footer).not.toMatch(/testosterone|glp-1|\/rx\/|menopause|peptides|regenerative|\/consult|\/stack|\/meals|\/membership/i);
  });
  it('keeps the wordmark and no prices', () => {
    expect(footer).toContain('My4MLife');
    expect(footer).not.toMatch(/\$\d/);
  });
});

describe('footer selection', () => {
  it('BaseLayout renders the work footer on request, global footer otherwise', () => {
    expect(base).toContain("footer === 'work'");
    expect(base).toContain('<WorkFooter');
    expect(base).toContain('<Footer');
  });
  it('WorkLayout, privacy and join pass footer="work"', () => {
    expect(wl).toContain('footer="work"');
    expect(priv).toContain('footer="work"');
    expect(join).toContain('footer="work"');
  });
  it('consumer pages do not opt in', () => {
    expect(home).not.toContain('footer="work"');
  });
});
