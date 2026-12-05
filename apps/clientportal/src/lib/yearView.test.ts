import { describe, it, expect } from 'vitest';
import { yearViewModel } from './yearView';

const now = new Date(2026, 11, 9, 10, 0, 0);
const weeksAgo = (n: number) => new Date(now.getTime() - n * 7 * 86400000).toISOString();

describe('yearViewModel', () => {
  it('past week 12: raw week, theme header, no "of 12", a card', () => {
    const v = yearViewModel(weeksAgo(20), now, []);
    expect(v.pastOnRamp).toBe(true);
    expect(v.rawWeek).toBeGreaterThan(12);
    expect(v.headerLine).toMatch(new RegExp(`^Week ${v.rawWeek}`));
    expect(v.headerLine).not.toMatch(/of 12/);
    expect(v.card).not.toBeNull();
  });
  it('week 3: on-ramp, no card, header unchanged shape', () => {
    const v = yearViewModel(weeksAgo(2), now, []);
    expect(v.pastOnRamp).toBe(false);
    expect(v.card).toBeNull();
    expect(v.headerLine).toBe('Week 3 of 12');
  });
  it('work: weeks 1-12 are Count Yourself Skinny', () => {
    const v = yearViewModel(weeksAgo(2), now, [], undefined, 'work');
    expect(v.headerLine).toBe('Week 3 of 12 · Count Yourself Skinny');
    expect(v.pastOnRamp).toBe(false);
    expect(v.card).toBeNull();
  });
  it('work: weeks 13-18 are the bridge, no calendar card', () => {
    const v = yearViewModel(weeksAgo(12), now, [], undefined, 'work');
    expect(v.rawWeek).toBe(13);
    expect(v.headerLine).toBe('Bridge week 1 of 6 · Begin with the End in Mind');
    expect(v.bridge).toBe(true);
    expect(v.card).toBeNull();
    expect(yearViewModel(weeksAgo(17), now, [], undefined, 'work').headerLine).toBe('Bridge week 6 of 6 · Begin with the End in Mind');
  });
  it('work: week 19 on is the year-round card', () => {
    const v = yearViewModel(weeksAgo(18), now, [], new Set(), 'work');
    expect(v.rawWeek).toBe(19);
    expect(v.bridge).toBe(false);
    expect(v.card).not.toBeNull();
  });
  it('standard header is unchanged at week 13', () => {
    const v = yearViewModel(weeksAgo(12), now, [], undefined, 'standard');
    expect(v.card).not.toBeNull();
    expect(v.headerLine).toMatch(/^Week 13/);
  });
});
