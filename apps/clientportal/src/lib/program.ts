/**
 * 12-week program — the Move ladder + program-paced MindSpan scoring (v2).
 *
 * Structure (TJ 2026-07-06, from app-week-mockups Direction 2 + 3):
 *   - Every week has the identical standing tape (gut protocol + protein-first
 *     daily; eating window 5 of 7; walks ×2 + strength ×3–4 weekly; cohort Zoom).
 *   - Each week adds exactly ONE Move — the same Move for the whole cohort —
 *     tracked into the MindSpan Score.
 *   - Months carry the locked 4M arc: M1 MITIGATE, M2 MUSCLE, M3 MOTIVATE→MIND.
 *
 * Scoring (v2, program-paced — the gold ring fills toward 100 across ~12 weeks):
 *   score = round(
 *       0.40 * cumulativePct          // % of ALL program slots completed to date
 *     + 0.20 * (movesDone / 12) * 100 // Moves completed
 *     + 0.15 * rollingPct             // trailing-7-day adherence (daily liveness)
 *     + 0.25 * (100 - riskLoad)       // audit risk, inverted; retest in week 12
 *   )
 *   A perfect week 1 lands ~30-35; only finishing the program approaches 100.
 *
 * Pure module: no Date.now(), no app imports beyond types-by-shape.
 */

export interface ProgramMove {
  week: number;
  month: 1 | 2 | 3;
  theme: 'MITIGATE' | 'MUSCLE' | 'MOTIVATE → MIND' | 'MOTIVATE' | 'MIND';
  title: string;
  /** adherence actionId that measures this Move */
  actionId: string;
  /** distinct days required within the week to complete the Move */
  target: number;
  /** true when the Move rides a standing tape row (no extra tap row needed) */
  standing: boolean;
  /** short row name in the weekly grid for one-off Moves (no standing row to ride) */
  gridLabel?: string;
  /** when set, a day counts only if that day's entry has value >= minValue (count fields) */
  minValue?: number;
}

export type ProgramTrack = 'work' | 'standard';

export const PROGRAM_WEEKS = 12;

export const MOVES: ProgramMove[] = [
  { week: 1,  month: 1, theme: 'MITIGATE', title: 'Start your gut protocol — with your first meal, every day', actionId: 'biome-ns-ultra', target: 7, standing: true },
  { week: 2,  month: 1, theme: 'MITIGATE', title: 'Hold the 9–6 eating window 5 of 7 days', actionId: 'eating-window', target: 5, standing: true },
  { week: 3,  month: 1, theme: 'MITIGATE', title: 'Protein-first 30–40g at every fast-break', actionId: 'protein-breakfast', target: 7, standing: true },
  { week: 4,  month: 1, theme: 'MITIGATE', title: 'Pantry purge — zero seed oils in the house', actionId: 'move-pantry-purge', target: 1, standing: false, gridLabel: 'Pantry purge' },
  { week: 5,  month: 2, theme: 'MUSCLE', title: 'Strength ×3 — log the lifts', actionId: 'strength', target: 3, standing: true },
  { week: 6,  month: 2, theme: 'MUSCLE', title: 'Fasted dawn walk ×5', actionId: 'fasted-walk', target: 5, standing: true },
  { week: 7,  month: 2, theme: 'MUSCLE', title: 'Add one intensity day — hills or sprints', actionId: 'move-intensity', target: 1, standing: false, gridLabel: 'Intensity day' },
  { week: 8,  month: 2, theme: 'MUSCLE', title: 'Sleep week — 3-hour cutoff + cold dark room', actionId: 'move-sleep-protocol', target: 5, standing: false, gridLabel: 'Sleep week' },
  { week: 9,  month: 3, theme: 'MOTIVATE → MIND', title: 'Say it to their face — read your why to the person you named', actionId: 'move-name-your-face', target: 1, standing: false, gridLabel: 'Read your why' },
  { week: 10, month: 3, theme: 'MOTIVATE → MIND', title: 'Heat or cold exposure ×2', actionId: 'move-heat-cold', target: 2, standing: false, gridLabel: 'Heat or cold' },
  { week: 11, month: 3, theme: 'MOTIVATE → MIND', title: 'Book your labs — measure, don’t guess', actionId: 'move-book-labs', target: 1, standing: false, gridLabel: 'Book your labs' },
  { week: 12, month: 3, theme: 'MOTIVATE → MIND', title: 'Retake the assessment — new MindSpan baseline', actionId: 'move-retake-assessment', target: 1, standing: false, gridLabel: 'Retake assessment' },
];

