import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pages = {
  'how-it-works': read('../src/pages/work/how-it-works.astro'),
  program: read('../src/pages/work/program.astro'),
  'mindspan-score': read('../src/pages/work/mindspan-score.astro'),
};

describe('At Work B1 pages', () => {
  for (const [name, src] of Object.entries(pages)) {
    describe(name, () => {
      it('uses WorkLayout for employers with a canonical and the lead form', () => {
        expect(src).toContain('<WorkLayout');
        expect(src).toContain('audience="employer"');
        expect(src).toContain(`https://www.my4mlife.com/work/${name}`);
        expect(src).toContain('<WorkLeadForm');
        expect(src).toMatch(/description="[^"]+"/);
      });
      it('has no price or banned strings', () => {
        expect(src).not.toMatch(/\$\s?\d/);
        expect(src).not.toContain('$0');
        expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
      });
      it('names no competitor', () => {
        expect(src).not.toMatch(/Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i);
      });
      it('has no email address', () => {
        expect(src).not.toMatch(/[\w.]+@[\w.]+\.\w+/);
      });
    });
  }
  it('how-it-works: three steps, under 15 minutes, pilot link', () => {
    const s = pages['how-it-works'];
    expect(s).toContain('Measure. Build. Keep going.');
    expect(s).toContain('under 15 minutes');
    expect(s).toContain('/work/pilot');
    expect(s).toContain('defaultInterest="pilot"');
    expect(s).toMatch(/3 people/);
    expect(s).not.toMatch(/10 or more|under 10/);
  });
  it('program: weeks 1-12, 13-18 and every week', () => {
    const s = pages.program;
    expect(s).toMatch(/Weeks 1 to 12/);
    expect(s).toMatch(/Weeks 13 to 18/);
    expect(s).toMatch(/every week/i);
    expect(s).toContain('My4MLife Wellness at Work');
    expect(s).toContain('Days hit');
    expect(s).toContain('Goal');
  });
  it('mindspan-score: not a diagnosis and buyer link', () => {
    const s = pages['mindspan-score'];
    expect(s).toMatch(/not a diagnosis/i);
    expect(s).toContain('/assessment?src=work-buyer');
    expect(s).toContain('Sample');
    expect(s).toContain('2024 Lancet Commission');
  });
  it('mindspan-score: sample uses the assessment direction (lower is better) and a real band', () => {
    const s = pages['mindspan-score'];
    expect(s).toContain('Lower is better.');
    expect(s).toMatch(/Band: (Sharp|Early drift|Time for a plan|Act now)</);
  });
});
