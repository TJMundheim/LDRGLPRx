import { describe, it, expect } from 'vitest';
import {
  MOVES,
  PROGRAM_WEEKS,
  TOTAL_PROGRAM_SLOTS,
  moveForWeek,
  programStart,
  startOfWeekMon,
  daysHitInWeek,
  effectiveTarget,
  calendarWeek,
  weeklyAggregate,
  moveProgress,
  movesCompleted,
  programCumulativePct,
  programMindspanScore,
  weeklyPctSeries,
  memberWeek,
  programWeekRaw,
  WORK_MOVES,
  WORK_BRIDGE,
  WORK_ON_RAMP_WEEKS,
  workDailyTargets,
  movesFor,
  totalProgramSlots,
  completedOnRampIds,
} from './program';

// Wed 2026-07-08 — mid-week reference date
const NOW = new Date(2026, 6, 8, 10, 0, 0);
const MON = new Date(2026, 6, 6); // Monday of that week

function e(date: string, actionId: string) {
  return { dateActionId: `${date}#${actionId}` };
}

describe('program ladder', () => {
  it('has exactly 12 moves, one per week, riding the 4M month arc', () => {
    expect(MOVES).toHaveLength(PROGRAM_WEEKS);
    MOVES.forEach((m, i) => expect(m.week).toBe(i + 1));
    expect(MOVES[0].theme).toBe('MITIGATE');
    expect(MOVES[5].theme).toBe('MUSCLE');
    expect(MOVES[11].actionId).toBe('move-retake-assessment');
  });

  it('moveForWeek clamps out-of-range weeks', () => {
    expect(moveForWeek(0).week).toBe(1);
    expect(moveForWeek(99).week).toBe(12);
  });

  it('slot model totals 300', () => {
    expect(TOTAL_PROGRAM_SLOTS).toBe(300);
  });
});

describe('week math', () => {
  it('programStart backs off (week-1) Mondays', () => {
    expect(startOfWeekMon(NOW).getDate()).toBe(6);
    expect(programStart(NOW, 1).getDate()).toBe(6);
    expect(programStart(NOW, 3).getDate()).toBe(22); // June 22
  });

  it('daysHitInWeek counts distinct days only, inside the week', () => {
    const entries = [
      e('2026-07-06', 'fasted-walk'),
      e('2026-07-06', 'fasted-walk'), // dup same day
      e('2026-07-07', 'fasted-walk'),
      e('2026-06-30', 'fasted-walk'), // prior week
    ];
    expect(daysHitInWeek(entries, 'fasted-walk', MON)).toBe(2);
  });

  it('moveProgress completes at target', () => {
    const move = moveForWeek(6); // walks ×5
    const entries = ['06', '07', '08', '09', '10'].map(d => e(`2026-07-${d}`, 'fasted-walk'));
    const p = moveProgress(entries, move, MON);
    expect(p).toEqual({ done: 5, target: 5, complete: true });
  });
});

describe('program-paced scoring (v2)', () => {
  it('a perfect first days-of-week-1 lands low — the ring must be earned', () => {
    // perfect Mon-Wed of week 1: dailies + window × 3 days, move (biome) not yet at 7 days
    const entries: { dateActionId: string }[] = [];
    for (const d of ['06', '07', '08']) {
      for (const a of ['biome-ns-ultra', 'eating-window', 'protein-breakfast']) {
        entries.push(e(`2026-07-${d}`, a));
      }
    }
    const cum = programCumulativePct(entries, NOW, 1);
    expect(cum).toBeLessThanOrEqual(5); // 9 of 300
    const score = programMindspanScore({
      cumulativePct: cum,
      rollingPct: 43, // 9 of 21 rolling slots
      riskLoad: 40,
      movesDone: 0,
    });
    expect(score).toBeGreaterThanOrEqual(20);
    expect(score).toBeLessThanOrEqual(40);
  });

  it('a completed program with lowered risk approaches 100', () => {
    const score = programMindspanScore({ cumulativePct: 100, rollingPct: 100, riskLoad: 10, movesDone: 12 });
    expect(score).toBeGreaterThanOrEqual(95);
  });

  it('movesCompleted honors each move inside its own week', () => {
    // week 1 (biome ×7) fully hit, currently week 2
    const entries: { dateActionId: string }[] = [];
    for (let d = 29; d <= 30; d++) entries.push(e(`2026-06-${d}`, 'biome-ns-ultra'));
    for (let d = 1; d <= 5; d++) entries.push(e(`2026-07-0${d}`, 'biome-ns-ultra'));
    expect(movesCompleted(entries, NOW, 2)).toBe(1);
  });

  it('weeklyPctSeries returns 12 bars, zeros for locked weeks', () => {
    const bars = weeklyPctSeries([], NOW, 3);
    expect(bars).toHaveLength(12);
    expect(bars.slice(3).every(v => v === 0)).toBe(true);
  });
});

