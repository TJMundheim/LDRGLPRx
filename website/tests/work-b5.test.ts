import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pages = { welcome: read('../src/pages/work/welcome.astro'), family: read('../src/pages/work/family.astro') };
const join = read('../src/pages/work/join.astro');
describe('B5 employee pages', () => {
  for (const [n, s] of Object.entries(pages)) {
    it(`${n}: layout, noindex, banned strings`, () => {
      expect(s).toContain('<WorkLayout');
      expect(s).toContain('audience="employee"');
      expect(s).toContain('noindex, follow');
      expect(s).not.toMatch(/\$\s?\d/);
      expect(s).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
      expect(s).not.toMatch(/Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/);
      expect(s).not.toMatch(/ROI|productiv|cost|invest/i);
    });
  }
  it('welcome links privacy and the join door', () => {
    expect(pages.welcome).toContain('/work/privacy');
    expect(pages.welcome).toContain('Your company opened a door');
    expect(pages.welcome).toContain('/work/join');
    expect(pages.welcome).toContain('[a-z0-9-]{2,32}');
  });
  it('family: partner and parent doors', () => {
    expect(pages.family).toContain('rel=partner');
    expect(pages.family).toContain('never counted');
    expect(pages.family).toContain('not a diagnosis');
    expect(pages.family).toContain('/assessment?src=work-parent');
    expect(pages.family).toContain('navigator.share');
  });
  it('join forwards rel only for partner', () => {
    expect(join).toContain("q.get('rel') === 'partner'");
    expect(join).toContain("my4m_rel");
    expect(join).toContain("out.set('rel', 'partner')");
  });
});