/**
 * Employee ("work") weeks 1-12 = the Count Yourself Skinny 12-week log (TJ
 * 2026-12-05). Week N = index N-1. Source: docs/book-cys/draft/_MASTER.md.
 */
export const WORK_MOVES: ProgramMove[] = [
  { week: 1,  month: 1, theme: 'MITIGATE', title: 'The 32 — chew each bite 32 times, fork down between bites', actionId: 'count-chews', target: 5, standing: false, gridLabel: '32 chews', minValue: 32 },
  { week: 2,  month: 1, theme: 'MITIGATE', title: 'The space — 12 overnight hours, same last bite, same first bite', actionId: 'count-overnight', target: 5, standing: false, gridLabel: '12 overnight hours', minValue: 12 },
  { week: 3,  month: 1, theme: 'MUSCLE', title: 'The walk — make the morning walk your anchor', actionId: 'morning-routine', target: 5, standing: true },
  { week: 4,  month: 1, theme: 'MOTIVATE', title: 'Protect the streak — never miss twice', actionId: 'morning-routine', target: 6, standing: true },
  { week: 5,  month: 2, theme: 'MITIGATE', title: 'Stretch to 14 overnight hours', actionId: 'count-overnight', target: 3, standing: false, gridLabel: '14 overnight hours', minValue: 14 },
  { week: 6,  month: 2, theme: 'MITIGATE', title: 'The 3-hour rule — last bite three hours before lights out', actionId: 'cys-3-hours', target: 7, standing: false, gridLabel: '3 hours before bed' },
  { week: 7,  month: 2, theme: 'MIND', title: 'Taste — notice which foods stop being worth 32 chews', actionId: 'count-chews', target: 5, standing: false, gridLabel: '32 chews', minValue: 32 },
  { week: 8,  month: 2, theme: 'MUSCLE', title: 'Two months strong — 5,000 steps a day', actionId: 'count-steps', target: 5, standing: false, gridLabel: '5,000 steps', minValue: 5000 },
  { week: 9,  month: 3, theme: 'MITIGATE', title: 'The 16 experiment — two or three days, see how your body votes', actionId: 'count-overnight', target: 2, standing: false, gridLabel: '16 overnight hours', minValue: 16 },
  { week: 10, month: 3, theme: 'MOTIVATE', title: 'Someone else — invite one person to start Week 1', actionId: 'work-bring-one', target: 1, standing: false, gridLabel: 'Invite one person' },
  { week: 11, month: 3, theme: 'MOTIVATE', title: 'The maintenance question — pick the counts you’ll keep forever', actionId: 'cys-keep-two', target: 1, standing: false, gridLabel: 'Pick your keepers' },
  { week: 12, month: 3, theme: 'MIND', title: 'Finish loud — seven for seven', actionId: 'morning-routine', target: 7, standing: true },
];

/** Weeks 13-18: the bridge into Begin with the End in Mind (the 2026-12-04 baby steps, kept). */
export const WORK_ON_RAMP_WEEKS = 18;
export const WORK_BRIDGE: ProgramMove[] = [
  { week: 13, month: 3, theme: 'MOTIVATE', title: 'Name the face — write down who you’re doing this for', actionId: 'work-name-the-face', target: 1, standing: false, gridLabel: 'Name the face' },
  { week: 14, month: 3, theme: 'MITIGATE', title: 'Find your numbers — last BP and A1C, or check BP at a pharmacy', actionId: 'work-find-numbers', target: 1, standing: false, gridLabel: 'Find your numbers' },
  { week: 15, month: 3, theme: 'MUSCLE', title: '10 sit-to-stands', actionId: 'strength', target: 3, standing: false, gridLabel: 'Sit-to-stands' },
  { week: 16, month: 3, theme: 'MITIGATE', title: 'Protein first at your first meal', actionId: 'protein-breakfast', target: 5, standing: false, gridLabel: 'Protein first' },
  { week: 17, month: 3, theme: 'MITIGATE', title: 'Stop one thing that’s hurting you — name it, skip it', actionId: 'work-stop-one-thing', target: 5, standing: false, gridLabel: 'Skipped it' },
  { week: 18, month: 3, theme: 'MIND', title: 'Retake MindSpan — see where you stand now', actionId: 'move-retake-assessment', target: 1, standing: false, gridLabel: 'Retake MindSpan' },
];

/** Bridge Move for a raw week 13-18, else null. */
export function bridgeMoveForWeek(rawWeek: number): ProgramMove | null {
  return WORK_BRIDGE.find(m => m.week === rawWeek) ?? null;
}