describe('audit 2026-07-07 fixes', () => {
  it('effectiveTarget clamps a daily Move in the partial signup week', () => {
    const wkMon = new Date(2026, 6, 6);
    const signup = new Date(2026, 6, 9); // Thu → 4 days left
    expect(effectiveTarget(moveForWeek(1), wkMon, signup)).toBe(4);
    expect(effectiveTarget(moveForWeek(1), new Date(2026, 6, 13), signup)).toBe(7);
  });
  it('Week-1 Biome Move completes for a Thursday signup with 4 taps', () => {
    const wkMon = new Date(2026, 6, 6);
    const signup = new Date(2026, 6, 9);
    const entries = ['09','10','11','12'].map(d => e(`2026-07-${d}`, 'biome-ns-ultra'));
    expect(moveProgress(entries, moveForWeek(1), wkMon, signup).complete).toBe(true);
  });
  it('retired action ids are counted via alias', () => {
    const entries = ['06','07'].map(d => e(`2026-07-${d}`, 'mitigate-biome-ns'));
    expect(daysHitInWeek(entries, 'biome-ns-ultra', new Date(2026, 6, 6))).toBe(2);
  });
  it('calendarWeek is DST-safe across spring-forward', () => {
    expect(calendarWeek(new Date(2026, 2, 2), new Date(2026, 2, 16))).toBe(3);
  });
})

describe('weeklyAggregate (TJ 2026-07-08)', () => {
  const anchor = new Date(2026, 6, 6); // Mon
  it('averages numeric readings per week', () => {
    const entries = [
      { dateActionId: '2026-07-06#measure-sys', value: 120 },
      { dateActionId: '2026-07-08#measure-sys', value: 130 }, // same week 1
      { dateActionId: '2026-07-13#measure-sys', value: 118 }, // week 2
    ];
    const avg = weeklyAggregate(entries, 'measure-sys', anchor, 'average', 12);
    expect(avg[0]).toBe(125);   // (120+130)/2
    expect(avg[1]).toBe(118);
    expect(avg[2]).toBeNull();  // no data
    expect(avg).toHaveLength(12);
  });
  it('counts distinct days per week for boolean behaviors', () => {
    const entries = [
      { dateActionId: '2026-07-06#morning-routine' },
      { dateActionId: '2026-07-07#morning-routine' },
      { dateActionId: '2026-07-07#morning-routine' }, // dup same day
    ];
    const counts = weeklyAggregate(entries, 'morning-routine', anchor, 'count', 12);
    expect(counts[0]).toBe(2);
    expect(counts[1]).toBeNull();
  });
})

describe('memberWeek — the calendar alone paces the program (TJ 2026-10-30)', () => {
  it('a Sep 21 signup is on Week 6 on Oct 30 (no call tick needed)', () => {
    expect(memberWeek('2026-09-21T15:00:00Z', new Date(2026, 9, 30))).toBe(6);
  });
  it('signup week is Week 1; caps at the last program week', () => {
    expect(memberWeek('2026-09-21T15:00:00Z', new Date(2026, 8, 24))).toBe(1);
    expect(memberWeek('2025-01-06T15:00:00Z', new Date(2026, 9, 30))).toBe(PROGRAM_WEEKS);
  });
  it('missing createdAt falls back to Week 1', () => {
    expect(memberWeek(null, new Date(2026, 9, 30))).toBe(1);
  });
});

describe('one-off Moves name themselves in the weekly grid (TJ 2026-11-02)', () => {
  it('every non-standing Move has a short label that is not the generic "The Move"', () => {
    for (const m of MOVES.filter(m => !m.standing)) {
      expect(m.gridLabel, `week ${m.week}`).toBeTruthy();
      expect(m.gridLabel).not.toBe('The Move');
    }
  });
  it('week 7 reads as the intensity day', () => {
    expect(moveForWeek(7).gridLabel).toBe('Intensity day');
  });
});

