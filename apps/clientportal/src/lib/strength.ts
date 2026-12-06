/** Bodyweight "strength snacks" (owner 2026-12-06). Weekly tap + chair-stand number, stored as Adherence rows. */
export const STRENGTH_ACTION = 'strength-day';
export const CHAIR_ACTION = 'chair-stand-30s';
export const STRENGTH_TARGET = 2;
export const STRENGTH_START_WEEK = 3;
export const STRENGTH_SAFETY = 'Start on the easy rung. Pain means stop. If you have a condition, check with your doctor first.';

export type LadderKey = 'squat' | 'push' | 'pull' | 'carry' | 'balance';
export const LADDERS: Record<LadderKey, { title: string; rungs: string[]; note?: string }> = {
  squat: { title: 'Squat', rungs: ['Sit-to-stand from a chair', 'Air squat holding the counter', 'Free air squat', 'Slow 3-second lowering'] },
  push: { title: 'Push', rungs: ['Wall push-up', 'Counter push-up', 'Sturdy-desk push-up', 'Floor push-up on your knees', 'Full push-up'] },
  pull: {
    title: 'Pull',
    rungs: ['Door-frame lean-back row', 'Door-jamb pull-up bar, legs taking half your body weight', 'Less help from the legs', 'Supported dead hang'],
    note: 'No bar? A resistance band row works instead.',
  },
  carry: { title: 'Carry', rungs: ['A full water jug or bag in each hand, one lap of the office'] },
  balance: { title: 'Balance', rungs: ['Stand on one foot while the coffee brews or while you brush your teeth'] },
};

export const STRENGTH_INTRO = 'A strength snack is 5 to 8 minutes, 2 or 3 days a week, in your work clothes, with no floor needed. Every move is a ladder: pick the rung where you can do 8 to 10 good reps.';

export function strengthVisible(week: number): boolean { return week >= STRENGTH_START_WEEK; }

export function strengthMoveForWeek(week: number): LadderKey[] {
  if (week < STRENGTH_START_WEEK) return [];
  if (week <= 4) return ['squat'];
  if (week <= 6) return ['push'];
  if (week <= 8) return ['pull'];
  if (week <= 10) return ['carry'];
  if (week === 11) return ['balance'];
  return ['squat', 'push', 'pull', 'carry', 'balance'];
}

type Row = { dateActionId: string; value?: number | null };
const act = (r: Row) => r.dateActionId.slice(r.dateActionId.indexOf('#') + 1);
const dt = (r: Row) => r.dateActionId.slice(0, r.dateActionId.indexOf('#'));

export function strengthDaysThisWeek(rows: Row[], weekDates: string[]): number {
  return new Set(rows.filter(r => r.dateActionId.includes('#') && act(r) === STRENGTH_ACTION && weekDates.includes(dt(r))).map(dt)).size;
}

export function chairStandSummary(rows: Row[]): { baseline: number | null; latest: number | null; delta: number | null } {
  const s = rows.filter(r => r.dateActionId.includes('#') && act(r) === CHAIR_ACTION && typeof r.value === 'number')
    .sort((a, b) => dt(a).localeCompare(dt(b)));
  if (!s.length) return { baseline: null, latest: null, delta: null };
  const baseline = s[0].value as number;
  const latest = s[s.length - 1].value as number;
  return { baseline, latest, delta: s.length > 1 ? latest - baseline : null };
}
