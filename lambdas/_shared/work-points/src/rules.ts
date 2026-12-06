/** Pure participation rules. No I/O, no clock: callers pass `today` (YYYY-MM-DD).
 * Points come from taking part, never from a measured value, so `value` is never read. */

export interface EntryRow {
  dateActionId: string; // "YYYY-MM-DD#actionId"
  completedAt?: string | null; // when the row was written
  value?: number | null; // ignored on purpose
}

export const MIN_ACTIONS_PER_DAY = 3;
export const MAX_BACKFILL_DAYS = 2;
export const MIN_DAYS_PER_WEEK = 5;
export const POINTS = { assessment: 50, retake: 50, day: 5, week: 25, lesson: 5, challenge: 20 } as const;
export const MIN_CHALLENGE_DAYS = 3;

const DAY_MS = 86400000;
const utc = (d: string): number => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
const fmt = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Dates with 3+ distinct counted actions, written within 2 days, never future. Sorted. */
export function keptDays(entries: EntryRow[], today: string): string[] {
  const byDate = new Map<string, Set<string>>();
  for (const e of entries) {
    const i = e.dateActionId.indexOf('#');
    if (i < 0) continue;
    const date = e.dateActionId.slice(0, i);
    if (!DATE_RE.test(date) || date > today) continue;
    if (e.completedAt && (utc(e.completedAt) - utc(date)) / DAY_MS > MAX_BACKFILL_DAYS) continue;
    const set = byDate.get(date) ?? new Set<string>();
    set.add(e.dateActionId.slice(i + 1));
    byDate.set(date, set);
  }
  return [...byDate].filter(([, s]) => s.size >= MIN_ACTIONS_PER_DAY).map(([d]) => d).sort();
}

/** ISO week key "YYYY-Www" (Monday-Sunday weeks). */
export function isoWeekKey(date: string): string {
  const t = utc(date);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Mon=0
  const thursday = t + (3 - dow) * DAY_MS;
  const year = new Date(thursday).getUTCFullYear();
  const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / DAY_MS / 7) + 1;
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Week keys with 5+ kept days. */
export function completedWeekKeys(kept: string[]): string[] {
  const n = new Map<string, number>();
  for (const d of kept) n.set(isoWeekKey(d), (n.get(isoWeekKey(d)) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= MIN_DAYS_PER_WEEK).map(([k]) => k).sort();
}

export function weeksCompleted(entries: EntryRow[], today: string): number {
  return completedWeekKeys(keptDays(entries, today)).length;
}

/** Consecutive kept days. `current` counts back from today (or yesterday if today is not kept yet). */
export function streaks(kept: string[], today: string): { current: number; longest: number } {
  const set = new Set(kept);
  let longest = 0;
  let run = 0;
  let prev = NaN;
  for (const d of [...set].sort()) {
    run = utc(d) - prev === DAY_MS ? run + 1 : 1;
    prev = utc(d);
    longest = Math.max(longest, run);
  }
  let t = set.has(today) ? utc(today) : utc(today) - DAY_MS;
  let current = 0;
  while (set.has(fmt(t))) { current++; t -= DAY_MS; }
  return { current, longest };
}

export interface BadgeInput { entries: EntryRow[]; today: string }
/** Everything a badge needs, derived once. Badges never come from values. */
export function badgeFacts({ entries, today }: BadgeInput) {
  const kept = keptDays(entries, today);
  return { keptDays: kept, weeksCompleted: completedWeekKeys(kept).length, ...streaks(kept, today) };
}

export interface PointEventsInput extends BadgeInput {
  assessments: string[]; // takenAt ISO, any order
  lessonsRead: string[]; // "03"
  challenges: { windowStart: string; daysWithMetric: number }[];
}
export interface PointEvent { eventKey: string; kind: string; points: number }

export function pointEvents(i: PointEventsInput): PointEvent[] {
  const out: PointEvent[] = [];
  const takes = [...i.assessments].sort();
  takes.forEach((t, n) => out.push(n === 0
    ? { eventKey: 'assessment#first', kind: 'assessment', points: POINTS.assessment }
    : { eventKey: `retake#${t}`, kind: 'retake', points: POINTS.retake }));
  const kept = keptDays(i.entries, i.today);
  kept.forEach((d) => out.push({ eventKey: `day#${d}`, kind: 'day', points: POINTS.day }));
  completedWeekKeys(kept).forEach((w) => out.push({ eventKey: `week#${w}`, kind: 'week', points: POINTS.week }));
  [...new Set(i.lessonsRead)].sort().forEach((n) => out.push({ eventKey: `lesson#${n}`, kind: 'lesson', points: POINTS.lesson }));
  i.challenges.filter((c) => c.daysWithMetric >= MIN_CHALLENGE_DAYS)
    .forEach((c) => out.push({ eventKey: `challenge#${c.windowStart}`, kind: 'challenge', points: POINTS.challenge }));
  return out;
}

export interface Milestone { key: string; kind: 'points' | 'weeks'; threshold: number }

/** Keys reached, lowest threshold first, at most `perMemberCap` of them in total.
 * `already` = keys this member was already rewarded for: they count against the cap and are never returned again. */
export function milestonesReached(
  progress: { points: number; weeks: number }, milestones: Milestone[], perMemberCap?: number, already: string[] = [],
): string[] {
  const hit = milestones
    .filter((m) => (m.kind === 'points' ? progress.points : progress.weeks) >= m.threshold)
    .sort((a, b) => a.threshold - b.threshold).map((m) => m.key).filter((k) => !already.includes(k));
  return perMemberCap === undefined ? hit : hit.slice(0, Math.max(0, perMemberCap - already.length));
}
