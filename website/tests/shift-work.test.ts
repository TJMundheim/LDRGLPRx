import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const pageUrl = new URL('../src/pages/shift-work.astro', import.meta.url);
const page = () => readFileSync(pageUrl, 'utf8');

describe('/shift-work page', () => {
  it('exists with the title, canonical and disclosure', () => {
    expect(existsSync(pageUrl)).toBe(true);
    const p = page();
    expect(p).toContain('Shift-work gear');
    expect(p).toContain('https://www.my4mlife.com/shift-work');
    expect(p).toContain('AFFILIATE_DISCLOSURE');
    expect(p).toContain('As an Amazon Associate');
    expect(p).toContain('nofollow sponsored noopener');
    expect(p).not.toMatch(/\/s\?k=|coming soon/i);
  });
  it('renders the button only for a non-empty asin', () => {
    expect(page()).toMatch(/\{p\.asin &&|\{p\.asin \?/);
  });
});

describe('shift-work data', async () => {
  const { PRODUCTS, amazonLink, TAG } = await import('../src/data/shiftWork');
  it('lists all five products with required fields', () => {
    expect(PRODUCTS).toHaveLength(5);
    for (const n of ['Light box', 'Blue-blocking glasses', 'Blackout curtains', 'Sleep mask', 'White noise machine']) {
      expect(PRODUCTS.some((p) => p.name === n)).toBe(true);
    }
    for (const p of PRODUCTS) {
      expect(p.why.length).toBeGreaterThan(10);
      expect(p.lookFor.length).toBeGreaterThanOrEqual(2);
      expect(p.asin).toMatch(/^B0[A-Z0-9]{8}$/);
    }
  });
  it('gives no link for an empty asin', () => {
    expect(amazonLink('')).toBeNull();
  });
  it('builds a tagged /dp/ link, never a search link', () => {
    const l = amazonLink('B000TEST01')!;
    expect(l).toBe(`https://www.amazon.com/dp/B000TEST01?tag=${TAG}`);
    expect(l).not.toContain('/s?k=');
  });
});
