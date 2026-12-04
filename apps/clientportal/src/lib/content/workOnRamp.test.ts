import { describe, it, expect } from 'vitest';
import { WORK_ON_RAMP, workWeekCopy } from './workOnRamp';

const IDS = [
  'work-name-the-face',
  'morning-routine',
  'count-water',
  'work-find-numbers',
  'count-sleep',
  'count-chews',
  'strength',
  'count-steps',
  'protein-breakfast',
  'work-stop-one-thing',
  'work-bring-one',
  'move-retake-assessment',
];

describe('WORK_ON_RAMP', () => {
  it('has 12 entries in week order with the right actionIds', () => {
    expect(WORK_ON_RAMP).toHaveLength(12);
    expect(WORK_ON_RAMP.map((w) => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(WORK_ON_RAMP.map((w) => w.actionId)).toEqual(IDS);
  });

  it('has non-empty fields and clean copy', () => {
    for (const w of WORK_ON_RAMP) {
      expect(w.why.trim()).not.toBe('');
      expect(w.tonight.trim()).not.toBe('');
      expect(w.how.length).toBeGreaterThanOrEqual(2);
      expect(w.how.length).toBeLessThanOrEqual(3);
      const text = [w.why, w.tonight, ...w.how].join(' ');
      expect(text).not.toMatch(/biome|supplement|glp|stack|retatrutide|creatine|alcohol|drink|\$/i);
    }
  });

  it('looks up a week or returns null', () => {
    expect(workWeekCopy(3)?.actionId).toBe('count-water');
    expect(workWeekCopy(13)).toBeNull();
  });
});
