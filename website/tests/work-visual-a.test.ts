import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { publicImage } from '../src/lib/publicImage';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const srcRoot = new URL('../src/', import.meta.url).pathname;
// Pages and components that render At Work styling.
const workFiles = [
  join(srcRoot, 'styles/work.css'),
  join(srcRoot, 'pages/work.astro'),
  join(srcRoot, 'pages/work-one-pager.astro'),
  ...walk(join(srcRoot, 'pages/work')),
  ...readdirSync(join(srcRoot, 'components')).filter((f) => /^Work.*\.astro$/.test(f)).map((f) => join(srcRoot, 'components', f)),
];
const css = read('../src/styles/work.css');
const work = read('../src/pages/work.astro');
const layout = read('../src/layouts/WorkLayout.astro');
const base = read('../src/layouts/BaseLayout.astro');

describe('Visual A: no consumer colours on At Work', () => {
  for (const f of workFiles) {
    it(`${f.replace(srcRoot, '')}: no teal / --accent / --text-light / #718096 / Playfair Display`, () => {
      const s = readFileSync(f, 'utf8');
      expect(s).not.toMatch(/#00b894|#00a381|var\(--accent|var\(--text-light|#718096/i);
      if (!/work-one-pager|work\.css/.test(f)) expect(s).not.toContain('Playfair Display');
    });
  }
});

describe('Visual A: tokens and type', () => {
  it('defines the --wk-* tokens', () => {
    for (const t of ['--wk-navy: #0B1F3A', '--wk-gold: #D4AF5A', '--wk-gold-ink: #7A5C13', '--wk-ivory: #FAF7F0', '--wk-ink: #1F2A37', '--wk-muted: #4A5568'])
      expect(css).toContain(t);
  });
  it('body 18px / 1.6, mobile padding 20px, kicker 15px, Playfair only for h1/h2', () => {
    expect(css).toMatch(/\.wk-root\s*\{[^}]*font-size:\s*1\.125rem/);
    expect(css).toMatch(/\.wk-root\s*\{[^}]*line-height:\s*1\.6/);
    expect(css).toMatch(/max-width:\s*599px\)\s*\{\s*\.wk-root \.container\s*\{[^}]*20px/);
    expect(css).toMatch(/\.wk-kicker\s*\{[^}]*font-size:\s*0\.9375rem/);
    expect(css).toMatch(/\.wk-card h3[^{]*\{[^}]*font-family:\s*'Inter'[^}]*font-weight:\s*600/s);
    expect(css).toContain("'Playfair', serif");
  });
  it('no font-size under 16px in work.css', () => {
    // The kicker is the one 15px exception (owner spec: at least 14px, set to 15px).
    for (const line of css.split('\n').filter((l) => !l.startsWith('.wk-kicker')))
      for (const m of line.matchAll(/font-size:\s*([\d.]+)rem/g)) expect(parseFloat(m[1])).toBeGreaterThanOrEqual(1);
  });
});

describe('Visual A: fonts mode', () => {
  it('WorkLayout passes fonts="work" and wraps in .wk-root', () => {
    expect(layout).toMatch(/fonts="work"/);
    expect(layout).toContain('wk-root');
  });
  it('BaseLayout skips Google Fonts and Font Awesome in work mode', () => {
    expect(base).toMatch(/fonts\??:/);
    expect(base).toMatch(/fonts\s*!==\s*'work'|fonts\s*===\s*'work'/);
    // the two CDN links are only emitted inside a non-work conditional
    expect(base).toMatch(/fonts !== 'work' && \([\s\S]*?fonts\.googleapis\.com[\s\S]*?font-awesome/);
  });
  it('self-hosts Inter and Playfair (opsz) latin only', () => {
    expect(css).toContain('inter-latin-wght-normal.woff2');
    expect(css).toContain('playfair-latin-opsz-normal.woff2');
    expect(css).toContain('font-display: swap');
    expect(layout).toContain('rel="preload"');
  });
});

describe('Visual A: proof strip and photos', () => {
  it('/work has the Rules you can read strip linking to privacy, no company name or price', () => {
    for (const t of ['Rules you can read', 'Group totals only', 'No names, ever', 'Every employee owns their account', 'Read the full privacy rules', '/work/privacy', 'PILOT.label'])
      expect(work).toContain(t);
    expect(work).not.toMatch(/Fidelity|\$\s?\d/);
    expect(work).not.toContain('Nothing for any group under 10');
    expect(work.indexOf('Rules you can read')).toBeGreaterThan(work.indexOf('wk-hero'));
    expect(work.indexOf('Rules you can read')).toBeLessThan(work.indexOf('class="wk-band"'));
  });
  it('photos render only when the file exists', () => {
    expect(publicImage('/images/work/does-not-exist.jpg')).toBeNull();
    expect(publicImage('/favicon.svg')).toBe('/favicon.svg');
    expect(work).toContain("publicImage('/images/work/hero-team.jpg')");
    expect(work).toContain("publicImage('/images/work/still-you-book.jpg')");
    expect(work).toContain('Coworkers of different ages talking at work');
    expect(work).toContain('The book My4MLife Wellness at Work');
    expect(work).toMatch(/fetchpriority="high"/);
  });
});
