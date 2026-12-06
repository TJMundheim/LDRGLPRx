import { describe, it, expect } from 'vitest';
import { LADDERS, strengthMoveForWeek, strengthVisible, strengthDaysThisWeek, chairStandSummary, STRENGTH_SAFETY } from './strength.js';

describe('strength', () => {
  it('visible only from week 3', () => {
    expect(strengthVisible(2)).toBe(false);
    expect(strengthVisible(3)).toBe(true);
    expect(strengthVisible(18)).toBe(true);
  });
  it('ladders per the owner', () => {
    expect(LADDERS.squat.rungs).toHaveLength(4);
    expect(LADDERS.push.rungs).toHaveLength(5);
    expect(LADDERS.pull.rungs).toHaveLength(4);
    expect(LADDERS.squat.rungs[0]).toBe('Sit-to-stand from a chair');
    expect(STRENGTH_SAFETY).toBe('Start on the easy rung. Pain means stop. If you have a condition, check with your doctor first.');
  });
  it('weekly move schedule', () => {
    expect(strengthMoveForWeek(3)).toEqual(['squat']);
    expect(strengthMoveForWeek(5)).toEqual(['push']);
    expect(strengthMoveForWeek(7)).toEqual(['pull']);
    expect(strengthMoveForWeek(9)).toEqual(['carry']);
    expect(strengthMoveForWeek(11)).toEqual(['balance']);
    expect(strengthMoveForWeek(12)).toHaveLength(5);
  });
  it('counts distinct strength days in the week', () => {
    const rows = [
      { dateActionId: '2026-12-01#strength-day' }, { dateActionId: '2026-12-03#strength-day' },
      { dateActionId: '2026-12-09#strength-day' }, { dateActionId: '2026-12-02#steps' },
    ];
    expect(strengthDaysThisWeek(rows, ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'])).toBe(2);
  });
  it('chair stand baseline, latest, delta', () => {
    expect(chairStandSummary([])).toEqual({ baseline: null, latest: null, delta: null });
    const one = [{ dateActionId: '2026-12-01#chair-stand-30s', value: 9 }];
    expect(chairStandSummary(one)).toEqual({ baseline: 9, latest: 9, delta: null });
    const two = [...one, { dateActionId: '2027-01-12#chair-stand-30s', value: 13 }];
    expect(chairStandSummary(two)).toEqual({ baseline: 9, latest: 13, delta: 4 });
  });
});
