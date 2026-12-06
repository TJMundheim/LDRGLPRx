import { describe, it, expect } from 'vitest';
import { WORKDAY_OPTIONS, workdayFromRows, workdayCopy, WORKDAY_ACTION, GEAR_URL } from './workday.js';

describe('workday', () => {
  it('has five options with the owner labels', () => {
    expect(WORKDAY_OPTIONS.map(o => o.label)).toEqual(['Daytime, after sunrise', 'Before sunrise', 'Evening', 'Overnight', 'Rotating shifts']);
  });
  it('reads the latest answer by date, null when none', () => {
    expect(workdayFromRows([])).toBeNull();
    const rows = [
      { dateActionId: `2026-12-01#${WORKDAY_ACTION}`, value: 2 },
      { dateActionId: `2026-12-05#${WORKDAY_ACTION}`, value: 4 },
      { dateActionId: '2026-12-06#steps', value: 9 },
    ];
    expect(workdayFromRows(rows)).toBe('overnight');
  });
  it('daytime is unchanged and has no help or gear link', () => {
    const c = workdayCopy('day');
    expect(c.lightLabel).toBe('10 min morning light');
    expect(c.walkLabel).toBe('Morning walk');
    expect(c.help).toEqual([]);
    expect(c.gear).toBe(false);
    expect(workdayCopy(null)).toEqual(c);
  });
  it('maps labels for every other answer', () => {
    expect(workdayCopy('before-sunrise').lightLabel).toBe('10 min of daylight before noon (first break or lunch)');
    expect(workdayCopy('before-sunrise').walkLabel).toBe('First-break walk');
    expect(workdayCopy('before-sunrise').help.join(' ')).toMatch(/window seat/);
    expect(workdayCopy('before-sunrise').help.join(' ')).toMatch(/10,000-lux/);
    expect(workdayCopy('evening').lightLabel).toBe('10 min of daylight soon after you wake');
    expect(workdayCopy('evening').walkLabel).toBe('Walk before your shift');
    expect(workdayCopy('overnight').lightLabel).toBe('Bright light in the first half of your shift');
    expect(workdayCopy('overnight').walkLabel).toBe('Walk before or early in your shift');
    const o = workdayCopy('overnight').help.join(' ');
    for (const s of ['Dim the light', 'sunglasses', 'blacked-out bedroom', 'white noise machine', 'days off']) expect(o).toContain(s);
    expect(workdayCopy('rotating').lightLabel).toBe('Bright light early in your shift');
    const r = workdayCopy('rotating').help.join(' ');
    expect(r).toContain('4+ hours');
    expect(r).toContain('white noise machine');
  });
  it('gear link on the four non-daytime answers only, never Amazon', () => {
    for (const k of ['before-sunrise', 'evening', 'overnight', 'rotating'] as const) expect(workdayCopy(k).gear).toBe(true);
    expect(workdayCopy('day').gear).toBe(false);
    expect(GEAR_URL).toBe('https://www.my4mlife.com/shift-work');
  });
});
