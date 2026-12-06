import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pages = {
  reporting: read('../src/pages/work/reporting.astro'),
  trust: read('../src/pages/work/trust.astro'),
  science: read('../src/pages/work/science.astro'),
};
const competitors = /Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i;

describe('work B2 pages', () => {
  for (const [name, src] of Object.entries(pages)) {
    it(`${name}: layout, audience, banned strings`, () => {
      expect(src).toContain('WorkLayout');
      expect(src).toContain('audience="employer"');
      expect(src).toContain(`canonical="https://www.my4mlife.com/work/${name}"`);
      expect(src).not.toMatch(/\$\s?\d/);
      expect(src).not.toContain('$0');
      expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
      expect(src).not.toMatch(competitors);
    });
  }
  it('reporting', () => {
    const s = pages.reporting;
    expect(s).toContain('Sample');
    expect(s).toContain('never see');
    expect(s).toContain('3 people');
    expect(s).not.toMatch(/Hidden for any group under 10/);
    expect(s).not.toMatch(/login/i);
    expect(s).toContain('WorkLeadForm');
  });
  it('trust', () => {
    const s = pages.trust;
    expect(s).not.toMatch(/SOC ?2|HITRUST|certified/i);
    expect(s).toContain('inside AWS');
    expect(s).toContain('defaultInterest="decide"');
  });
  it('science', () => {
    const s = pages.science;
    expect(s).toContain('Lancet');
    expect(s).toContain('potentially preventable');
    expect(s).not.toMatch(/prevents (alzheimer|dementia)/i);
    expect(s).toContain('/work/program');
    expect(s).toContain('/work/pilot');
  });
});
