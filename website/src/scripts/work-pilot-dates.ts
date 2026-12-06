/**
 * Pure date logic for the /work/pilot planner and program calendar.
 * All dates are ISO strings (YYYY-MM-DD) and all math is done in UTC, so a
 * daylight-saving change can never move a date. Launch day is day 1 of the pilot.
 */

export const PILOT_DAYS = 90;
export const MIN_LEAD_DAYS = 14;

const DAY = 86400000;
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseISO(iso: string): Date | null {
  if (!ISO_RE.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
}

export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso);
  if (!d) throw new Error('bad date: ' + iso);
  return toISO(new Date(d.getTime() + n * DAY));
}

export function isMonday(iso: string): boolean {
  return parseISO(iso)?.getUTCDay() === 1;
}

/** The first Monday that is at least `minDays` after `todayISO`. */
export function defaultStart(todayISO: string, minDays = MIN_LEAD_DAYS): string {
  let d = addDays(todayISO, minDays);
  while (!isMonday(d)) d = addDays(d, 1);
  return d;
}

/** Local calendar date of a JS Date, as ISO (for "today" in the browser). */
export function localTodayISO(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function formatLong(iso: string): string {
  const d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function formatShort(iso: string): string {
  const d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export interface PilotDates {
  prepStart: string;
  launch: string;
  registrationCloses: string;
  firstReport: string;
  midpoint: string;
  day90: string;
}

/**
 * The monthly report runs on the 1st for the previous month. The first one covers the first FULL
 * calendar month of the pilot: a launch on the 1st counts that month, any other day starts with the next.
 */
export function firstReportDate(startISO: string): string {
  const d = parseISO(startISO);
  if (!d) throw new Error('bad date: ' + startISO);
  const fullMonth = d.getUTCDate() === 1 ? d.getUTCMonth() : d.getUTCMonth() + 1;
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), fullMonth + 1, 1)));
}

/** Key dates. Day 1 = launch day, so day 90 = launch + 89 days. */
export function pilotDates(startISO: string): PilotDates {
  return {
    prepStart: addDays(startISO, -MIN_LEAD_DAYS),
    launch: startISO,
    registrationCloses: addDays(startISO, 13),
    firstReport: firstReportDate(startISO),
    midpoint: addDays(startISO, 44),
    day90: addDays(startISO, PILOT_DAYS - 1),
  };
}

/** Titles of program weeks 1-18. Mirrors WORK_MOVES and WORK_BRIDGE in apps/clientportal/src/lib/program.ts. */
export const PROGRAM_WEEK_TITLES: string[] = [
  'The 32: chew each bite 32 times, fork down between bites',
  'The space: 12 overnight hours, same last bite, same first bite',
  'The walk: make the morning walk your anchor',
  'Protect the streak: never miss twice',
  'Stretch to 14 overnight hours',
  'The 3-hour rule: last bite three hours before lights out',
  'Taste: notice which foods stop being worth 32 chews',
  'Two months strong: 5,000 steps a day',
  'The 16 experiment: two or three days, see how your body votes',
  'Someone else: invite one person to start Week 1',
  'The maintenance question: pick the counts you will keep forever',
  'Finish loud: seven for seven',
  'Name the face: write down who you are doing this for',
  'Find your numbers: last blood pressure and A1C, or check blood pressure at a pharmacy',
  '10 sit-to-stands',
  'Protein first at your first meal',
  'Stop one thing that is hurting you: name it, skip it',
  'Retake MindSpan: see where you stand now',
];

export interface CalendarRow { week: number; start: string; end: string; phase: string; title: string }

/** Program weeks 1-18 for a start date. Week 1 starts on launch day. */
export function programCalendar(startISO: string): CalendarRow[] {
  return PROGRAM_WEEK_TITLES.map((title, i) => ({
    week: i + 1,
    start: addDays(startISO, i * 7),
    end: addDays(startISO, i * 7 + 6),
    phase: i < 12 ? 'Daily counts' : 'The bridge',
    title,
  }));
}

/** Date of the first weekly step after the bridge (week 19). */
export function weeklyStepsStart(startISO: string): string {
  return addDays(startISO, 18 * 7);
}
