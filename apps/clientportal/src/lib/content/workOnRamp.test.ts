import { describe, it, expect } from 'vitest';
import { CYS_WEEKS, BRIDGE_WEEKS, COUNT_WHY, workWeekCopy } from './workOnRamp';

const CYS_IDS = [
  'count-chews', 'count-overnight', 'morning-routine', 'morning-routine', 'count-overnight', 'cys-3-hours',
  'count-chews', 'count-steps', 'count-overnight', 'work-bring-one', 'cys-keep-two', 'morning-routine',
];
const BRIDGE_IDS = ['work-name-the-face', 'work-find-numbers', 'strength', 'protein-breakfast', 'work-stop-one-thing', 'move-retake-assessment'];

// 'drink' is intentionally allowed now (the drinks count); alcohol imagery stays banned.
const BANNED = /biome|supplement|glp|stack|retatrutide|creatine|alcohol(?!ic drinks)|wine|beer|cocktail|liquor|bar\b|\$/i;

function check(list: typeof CYS_WEEKS) {
  for (const w of list) {
    expect(w.why.trim()).not.toBe('');
    expect(w.tonight.trim()).not.toBe('');
    expect(w.how.length).toBeGreaterThanOrEqual(2);
    expect(w.how.length).toBeLessThanOrEqual(3);
    expect([w.why, w.tonight, ...w.how, w.focus ?? '', w.intro ?? ''].join(' ')).not.toMatch(BANNED);
  }
}

describe('CYS_WEEKS', () => {
  it('has 12 entries in week order with the right actionIds and a focus line', () => {
    expect(CYS_WEEKS.map((w) => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(CYS_WEEKS.map((w) => w.actionId)).toEqual(CYS_IDS);
    for (const w of CYS_WEEKS) expect(w.focus?.trim()).toBeTruthy();
  });
  it('has non-empty fields and clean copy', () => check(CYS_WEEKS));
});

describe('BRIDGE_WEEKS', () => {
  it('has 6 entries for weeks 13-18 with the kept baby steps', () => {
    expect(BRIDGE_WEEKS.map((w) => w.week)).toEqual([13, 14, 15, 16, 17, 18]);
    expect(BRIDGE_WEEKS.map((w) => w.actionId)).toEqual(BRIDGE_IDS);
  });
  it('opens week 13 with the voyage line', () => {
    expect(BRIDGE_WEEKS[0].intro).toBe("You've finished Count Yourself Skinny. Now the next voyage: Begin with the End in Mind.");
  });
  it('has non-empty fields and clean copy', () => check(BRIDGE_WEEKS));
});

describe('COUNT_WHY', () => {
  it('explains every daily count, honestly, with no imagery', () => {
    expect(Object.keys(COUNT_WHY).sort()).toEqual(['chews', 'drinks', 'light', 'overnight', 'sleep', 'steps', 'walk', 'water']);
    for (const c of Object.values(COUNT_WHY)) expect([c.why, ...c.how].join(' ')).not.toMatch(BANNED);
    expect(COUNT_WHY.drinks.label).toBe('Alcoholic drinks today');
    expect(COUNT_WHY.steps.how.join(' ')).toContain("Beat yesterday by 500, and reach this week's goal.");
    expect(COUNT_WHY.overnight.why).toContain('Talk to your clinician first');
    for (const w of [2, 9]) expect(workWeekCopy(w)!.why).toContain('Talk to your clinician first');
    expect(COUNT_WHY.drinks.why).toContain('Count them honestly. The number you write down is the one you can change.');
  });
});

describe('workWeekCopy', () => {
  it('looks up weeks 1-18 or returns null', () => {
    expect(workWeekCopy(3)?.actionId).toBe('morning-routine');
    expect(workWeekCopy(13)?.actionId).toBe('work-name-the-face');
    expect(workWeekCopy(18)?.actionId).toBe('move-retake-assessment');
    expect(workWeekCopy(19)).toBeNull();
  });
});
