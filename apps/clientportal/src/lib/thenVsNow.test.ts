import { describe, it, expect } from 'vitest';
import { retakeUrl, WORK_RETAKE_DAYS, compareAssessments, retakeDue, isDismissed, dismissFor, thenVsNowWords, RETAKE_DAYS, DISMISS_DAYS } from './thenVsNow.js';

const row = (takenAt: string, score: number, factors: Record<string, number>, band = 'Time for a plan') =>
  ({ userId: 'u', takenAt, score, band, top3: JSON.stringify(Object.keys(factors).slice(0, 3)), factorScores: JSON.stringify(factors), source: 'assessment' });
const A = row('2026-09-01T10:00:00.000Z', 50, { gut: 4, sleep: 2, stress: 3 }, 'Time for a plan');
const B = row('2026-12-01T10:00:00.000Z', 38, { gut: 2, sleep: 2, stress: 4 }, 'Time for a plan');
const C = row('2027-03-01T10:00:00.000Z', 20, { gut: 1, sleep: 1, stress: 2 }, 'Early drift');
const store = () => { const m: Record<string, string> = {}; return { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; } }; };

describe('compareAssessments', () => {
  it('says not enough yet with fewer than 2 rows', () => {
    expect(compareAssessments([]).enough).toBe(false);
    const one = compareAssessments([A]);
    expect(one.enough).toBe(false);
    expect(one.first?.score).toBe(50);
  });
  it('returns first, latest, previous, score and band change (input order does not matter)', () => {
    const c = compareAssessments([C, A, B]);
    expect(c.enough).toBe(true);
    expect(c.first?.score).toBe(50);
    expect(c.latest?.score).toBe(20);
    expect(c.previous?.score).toBe(38);
    expect(c.scoreChange).toBe(-30);
    expect(c.bandChange).toEqual({ from: 'Time for a plan', to: 'Early drift' });
  });
  it('lists per-factor change first to latest: lower score is better', () => {
    const c = compareAssessments([A, B]);
    const by = Object.fromEntries(c.factorChanges.map(f => [f.id, f.change]));
    expect(by).toEqual({ gut: 'improved', sleep: 'same', stress: 'worse' });
  });
  it('tolerates bad JSON', () => {
    const c = compareAssessments([{ ...A, factorScores: 'nope' }, B]);
    expect(c.enough).toBe(true);
    expect(c.factorChanges).toEqual([]);
  });
});

describe('retakeDue', () => {
  it('is false before 90 days and true at 90 days after the latest row', () => {
    expect(RETAKE_DAYS).toBe(90);
    const taken = new Date(B.takenAt).getTime();
    expect(retakeDue([A, B], new Date(taken + 89 * 864e5))).toBe(false);
    expect(retakeDue([A, B], new Date(taken + 90 * 864e5))).toBe(true);
  });
  it('uses signup when there are no rows; false with neither', () => {
    expect(retakeDue([], new Date('2027-01-01'), '2026-09-01')).toBe(true);
    expect(retakeDue([], new Date('2026-09-20'), '2026-09-01')).toBe(false);
    expect(retakeDue([], new Date('2027-01-01'))).toBe(false);
  });
});

describe('dismiss', () => {
  it('hides for 7 days then shows again', () => {
    expect(DISMISS_DAYS).toBe(7);
    const s = store(); const t = new Date('2027-01-01T00:00:00Z');
    expect(isDismissed(s, t)).toBe(false);
    dismissFor(s, t);
    expect(isDismissed(s, new Date(t.getTime() + 6 * 864e5))).toBe(true);
    expect(isDismissed(s, new Date(t.getTime() + 7 * 864e5))).toBe(false);
  });
  it('survives a storage that throws', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(isDismissed(bad, new Date())).toBe(false);
    expect(() => dismissFor(bad, new Date())).not.toThrow();
  });
});

describe('copy rules', () => {
  it('no age range, no diagnosis words, no product names, both sexes', () => {
    const words = JSON.stringify(thenVsNowWords(compareAssessments([A, B, C]))) + JSON.stringify(thenVsNowWords(compareAssessments([A, B])));
    expect(words).not.toMatch(/\b\d{2}\s*(-|to|–)\s*\d{2}\b.*(years|yrs)|years old|\bage\b/i);
    expect(words).not.toMatch(/diagnos|disease|alzheimer|dementia|BPC|Biome|Genesis|retatrutide|\bmen\b|\bwomen\b/i);
  });
  it('says plainly what moved', () => {
    const w = thenVsNowWords(compareAssessments([A, C]));
    expect(w.headline).toMatch(/lower|better|moved|improved/i);
  });
});

describe('work retest in week 18', () => {
  it('one date: week 18 starts on day 119', () => {
    expect(WORK_RETAKE_DAYS).toBe(119);
    const taken = new Date(B.takenAt).getTime();
    expect(retakeDue([B], new Date(taken + 118 * 864e5), null, WORK_RETAKE_DAYS)).toBe(false);
    expect(retakeDue([B], new Date(taken + 119 * 864e5), null, WORK_RETAKE_DAYS)).toBe(true);
  });
  it('baseline words say week 18, not 90 days', () => {
    const w = thenVsNowWords({ enough: false } as any, 'week18');
    expect(w.lines.join(' ')).toContain('week 18');
    expect(w.lines.join(' ')).not.toContain('90');
  });
  it('retakeUrl carries the company code, else the family code, else nothing', () => {
    expect(retakeUrl({ orgCode: 'ACME1' })).toBe('https://my4mlife.com/assessment?org=ACME1');
    expect(retakeUrl({ familyTag: 'F 9' })).toBe('https://my4mlife.com/assessment?fam=F%209');
    expect(retakeUrl({ orgCode: 'A', familyTag: 'F' })).toBe('https://my4mlife.com/assessment?fam=F');
    expect(retakeUrl({ familyTag: 'partner' })).toBe('https://my4mlife.com/assessment?rel=partner');
    expect(retakeUrl({})).toBe('https://my4mlife.com/assessment');
  });
});