/** Daily count targets for a work member's week (CYS log: steps 2,500 -> 5,000 -> 8,000; overnight 12 -> 14). */
export function workDailyTargets(week: number): { stepsMin: number; overnightMin: number; threeHours: boolean } {
  const w = Math.max(1, Math.round(week));
  return {
    stepsMin: w <= 4 ? 2500 : w <= 9 ? 5000 : 8000,
    overnightMin: w <= 6 ? 12 : 14,
    threeHours: w >= 6,
  };
}

/** When the program clock starts: work members count from the day they switched to work. */
export function memberStartAt(track: string | null | undefined, createdAt: string | null | undefined, workStartedAt: string | null | undefined): string | null {
  if (track === 'work' && workStartedAt) return workStartedAt;
  return createdAt ?? null;
}

export function movesFor(track?: ProgramTrack | null): ProgramMove[] {
  return track === 'work' ? WORK_MOVES : MOVES;
}

export function moveForWeek(week: number, track?: ProgramTrack | null): ProgramMove {
  const w = Math.min(PROGRAM_WEEKS, Math.max(1, Math.round(week)));
  return movesFor(track)[w - 1];
}

// ── date helpers (local time, mirror mindspan.ts) ───────────────────────────
function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}
export function startOfWeekMon(d: Date): Date {
  const out = new Date(d);
  const dow = out.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  out.setDate(out.getDate() + diff);
  out.setHours(0, 0, 0, 0);
  return out;
}

/** Monday of program week 1, given "now" and the member's current week.
 * LEGACY derivation — drifts if the member attests early. Prefer anchoring
 * to the signup date via programAnchor()/calendarWeek(). */
export function programStart(now: Date, currentWeek: number): Date {
  return addDays(startOfWeekMon(now), -7 * (Math.max(1, currentWeek) - 1));
}

/** Fixed program anchor: Monday of the week the member signed up. */
export function programAnchor(createdAt: string | Date | null | undefined, now: Date): Date {
  const d = createdAt ? new Date(createdAt) : now;
  return startOfWeekMon(Number.isNaN(d.getTime()) ? now : d);
}

/** Whole days from a→b using UTC midnights (DST-safe — raw ms division drifts
 * across spring-forward/fall-back). */
function dayDiff(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86400000);
}

/** Calendar program week (1-12) elapsed since the anchor Monday. */
export function calendarWeek(anchor: Date, now: Date): number {
  return Math.min(PROGRAM_WEEKS, calendarWeekRaw(anchor, now));
}

/** Unclamped calendar week (>=1) elapsed since the anchor Monday. */
export function calendarWeekRaw(anchor: Date, now: Date): number {
  return Math.max(1, Math.floor(dayDiff(anchor, startOfWeekMon(now)) / 7) + 1);
}

/** Unclamped member week (13+ = year-round phase). */
export function programWeekRaw(createdAt: string | Date | null | undefined, now: Date): number {
  return calendarWeekRaw(programAnchor(createdAt, now), now);
}

/** The member's program week. The calendar alone paces it (TJ 2026-10-30):
 * every Monday after the signup week is a new week; the cohort-call tick no
 * longer gates progression (members got stuck when they forgot to tick it). */
export function memberWeek(createdAt: string | Date | null | undefined, now: Date): number {
  return calendarWeek(programAnchor(createdAt, now), now);
}

export interface EntryLike {
  dateActionId: string;
  value?: number | null;
}

// Retired action ids still present in DDB from earlier app versions. Counting
// them at read time (rather than a risky data migration) means every member's
// historical taps register (audit 2026-07-07 #3/#20).
const ID_ALIASES: Record<string, string> = {
  'mitigate-biome-ns': 'biome-ns-ultra',
  'mitigate-eating-window': 'eating-window',
  'muscle-strength': 'strength',
};

function parse(e: EntryLike): { date: string; actionId: string } | null {
  const i = e.dateActionId.indexOf('#');
  if (i === -1) return null;
  const rawId = e.dateActionId.slice(i + 1);
  return { date: e.dateActionId.slice(0, i), actionId: ID_ALIASES[rawId] ?? rawId };
}

/** Distinct days with `actionId` inside [weekStart, weekStart+6]. */
export function daysHitInWeek(entries: EntryLike[], actionId: string, weekStart: Date, minValue?: number): number {
  const days = new Set<string>();
  for (let i = 0; i < 7; i++) days.add(toDateStr(addDays(weekStart, i)));
  const hits = new Set<string>();
  for (const e of entries) {
    const p = parse(e);
    if (!p || p.actionId !== actionId || !days.has(p.date)) continue;
    if (minValue !== undefined && !(typeof e.value === 'number' && e.value >= minValue)) continue;
    hits.add(p.date);
  }
  return hits.size;
}

