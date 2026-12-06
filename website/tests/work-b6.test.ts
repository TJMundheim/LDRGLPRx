import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { computeCost } from '../src/scripts/work-cost';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const work = read('../src/pages/work.astro');
const cost = read('../src/pages/work/cost.astro');
const mod = read('../src/scripts/work-cost.ts');
const competitors = /Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i;

describe('B6 sources', () => {
  for (const [n, src] of [['work.astro', work], ['cost.astro', cost], ['work-cost.ts', mod]] as const) {
    it(`${n}: no dollar figures or banned strings or competitors`, () => {
      expect(src).not.toMatch(/\$\s?\d/);
      expect(src).not.toContain('$0');
      expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook|pays for itself/i);
      expect(src).not.toMatch(competitors);
    });
  }
  it('work.astro: uses WorkLayout, categories, approved strings', () => {
    expect(work).toContain('WorkLayout');
    for (const c of ['Wellness platforms', 'Brain-training apps', 'Mental-health apps', 'Big benefits suites', 'My4MLife at Work']) expect(work).toContain(c);
    expect(work).toContain('Start your free pilot now');
    expect(work).toContain("'lunch-and-learn'");
    expect(work).toContain('You see group totals. Never a person.');
    expect(work).toContain('PRIVACY_RULES');
    expect(work).toContain('WorkLeadForm');
  });
  it('cost.astro: employer page with next step, no ROI', () => {
    expect(cost).toContain('WorkLayout');
    expect(cost).toContain('audience="employer"');
    expect(cost).toContain('What would help your people?');
    expect(cost).toContain('/work/pilot');
    expect(cost).toContain('your estimate');
  });
});

describe('computeCost', () => {
  const base = { headcount: 200, shareOver40: 0.5, shareCaring: 0.2, annualPay: 60000, hoursLostLow: 1, hoursLostHigh: 3, weeksPerYear: 48, paidHoursPerYear: 2080 };
  it('low <= high', () => {
    const r = computeCost(base);
    expect(r.hoursLow).toBeLessThanOrEqual(r.hoursHigh);
    expect(r.dollarsLow).toBeLessThanOrEqual(r.dollarsHigh);
    expect(r.caregivers).toBeCloseTo(20);
  });
  it('zero headcount gives zero', () => {
    const r = computeCost({ ...base, headcount: 0 });
    expect(r.hoursHigh).toBe(0);
    expect(r.dollarsHigh).toBe(0);
  });
  it('echoes assumptions with sources', () => {
    const r = computeCost(base);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(8);
    expect(r.assumptions.every((a) => a.source.length > 0)).toBe(true);
  });
});
