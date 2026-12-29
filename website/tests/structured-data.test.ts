import { readFileSync, existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const schema = existsSync(new URL('../src/lib/schema.ts', import.meta.url)) ? read('src/lib/schema.ts') : '';

describe('structured data', () => {
  it('shared schema defines stable @ids and the exact Person name', () => {
    expect(schema).toContain('/#organization');
    expect(schema).toContain('/#website');
    expect(schema).toContain('/#drtj');
    expect(schema).toContain("name: 'Dr. TJ Mundheim'");
    expect(schema).toContain('My4MLIFE LLC');
    expect(schema).not.toMatch(/, DC|chiropract|jobTitle/i);
  });
  it('base layout emits Organization + WebSite once', () => {
    const l = read('src/layouts/BaseLayout.astro');
    expect(l).toContain('siteGraph');
    expect(read('src/layouts/ArticleLayout.astro')).not.toContain('siteGraph');
  });
  it('about emits the Person; no ", DC" in structured data', () => {
    const a = read('src/pages/about.astro');
    expect(a).toContain('personSchema');
    for (const f of ['about', 'blog', 'blog/am-i-eligible-for-glp1', 'blog/what-to-expect-first-month-glp1', 'blog/semaglutide-vs-tirzepatide'])
      expect(read(`src/pages/${f}.astro`)).not.toMatch(/Mundheim, DC/);
  });
  it('article layout emits BlogPosting', () => {
    const l = read('src/layouts/ArticleLayout.astro');
    expect(l).toContain('BlogPosting');
    expect(l).toContain('mainEntityOfPage');
  });
  it('homepage has Book objects for the two Amazon books', () => {
    const h = read('src/pages/index.astro');
    expect(h).toContain('bookSchema');
    expect(h).toContain('B0HRTNDNRQ');
    expect(h).toContain('B0HRS79T35');
  });
  it('sitemap filter drops noindex pages', () => {
    const c = read('astro.config.mjs');
    expect(c).toMatch(/noindex/);
    expect(c).toContain('readFileSync');
  });
});