export interface MoveProgress {
  done: number;
  target: number;
  complete: boolean;
}

/** A daily-cadence Move (target 7 / 5) in the member's SIGNUP week can't
 * require more days than remain from signup day → that week's Sunday. Clamp so
 * a mid-week joiner isn't handed an impossible Week-1 Move (audit #0/#4). */
export function effectiveTarget(move: ProgramMove, weekStart: Date, signupDate?: Date): number {
  if (!signupDate) return move.target;
  const weekEnd = addDays(weekStart, 6);
  if (signupDate <= weekStart || signupDate > weekEnd) return move.target;
  const availDays = dayDiff(signupDate, weekEnd) + 1;
  return Math.min(move.target, Math.max(1, availDays));
}

export function moveProgress(entries: EntryLike[], move: ProgramMove, weekStart: Date, signupDate?: Date): MoveProgress {
  const target = effectiveTarget(move, weekStart, signupDate);
  const done = Math.min(daysHitInWeek(entries, move.actionId, weekStart, move.minValue), target);
  return { done, target, complete: done >= target };
}

/** Number of Moves (weeks 1..currentWeek) whose target was hit in their own week. */
export function movesCompleted(entries: EntryLike[], now: Date, currentWeek: number, startDate?: Date, signupDate?: Date, track?: ProgramTrack | null): number {
  const start = startDate ?? programStart(now, currentWeek);
  let done = 0;
  const moves = movesFor(track);
  for (let w = 1; w <= Math.min(currentWeek, PROGRAM_WEEKS); w++) {
    const ws = addDays(start, (w - 1) * 7);
    if (moveProgress(entries, moves[w - 1], ws, signupDate).complete) done++;
  }
  return done;
}

/** actionIds of work Moves (weeks 1-12) and bridge steps (13-18) completed in their own week (empty for standard). */
export function completedOnRampIds(entries: EntryLike[], createdAt: string | Date | null | undefined, now: Date, track?: ProgramTrack | null): Set<string> {
  const out = new Set<string>();
  if (track !== 'work') return out;
  const anchor = programAnchor(createdAt, now);
  const cw = calendarWeekRaw(anchor, now);
  const signup = createdAt ? new Date(createdAt) : undefined;
  const signupDate = signup && !Number.isNaN(signup.getTime()) ? signup : undefined;
  for (const m of [...WORK_MOVES, ...WORK_BRIDGE]) {
    if (m.week > Math.min(cw, WORK_ON_RAMP_WEEKS)) continue;
    if (moveProgress(entries, m, addDays(anchor, (m.week - 1) * 7), signupDate).complete) out.add(m.actionId);
  }
  return out;
}

// Program slot model (TJ 2026-07-06): 2 dailies × 84 days + (window 5 +
// walks 2 + strength 3) × 12 weeks + 12 Moves. The eating window allows two
// off-days (breakfast with the grandkids — walk 30 min after); strength 2–3×.
const DAILY_IDS = ['biome-ns-ultra', 'protein-breakfast'];
const WEEKLY_TARGETS: Array<[string, number]> = [['eating-window', 5], ['fasted-walk', 2], ['strength', 3]];
export const TOTAL_PROGRAM_SLOTS = 2 * 7 * PROGRAM_WEEKS + 10 * PROGRAM_WEEKS + PROGRAM_WEEKS; // 300
const WORK_DAILY_IDS = ['morning-routine'];
const WORK_TOTAL_SLOTS = 7 * PROGRAM_WEEKS + WORK_MOVES.length; // 96

function dailyIdsFor(track?: ProgramTrack | null): string[] { return track === 'work' ? WORK_DAILY_IDS : DAILY_IDS; }
function weeklyTargetsFor(track?: ProgramTrack | null): Array<[string, number]> { return track === 'work' ? [] : WEEKLY_TARGETS; }
export function totalProgramSlots(track?: ProgramTrack | null): number { return track === 'work' ? WORK_TOTAL_SLOTS : TOTAL_PROGRAM_SLOTS; }

/**
 * Percent (0-100) of the WHOLE program completed so far. The denominator is
 * always the full 12 weeks — this is the "ring slowly fills over three months"
 * semantic, not a rolling-quality number.
 */