describe('programWeekRaw (unclamped, year-round)', () => {
  it('counts past 12 on the same Monday-anchored calendar', () => {
    const c = '2026-09-21T15:00:00Z'; // Monday Sep 21 2026
    expect(programWeekRaw(c, new Date(2026, 8, 24))).toBe(1);
    expect(programWeekRaw(c, new Date(2026, 11, 7))).toBe(12);
    expect(programWeekRaw(c, new Date(2026, 11, 14))).toBe(13);
    expect(programWeekRaw(c, new Date(2026, 8, 21 + 59 * 7))).toBe(60);
  });
  it('memberWeek still clamps to 12; missing createdAt is 1', () => {
    expect(memberWeek('2026-09-21T15:00:00Z', new Date(2026, 11, 14))).toBe(12);
    expect(programWeekRaw(null, new Date(2026, 9, 30))).toBe(1);
  });
});

describe('work track', () => {
  const ev = (date: string, id: string, value?: number) => ({ dateActionId: `${date}#${id}`, value });
  const days = (id: string, n: number, value?: number) =>
    Array.from({ length: n }, (_, i) => ev(`2026-07-${String(6 + i).padStart(2, '0')}`, id, value));

  it('movesFor returns WORK_MOVES for work, MOVES otherwise', () => {
    expect(movesFor('work')).toBe(WORK_MOVES);
    expect(movesFor('standard')).toBe(MOVES);
    expect(movesFor()).toBe(MOVES);
    expect(movesFor(null)).toBe(MOVES);
    expect(WORK_MOVES).toHaveLength(12);
  });
  it('WORK_MOVES: one per week, months 1-4/5-8/9-12 -> 1/2/3', () => {
    expect(WORK_MOVES.map(m => m.week)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
    expect(WORK_MOVES.map(m => m.month)).toEqual([1,1,1,1,2,2,2,2,3,3,3,3]);
  });
  it('moveForWeek is track-aware and standard unchanged', () => {
    expect(moveForWeek(1, 'work').actionId).toBe('count-chews');
    expect(moveForWeek(5, 'work').actionId).toBe('count-overnight');
    expect(moveForWeek(12, 'work').actionId).toBe('morning-routine');
    expect(moveForWeek(99, 'work').actionId).toBe('morning-routine');
    expect(moveForWeek(1).actionId).toBe('biome-ns-ultra');
  });
  it('minValue: only entries with value >= minValue count', () => {
    expect(daysHitInWeek(days('count-water', 5, 1), 'count-water', MON, 2)).toBe(0);
    expect(daysHitInWeek(days('count-water', 5, 2), 'count-water', MON, 2)).toBe(5);
    expect(daysHitInWeek(days('count-water', 5), 'count-water', MON, 1)).toBe(0);
    expect(daysHitInWeek(days('count-water', 3), 'count-water', MON)).toBe(3);
    const chews = WORK_MOVES[0]; // week 1: 32 chews
    expect(moveProgress(days('count-chews', 5, 31), chews, MON).complete).toBe(false);
    expect(moveProgress(days('count-chews', 5, 32), chews, MON).complete).toBe(true);
  });
  it('movesCompleted counts one work Move per week in its own week', () => {
    const wk1 = days('count-chews', 5, 32);
    const entries = [...wk1, ev('2026-07-14', 'count-overnight', 12)];
    expect(movesCompleted(entries, NOW, 1, MON, undefined, 'work')).toBe(1);
    expect(movesCompleted(entries, NOW, 1, MON)).toBe(0);
    // week-2 Move (12 overnight hours x5) with only 1 day -> not complete
    expect(movesCompleted(entries, NOW, 2, MON, undefined, 'work')).toBe(1);
    const wk2 = Array.from({ length: 5 }, (_, i) => ev(`2026-07-${13 + i}`, 'count-overnight', 12));
    expect(movesCompleted([...wk1, ...wk2], NOW, 2, MON, undefined, 'work')).toBe(2);
  });
  it('total slots and percent: work = 7*12 + 12', () => {
    expect(totalProgramSlots('work')).toBe(96);
    expect(totalProgramSlots()).toBe(TOTAL_PROGRAM_SLOTS);
    const entries = days('morning-routine', 3);
    expect(programCumulativePct(entries, NOW, 1, MON, undefined, 'work')).toBe(Math.round(300 / 96) );
    // standard ignores morning-routine
    expect(programCumulativePct(entries, NOW, 1, MON)).toBe(0);
  });
  it('weeklyPctSeries for work uses 7 dailies + 1 Move', () => {
    const entries = [...days('morning-routine', 7), ...days('count-chews', 5, 32)];
    const s = weeklyPctSeries(entries, new Date(2026, 6, 12), 1, MON, undefined, 'work');
    expect(s[0]).toBe(Math.round((100 * 8) / 8));
  });
  it('completedOnRampIds: work only, own week', () => {
    const created = '2026-07-06T12:00:00';
    const entries = [...days('count-chews', 5, 32), ev('2026-07-06', 'work-name-the-face'), ev('2026-07-07', 'work-find-numbers')];
    const ids = completedOnRampIds(entries, created, NOW, 'work');
    expect(ids.has('count-chews')).toBe(true);
    expect(ids.has('work-name-the-face')).toBe(false); // bridge step, wrong week
    expect(ids.has('morning-routine')).toBe(false);
    expect(completedOnRampIds(entries, created, NOW, 'standard').size).toBe(0);
    expect(completedOnRampIds(entries, created, NOW).size).toBe(0);
  });
  it('completedOnRampIds covers bridge steps, each in its own week (13-18)', () => {
    const created = '2026-07-06T12:00:00';
    const wk13 = new Date(2026, 6, 6 + 12 * 7); // Monday of week 13
    const later = new Date(2026, 6, 6 + 17 * 7 + 3); // week 18
    const ents = [ev('2026-09-28', 'work-name-the-face'), ev('2026-10-06', 'work-find-numbers'), ev('2026-07-08', 'work-find-numbers')];
    const ids = completedOnRampIds(ents, created, later, 'work');
    expect(ids.has('work-name-the-face')).toBe(true);
    expect(ids.has('work-find-numbers')).toBe(true);
    expect(completedOnRampIds([ev('2026-07-08', 'work-name-the-face')], created, later, 'work').has('work-name-the-face')).toBe(false);
    expect(wk13.getDay()).toBe(1);
  });
  it('WORK_BRIDGE: weeks 13-18 with the kept baby steps; WORK_ON_RAMP_WEEKS = 18', () => {
    expect(WORK_BRIDGE.map(m => m.week)).toEqual([13, 14, 15, 16, 17, 18]);
    expect(WORK_BRIDGE.map(m => m.actionId)).toEqual(['work-name-the-face', 'work-find-numbers', 'strength', 'protein-breakfast', 'work-stop-one-thing', 'move-retake-assessment']);
    expect(WORK_BRIDGE.map(m => m.target)).toEqual([1, 1, 3, 5, 5, 1]);
    expect(WORK_ON_RAMP_WEEKS).toBe(18);
  });
  it('WORK_MOVES follow the Count Yourself Skinny weekly focus', () => {
    expect(WORK_MOVES.map(m => m.actionId)).toEqual(['count-chews','count-overnight','morning-routine','morning-routine','count-overnight','cys-3-hours','count-chews','count-steps','count-overnight','work-bring-one','cys-keep-two','morning-routine']);
    expect(WORK_MOVES.map(m => m.target)).toEqual([5,5,5,6,3,7,5,5,2,1,1,7]);
    expect(WORK_MOVES.filter(m => m.standing).map(m => m.week)).toEqual([3, 4, 12]);
    expect(WORK_MOVES[7].minValue).toBe(5000);
  });
  it('workDailyTargets: steps 2500/5000/8000, overnight 12/14, 3 hours from week 6', () => {
    expect(workDailyTargets(1)).toEqual({ stepsMin: 2500, overnightMin: 12, threeHours: false });
    expect(workDailyTargets(5)).toEqual({ stepsMin: 5000, overnightMin: 12, threeHours: false });
    expect(workDailyTargets(6)).toEqual({ stepsMin: 5000, overnightMin: 12, threeHours: true });
    expect(workDailyTargets(7).overnightMin).toBe(14);
    expect(workDailyTargets(9).stepsMin).toBe(5000);
    expect(workDailyTargets(10).stepsMin).toBe(8000);
    expect(workDailyTargets(12)).toEqual({ stepsMin: 8000, overnightMin: 14, threeHours: true });
  });
  it('score weights still clamp for work', () => {
    expect(programMindspanScore({ cumulativePct: 100, rollingPct: 100, riskLoad: 0, movesDone: 12 })).toBe(100);
  });
});
