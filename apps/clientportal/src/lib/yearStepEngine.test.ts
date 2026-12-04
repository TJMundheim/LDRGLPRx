import { describe, it, expect } from 'vitest';
import { mondayOfMonthIndex, orderForMember, yearStepForWeek } from './yearStepEngine';
import type { YearStep, MonthTheme } from './content/yearSteps';
import { YEAR_STEPS, MONTH_THEMES } from './content/yearSteps';

const mk = (month: number, order: number, factors?: string[]): YearStep => ({
  id: `m${month}-${order}`, month, order, pillar: 'Mind', title: `T${month}-${order}`,
  why: 'w', how: ['a', 'b'], tonight: 't', actionId: `step-m${month}-${order}`, target: 3, factors,
});
const themes: MonthTheme[] = [
  { month: 1, title: 'Jan', pillar: 'Mind' },
  { month: 2, title: 'Feb', pillar: 'Muscle' },
  { month: 3, title: 'Mar', pillar: 'Mitigate' },
];
const jan = [1, 2, 3, 4].map(o => mk(1, o));
const mar = [1, 2, 3, 4].map(o => mk(3, o));
const all = [...jan, ...mar];

describe('mondayOfMonthIndex', () => {
  it('uses the Monday of the week', () => {
    expect(mondayOfMonthIndex(new Date(2027, 0, 10))).toEqual({ month: 1, index: 1 });
    expect(mondayOfMonthIndex(new Date(2027, 2, 3))).toEqual({ month: 3, index: 1 });
    expect(mondayOfMonthIndex(new Date(2027, 1, 28))).toEqual({ month: 2, index: 4 });
    expect(mondayOfMonthIndex(new Date(2027, 2, 29))).toEqual({ month: 3, index: 5 });
  });
});

describe('yearStepForWeek', () => {
  it('Jan Mondays map to steps 1-4', () => {
    [4, 11, 18, 25].forEach((d, i) => {
      const c = yearStepForWeek(new Date(2027, 0, d), all, themes);
      expect(c.kind).toBe('step');
      if (c.kind === 'step') { expect(c.step.order).toBe(i + 1); expect(c.index).toBe(i + 1); expect(c.theme?.title).toBe('Jan'); }
    });
  });
  it('Sunday Jan 10 is week of Mon Jan 4 -> step 1', () => {
    const c = yearStepForWeek(new Date(2027, 0, 10), all, themes);
    expect(c.kind === 'step' && c.step.order).toBe(1);
  });
  it('no steps for the month -> keep with theme', () => {
    const c = yearStepForWeek(new Date(2027, 1, 3), all, themes);
    expect(c.kind).toBe('keep');
    expect(c.theme?.title).toBe('Feb');
  });
  it('5th Monday -> review of all month steps', () => {
    const c = yearStepForWeek(new Date(2027, 2, 29), all, themes);
    expect(c.kind).toBe('review');
    if (c.kind === 'review') expect(c.steps).toHaveLength(4);
  });
  it('Monday Mar 1, now Mar 3 -> March index 1', () => {
    const c = yearStepForWeek(new Date(2027, 2, 3), all, themes);
    expect(c.kind === 'step' && c.index).toBe(1);
  });
  it('theme null when missing', () => {
    const c = yearStepForWeek(new Date(2027, 0, 4), all, []);
    expect(c.kind).toBe('step');
    expect(c.theme).toBeNull();
  });
  it('personalization moves a tagged step to index 1', () => {
    const steps = [mk(1, 1), mk(1, 2), mk(1, 3, ['sleep']), mk(1, 4)];
    const c = yearStepForWeek(new Date(2027, 0, 4), steps, themes, ['sleep']);
    expect(c.kind === 'step' && c.step.id).toBe('m1-3');
  });
});

describe('orderForMember', () => {
  it('sorts by order; top3 factors first in rank order; stable', () => {
    const s = [mk(1, 3, ['gut']), mk(1, 1), mk(1, 2, ['sleep']), mk(1, 4)];
    expect(orderForMember(s).map(x => x.order)).toEqual([1, 2, 3, 4]);
    expect(orderForMember(s, ['sleep', 'gut']).map(x => x.order)).toEqual([2, 3, 1, 4]);
    expect(orderForMember(s, []).map(x => x.order)).toEqual([1, 2, 3, 4]);
  });
});

describe('real year-step content copy rules', () => {
  const banned = /FDA[- ]approved|retatrutide|coming soon|\$\d|\d+%\s*off|amazon\.|workbook|\bbiome\b|push patch|glp|reta\b|peptide|semaglutide|tirzepatide|buy\b/i;
  it('structure', () => {
    const ids = YEAR_STEPS.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of YEAR_STEPS) {
      expect(s.actionId).toBe('step-' + s.id);
      expect(s.target).toBeGreaterThanOrEqual(1);
      expect(s.target).toBeLessThanOrEqual(7);
      expect(s.how.length).toBeGreaterThanOrEqual(2);
      expect(s.how.length).toBeLessThanOrEqual(4);
    }
  });
  it('no banned phrases', () => {
    const text = JSON.stringify([YEAR_STEPS, MONTH_THEMES]);
    expect(text.match(banned)?.[0]).toBeUndefined();
  });
});

describe('yearStepForWeek twin skipping', () => {
  const twin = { ...mk(1, 1), onRampTwin: 'work-name-the-face' };
  const steps = [twin, mk(1, 2), mk(1, 3)];
  const mon1 = new Date(2026, 0, 5); // first Monday of Jan 2026 -> index 1
  it('without skipTwins the twin shows', () => {
    const c = yearStepForWeek(mon1, steps, themes);
    expect(c.kind === 'step' && c.step.id).toBe('m1-1');
  });
  it('skips a step whose twin is completed', () => {
    const c = yearStepForWeek(mon1, steps, themes, [], new Set(['work-name-the-face']));
    expect(c.kind === 'step' && c.step.id).toBe('m1-2');
  });
  it('returns keep when skipping empties the month', () => {
    const c = yearStepForWeek(mon1, [twin], themes, [], new Set(['work-name-the-face']));
    expect(c.kind).toBe('keep');
  });
  it('real data tags the two twins', () => {
    expect(YEAR_STEPS.find(s => s.id === 'jan-1-name-the-face')?.onRampTwin).toBe('work-name-the-face');
    expect(YEAR_STEPS.find(s => s.id === 'jan-3-keep-your-daily-slot')?.onRampTwin).toBe('morning-routine');
  });
});