export function programCumulativePct(entries: EntryLike[], now: Date, currentWeek: number, startDate?: Date, signupDate?: Date, track?: ProgramTrack | null): number {
  const start = startDate ?? programStart(now, currentWeek);
  const today = toDateStr(now);
  let hits = 0;

  // dailies: distinct day#action from program start through today
  const dailySeen = new Set<string>();
  for (const e of entries) {
    const p = parse(e);
    if (!p || !dailyIdsFor(track).includes(p.actionId)) continue;
    if (p.date < toDateStr(start) || p.date > today) continue;
    dailySeen.add(`${p.date}#${p.actionId}`);
  }
  hits += dailySeen.size;

  // weeklies: capped per week
  for (let w = 1; w <= Math.min(currentWeek, PROGRAM_WEEKS); w++) {
    const ws = addDays(start, (w - 1) * 7);
    for (const [id, cap] of weeklyTargetsFor(track)) {
      hits += Math.min(daysHitInWeek(entries, id, ws), cap);
    }
  }

  hits += movesCompleted(entries, now, currentWeek, start, signupDate, track);
  return Math.round((100 * hits) / totalProgramSlots(track));
}

/**
 * Per-week aggregate of a tracked input across the whole 12-week program,
 * anchored to signup (TJ 2026-07-08). Two modes:
 *   - 'average': mean of the metric's `value` readings in each week (vitals:
 *     BP / pulse / SpO₂ / weight / waist — measured one-or-more times a week).
 *   - 'count':   distinct days the action was completed in each week (boolean
 *     behaviors: morning routine, or any tape row).
 * Returns an array of length `weeks`; entries with no data are null.
 */
export function weeklyAggregate(
  entries: EntryLike[],
  actionId: string,
  anchor: Date,
  mode: 'average' | 'count',
  weeks = PROGRAM_WEEKS,
): Array<number | null> {
  const out: Array<number | null> = [];
  for (let w = 0; w < weeks; w++) {
    const ws = addDays(anchor, w * 7);
    const days = new Set<string>();
    for (let i = 0; i < 7; i++) days.add(toDateStr(addDays(ws, i)));
    if (mode === 'count') {
      const hit = new Set<string>();
      for (const e of entries) {
        const p = parse(e);
        if (p && p.actionId === actionId && days.has(p.date)) hit.add(p.date);
      }
      out.push(hit.size > 0 ? hit.size : null);
    } else {
      // average of the latest value per day, over days with a reading
      const perDay = new Map<string, number>();
      for (const e of entries) {
        const p = parse(e);
        if (!p || p.actionId !== actionId || !days.has(p.date)) continue;
        if (typeof e.value === 'number' && !Number.isNaN(e.value)) perDay.set(p.date, e.value);
      }
      if (perDay.size === 0) { out.push(null); continue; }
      let sum = 0;
      for (const v of perDay.values()) sum += v;
      out.push(Math.round((sum / perDay.size) * 10) / 10);
    }
  }
  return out;
}

export interface ProgramScoreInputs {
  cumulativePct: number; // 0-100
  rollingPct: number;    // 0-100 trailing 7-day adherence
  riskLoad: number;      // 0-100, higher worse
  movesDone: number;     // 0-12 (work track: 0-12 as well)
}

/** MindSpan Score v2 — program-paced. See module header for weights. */
export function programMindspanScore({ cumulativePct, rollingPct, riskLoad, movesDone }: ProgramScoreInputs): number {
  const raw =
    0.40 * cumulativePct +
    0.20 * (Math.min(movesDone, PROGRAM_WEEKS) / PROGRAM_WEEKS) * 100 +
    0.15 * rollingPct +
    0.25 * (100 - riskLoad);
  return Math.min(100, Math.max(0, Math.round(raw)));
}

/** Per-week adherence % (standard: 26 slots; work: 7 dailies + 1 Move) for the 12-week bars. */
export function weeklyPctSeries(entries: EntryLike[], now: Date, currentWeek: number, startDate?: Date, signupDate?: Date, track?: ProgramTrack | null): number[] {
  const start = startDate ?? programStart(now, currentWeek);
  const out: number[] = [];
  for (let w = 1; w <= PROGRAM_WEEKS; w++) {
    if (w > currentWeek) { out.push(0); continue; }
    const ws = addDays(start, (w - 1) * 7);
    let hits = 0;
    for (const id of dailyIdsFor(track)) hits += daysHitInWeek(entries, id, ws);
    for (const [id, cap] of weeklyTargetsFor(track)) hits += Math.min(daysHitInWeek(entries, id, ws), cap);
    if (moveProgress(entries, movesFor(track)[w - 1], ws, signupDate).complete) hits += 1;
    out.push(Math.round((100 * hits) / (track === 'work' ? 7 + 1 : 2 * 7 + 10 + 1)));
  }
  return out;
}
