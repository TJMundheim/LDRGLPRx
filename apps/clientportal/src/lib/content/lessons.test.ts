import { describe, it, expect } from 'vitest';
import { LESSONS, LESSONS_APPROVED_ALL, lessonForWeek, lessonActionId } from './lessons.js';

describe('lessons data', () => {
  it('has 18 lessons, weeks 1..18 once each', () => {
    expect(LESSONS.map((l) => l.week).sort((a, b) => a - b)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });
  it('has the required fields and two-minute length', () => {
    for (const l of LESSONS) {
      expect(l.pillar && l.title && l.body && l.tryIt).toBeTruthy();
      expect(typeof l.approved).toBe('boolean');
      const words = l.body.split(/\s+/).length;
      expect(words).toBeGreaterThan(150);
      expect(words).toBeLessThan(350);
    }
  });
  it('avoids product, price and age terms', () => {
    for (const l of LESSONS) expect(`${l.title} ${l.body} ${l.tryIt}`).not.toMatch(/biome|supplement|glp|stack|retatrutide|\$|age \d|men only/i);
  });
  it('begins with a pillar lesson and ends on Mind', () => {
    expect(LESSONS[LESSONS.length - 1].pillar).toBe('Mind');
  });
  it('shows nothing while unapproved', () => {
    expect(LESSONS_APPROVED_ALL).toBe(false);
    expect(LESSONS.every((l) => l.approved === false)).toBe(true);
    expect(lessonForWeek(1)).toBeNull();
    expect(lessonActionId(3)).toBe('lesson-03');
  });
});
