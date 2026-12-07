import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const src = readFileSync(new URL('../src/pages/assessment.astro', import.meta.url), 'utf8');
const between = (a: string, b: string) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i + a.length);
  return src.slice(i, j);
};

describe('assessment finish step', () => {
  it('hero has an id', () => {
    expect(src).toMatch(/<section class="assess-hero" id="assess-hero"/);
  });
  it('continue handler hides the hero and scrolls to the capture section', () => {
    const h = between("getElementById('continue-btn').addEventListener", '// Lead capture form');
    expect(h).toContain("getElementById('assess-hero').hidden = true");
    expect(h).toContain('scrollIntoView');
    expect(h).not.toContain('top: 0');
  });
  it('capture section has scroll-margin-top', () => {
    expect(src).toMatch(/\.assess-capture\s*\{[^}]*scroll-margin-top/);
  });
  it('showResults hides the hero and scrolls to results', () => {
    const h = between('function showResults', 'var greeting');
    expect(h).toContain("getElementById('assess-hero').hidden = true");
    expect(h).toContain('scrollIntoView');
  });
  it('capture heading and sub have ids', () => {
    expect(src).toContain('id="capture-heading"');
    expect(src).toContain('id="capture-sub"');
  });
  it('has company, family and default copy', () => {
    expect(src).toContain('Last step: create your free account');
    expect(src).toContain('Your company never sees it, and we never sell it.');
    expect(src).toContain('Your results stay yours, and we never sell them.');
    expect(src).toContain('Almost there — where should we send your MindSpan baseline?');
    expect(src).toContain("We'll show your top 3 factors on screen immediately. Your information is never sold.");
  });
  it('copy swap uses textContent and the code helpers', () => {
    const h = between("getElementById('continue-btn').addEventListener", '// Lead capture form');
    expect(h).toContain('famCode()');
    expect(h).toContain('relCode()');
    expect(h).toContain('orgCode()');
    expect(h).toContain('textContent');
    expect(h).not.toContain('innerHTML');
  });
});

describe('finish step hides the sticky progress bar', () => {
  it('hides #assess-sticky when the contact step shows', async () => {
    const { readFileSync } = await import('node:fs');
    const s = readFileSync(new URL('../src/pages/assessment.astro', import.meta.url), 'utf8');
    expect(s).toContain("var stickyEl = document.getElementById('assess-sticky'); if (stickyEl) stickyEl.hidden = true;");
  });
});
