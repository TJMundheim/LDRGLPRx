import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

const srcRoot = new URL('../src/', import.meta.url).pathname;
const read = (p: string) => readFileSync(join(srcRoot, p), 'utf8');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const css = read('styles/work.css');
const footer = read('components/WorkFooter.astro');
const rule = (src: string, sel: string) => {
  const m = src.match(new RegExp('(?:^|\\n)' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}'));
  return m ? m[1] : '';
};
const atWork = [join(srcRoot, 'styles/work.css'), join(srcRoot, 'pages/work.astro'), ...walk(join(srcRoot, 'pages/work')), join(srcRoot, 'components/WorkFooter.astro')];

describe('At Work light theme', () => {
  it('hero is cream/ivory, navy headline, gold-ink kicker', () => {
    const hero = rule(css, '.wk-hero');
    expect(hero).toMatch(/var\(--wk-ivory\)|#FAF7F0/i);
    expect(hero).not.toMatch(/#12294A|#0B1F3A|#07152A/i);
    expect(rule(css, '.wk-hero h1')).toContain('var(--wk-navy)');
    expect(rule(css, '.wk-kicker')).toContain('var(--wk-gold-ink)');
  });
  it('subnav is white with navy text and gold-ink current underline', () => {
    expect(rule(css, '.wk-subnav')).toMatch(/background:\s*#fff/i);
    expect(css).toMatch(/\.wk-subnav a\[aria-current="page"\]\s*\{[^}]*gold-ink/);
    expect(css).toMatch(/\.wk-subnav a\.wk-subnav-btn\s*\{[^}]*background:\s*var\(--wk-navy\)/);
  });
  it('cta band is light', () => {
    const b = rule(css, '.wk-cta-band');
    expect(b).toMatch(/#F3EDE1|#fff|var\(--wk-(ivory|cream)\)/i);
    expect(b).not.toMatch(/#12294A|#0B1F3A|linear-gradient\(160deg/i);
  });
  it('mission band and footer stay navy', () => {
    expect(rule(css, '.wk-band')).toContain('var(--wk-navy)');
    expect(footer).toMatch(/\.wkf\s*\{[^}]*background:\s*#0B1F3A/);
  });
  it('no dark gradients or dark poster blocks remain in At Work styles', () => {
    for (const f of atWork) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toContain('linear-gradient(160deg, #102842');
      expect(s, f).not.toMatch(/linear-gradient\(160deg, #12294A/i);
      expect(s, f).not.toMatch(/background:\s*#0a1628/i);
    }
  });
  it('no gold #D4AF5A used as text colour on light sections', () => {
    expect(rule(css, '.wk-kicker')).not.toMatch(/D4AF5A|--wk-gold\)/i);
  });
});
