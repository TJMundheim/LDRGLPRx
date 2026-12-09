import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const tryPage = read('../src/pages/work/try.astro');
const join = read('../src/pages/work/join.astro');
const asm = read('../src/pages/assessment.astro');

describe('/work/try', () => {
  it('is a noindex redirect to the demo join link with a fallback', () => {
    expect(tryPage).toContain('robots="noindex, follow"');
    expect(tryPage).toContain('logoOnlyNav');
    expect(tryPage).toContain('fonts="work"');
    expect(tryPage).toContain('footer="work"');
    expect(tryPage).toContain('http-equiv="refresh"');
    expect(tryPage).toContain('/work/join?org=demo&src=demo');
    expect(tryPage).toContain('location.replace');
    expect(tryPage).toContain('Continue');
    expect(tryPage).not.toMatch(/Dr\. TJ|coming soon|workbook|\$\d/i);
  });
});
describe('join demo line', () => {
  it('has a hidden demo notice above the h1, shown only for org demo', () => {
    expect(join).toContain(`<p id="wj-demo" class="wj-demo" hidden>You're trying exactly what your employees get. Your answers stay private, just like theirs.</p>`);
    expect(join.indexOf('id="wj-demo"')).toBeLessThan(join.indexOf('<h1>Welcome</h1>'));
    expect(join).toMatch(/v === 'demo'[\s\S]*wj-demo[\s\S]*hidden = false/);
    expect(join).toMatch(/\.wj-demo\s*\{[^}]*border-left:\s*3px solid/);
    expect(join).toMatch(/\.wj-demo\[hidden\]\s*\{\s*display:\s*none/);
  });
  it('assessment treats src=demo as no special mode', () => {
    expect(asm).toContain('/^talk(-|$)/i');
  });
});
