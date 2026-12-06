import { describe, it, expect } from 'vitest';
import { badgesFor, BADGES } from './badges.js';

const day = (n: number) => new Date(Date.UTC(2026, 0, 5 + n)).toISOString().slice(0, 10); // Jan 5 2026 is a Monday
const keep = (n: number, value = 1) => ['a', 'b', 'c'].map((a) => ({ dateActionId: `${day(n)}#count-${a}`, completedAt: `${day(n)}T12:00:00Z`, value }));
const run = (from: number, len: number, value = 1) => Array.from({ length: len }, (_, i) => keep(from + i, value)).flat();
const earned = (entries: any[], nowDay: number) => badgesFor(entries, day(0), day(nowDay)).filter((b) => b.earned).map((b) => b.id);

describe('badgesFor', () => {
  it('lists all nine badges in order', () => {
    expect(BADGES.map((b) => b.id)).toEqual(['week-4', 'week-12', 'week-18', 'week-52', 'streak-7', 'streak-14', 'streak-30', 'streak-60', 'streak-100']);
    expect(badgesFor([], day(0), day(0)).every((b) => !b.earned)).toBe(true);
  });
  it('7 straight days earns streak-7 only', () => {
    expect(earned(run(0, 7), 6)).toEqual(['streak-7']);
  });
  it('4 completed weeks earns week-4 and streak-14/7 for a 28 day run', () => {
    expect(earned(run(0, 28), 27)).toEqual(['week-4', 'streak-7', 'streak-14']);
  });
  it('weeks need 5 kept days, not just the calendar passing', () => {
    const sparse = Array.from({ length: 30 }, (_, w) => run(w * 7, 4)).flat();
    expect(earned(sparse, 30 * 7)).toEqual([]);
  });
  it('a missed day resets current but never removes an earned badge', () => {
    const e = [...run(0, 14), ...run(16, 2)];
    expect(earned(e, 17)).toContain('streak-14');
  });
  it('values are ignored', () => {
    expect(earned(run(0, 7, 100), 6)).toEqual(earned(run(0, 7, 10000), 6));
  });
  it('100 day streak earns every streak badge', () => {
    const ids = earned(run(0, 100), 99);
    for (const s of ['streak-7', 'streak-14', 'streak-30', 'streak-60', 'streak-100']) expect(ids).toContain(s);
  });
  it('labels are plain with no health claims', () => {
    for (const b of BADGES) expect(`${b.label} ${b.meaning}`).not.toMatch(/cure|treat|prevent|disease|weight|lose/i);
  });
});
