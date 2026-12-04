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
});
