import { describe, it, expect } from 'vitest';
import {
  keptDays, weeksCompleted, pointEvents, milestonesReached, isoWeekKey, streaks,
} from './index';

const row = (date: string, id: string, written = date, value = 1) => ({
  dateActionId: `${date}#${id}`, completedAt: `${written}T12:00:00Z`, value,
});
const day = (date: string, n = 3, written = date) =>
  ['a', 'b', 'c', 'd', 'e'].slice(0, n).map((id) => row(date, id, written));
const TODAY = '2027-02-01';

describe('keptDays', () => {
  it('2 rows is not kept, 3 is', () => {
    expect(keptDays(day('2027-01-04', 2), TODAY)).toEqual([]);
    expect(keptDays(day('2027-01-04', 3), TODAY)).toEqual(['2027-01-04']);
  });
  it('row written more than 2 days after its date does not count', () => {
    expect(keptDays(day('2027-01-04', 3, '2027-01-07'), TODAY)).toEqual([]);
    expect(keptDays(day('2027-01-04', 3, '2027-01-06'), TODAY)).toEqual(['2027-01-04']);
  });
  it('future-dated rows never count; duplicates count once', () => {
    expect(keptDays(day('2027-02-10', 3), TODAY)).toEqual([]);
    const dup = [...day('2027-01-04', 2), row('2027-01-04', 'a')];
    expect(keptDays(dup, TODAY)).toEqual([]);
  });
  it('ignores values', () => {
    const a = day('2027-01-04').map((r) => ({ ...r, value: 100 }));
    const b = day('2027-01-04').map((r) => ({ ...r, value: 10000 }));
    expect(keptDays(a, TODAY)).toEqual(keptDays(b, TODAY));
  });
});

describe('weeksCompleted', () => {
  const week = (mon: number, n: number) =>
    Array.from({ length: n }, (_, i) => day(`2027-01-${String(mon + i).padStart(2, '0')}`)).flat();
  it('needs 5 kept days in a Monday-Sunday week', () => {
    expect(weeksCompleted(week(4, 4), TODAY)).toBe(0);
    expect(weeksCompleted(week(4, 5), TODAY)).toBe(1);
  });
  it('days split across two weeks do not combine', () => {
    const e = [...week(8, 3), ...week(11, 0), ...day('2027-01-11'), ...day('2027-01-12')];
    expect(weeksCompleted(e, TODAY)).toBe(0);
  });
  it('isoWeekKey', () => {
    expect(isoWeekKey('2027-01-04')).toBe('2027-W01');
    expect(isoWeekKey('2027-01-03')).toBe('2026-W53');
  });
});

describe('streaks', () => {
  it('counts consecutive kept days; a miss resets current but keeps longest', () => {
    const e = ['01', '02', '03', '05', '06'].flatMap((d) => day(`2027-01-${d}`));
    expect(streaks(keptDays(e, TODAY), '2027-01-06')).toEqual({ current: 2, longest: 3 });
    expect(streaks(keptDays(e, TODAY), '2027-01-09').current).toBe(0);
  });
});

describe('pointEvents', () => {
  const base = {
    entries: [...day('2027-01-04'), ...day('2027-01-05')],
    today: TODAY,
    assessments: ['2026-12-01T10:00:00Z', '2027-03-01T10:00:00Z'],
    lessonsRead: ['03'],
    challenges: [{ windowStart: '2027-01-04', daysWithMetric: 3 }, { windowStart: '2027-01-11', daysWithMetric: 2 }],
  };
  it('returns the section 2 table with exact keys', () => {
    const ev = pointEvents({ ...base, assessments: [base.assessments[0], '2027-01-20T10:00:00Z'] });
    const m = Object.fromEntries(ev.map((e) => [e.eventKey, e.points]));
    expect(m).toEqual({
      'assessment#first': 50, 'retake#2027-01-20T10:00:00Z': 50,
      'day#2027-01-04': 5, 'day#2027-01-05': 5, 'lesson#03': 5, 'challenge#2027-01-04': 20,
    });
  });
  it('week event at 25 points', () => {
    const e = Array.from({ length: 5 }, (_, i) => day(`2027-01-0${4 + i}`)).flat();
    const ev = pointEvents({ ...base, entries: e, assessments: [], lessonsRead: [], challenges: [] });
    expect(ev.find((x) => x.eventKey === 'week#2027-W01')?.points).toBe(25);
  });
  it('never changes when values change', () => {
    const v = (n: number) => base.entries.map((r) => ({ ...r, value: n }));
    expect(pointEvents({ ...base, entries: v(1) })).toEqual(pointEvents({ ...base, entries: v(99999) }));
  });
});

describe('milestonesReached', () => {
  const ms = [
    { key: 'p500', kind: 'points' as const, threshold: 500 },
    { key: 'p100', kind: 'points' as const, threshold: 100 },
    { key: 'w4', kind: 'weeks' as const, threshold: 4 },
  ];
  it('handles both kinds', () => {
    expect(milestonesReached({ points: 120, weeks: 4 }, ms).sort()).toEqual(['p100', 'w4']);
    expect(milestonesReached({ points: 0, weeks: 0 }, ms)).toEqual([]);
  });
  it('respects perMemberCap, lowest threshold first', () => {
    expect(milestonesReached({ points: 900, weeks: 9 }, ms, 1)).toEqual(['w4']);
    expect(milestonesReached({ points: 900, weeks: 9 }, ms, 2)).toEqual(['w4', 'p100']);
  });
  it('rewards already written count against the cap and are never returned twice', () => {
    expect(milestonesReached({ points: 900, weeks: 9 }, ms, 1, ['p500'])).toEqual([]);
    expect(milestonesReached({ points: 900, weeks: 9 }, ms, 2, ['p100'])).toEqual(['w4']);
    expect(milestonesReached({ points: 900, weeks: 9 }, ms, 3, ['p100'])).toEqual(['w4', 'p500']);
  });
});
