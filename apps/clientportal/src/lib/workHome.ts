/**
 * At Work home hero: the first thing an employee sees (TJ 2026-12-10: "sterile
 * and clinical" → warm, personal, one clear first action).
 *
 * Pure view model only; no fetches. Copy rules: no age range, no prices, never
 * "coming soon", never "workbook" (say Logbook).
 */
import { WORK_ON_RAMP_WEEKS } from './program.js';

type Row = { dateActionId?: string | null };

/** Week photo slot. TJ's photos land in apps/clientportal/public/images/weeks/week-NN.jpg. */
export function weekImageSrc(week: number): string | null {
  if (!Number.isInteger(week) || week < 1 || week > WORK_ON_RAMP_WEEKS) return null;
  return `/images/weeks/week-${String(week).padStart(2, '0')}.jpg`;
}

/** "The 32 — chew each bite …" → { name: 'The 32', line: 'Chew each bite ….' }. */
export function splitMoveTitle(title: string): { name: string; line: string } {
  const [name, ...rest] = title.split(/\s+—\s+/);
  const tail = rest.join(' — ').trim();
  if (!tail) return { name: name.trim(), line: '' };
  const line = tail.charAt(0).toUpperCase() + tail.slice(1);
  return { name: name.trim(), line: /[.!?]$/.test(line) ? line : `${line}.` };
}

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parts(r: Row): [string, string] {
  const id = r.dateActionId ?? '';
  const h = id.indexOf('#');
  return h > 0 ? [id.slice(0, h), id.slice(h + 1)] : ['', ''];
}

/** Days in a row with anything logged (preferences don't count). Today not logged yet keeps yesterday's streak alive. */
export function dayStreak(entries: Row[], today: string): number {
  const days = new Set<string>();
  for (const r of entries) {
    const [d, a] = parts(r);
    if (d && a && !a.startsWith('pref-')) days.add(d);
  }
  const [y, m, dd] = today.split('-').map(Number);
  const cur = new Date(y, m - 1, dd, 12);
  if (!days.has(today)) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (days.has(ymd(cur))) { n++; cur.setDate(cur.getDate() - 1); }
  return n;
}

/** Daily counts only: the weekly weigh-in (`count-weight`) is not a daily count. */
const isDailyCount = (a: string) => a.startsWith('count-') && a !== 'count-weight';

/** Any daily count saved on that date. */
export function countsLoggedOn(entries: Row[], date: string): boolean {
  return entries.some(r => { const [d, a] = parts(r); return d === date && isDailyCount(a); });
}

export type HeroTone = 'motivate' | 'mitigate' | 'muscle' | 'mind';
export interface HeroModel {
  week: number;
  weekLabel: string;
  weekName: string;
  moveLine: string;
  welcome: boolean;
  ctaLabel: string;
  streak: number;
  streakLabel: string;
  image: string | null;
  tone: HeroTone;
  /** 0-100 through the 18-week on-ramp. */
  progressPct: number;
}

export function heroModel(i: { week: number; title: string; theme: string; entries: Row[]; today: string }): HeroModel {
  const { name, line } = splitMoveTitle(i.title);
  const t = (i.theme || '').toLowerCase();
  const tone: HeroTone = t === 'motivate' || t === 'mitigate' || t === 'muscle' ? t : 'mind';
  const doing = i.entries.filter(r => { const a = parts(r)[1]; return a && !a.startsWith('pref-'); });
  const everCounted = doing.some(r => isDailyCount(parts(r)[1]));
  const streak = dayStreak(i.entries, i.today);
  const inRamp = i.week <= WORK_ON_RAMP_WEEKS;
  return {
    week: i.week,
    weekLabel: inRamp ? `Week ${i.week} of ${WORK_ON_RAMP_WEEKS}` : `Week ${i.week}`,
    weekName: name,
    moveLine: line,
    welcome: i.week === 1 && doing.length === 0,
    ctaLabel: countsLoggedOn(i.entries, i.today) ? "Update today's counts"
      : i.week === 1 && !everCounted ? "Log today's first count" : "Log today's counts",
    streak,
    streakLabel: streak === 0 ? 'Start your streak today' : `${streak}-day streak`,
    image: weekImageSrc(i.week),
    tone,
    progressPct: inRamp ? Math.max(4, Math.round((i.week / WORK_ON_RAMP_WEEKS) * 100)) : 100,
  };
}
