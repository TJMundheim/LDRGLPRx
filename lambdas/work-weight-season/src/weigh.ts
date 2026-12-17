/** Pure weigh-in math. Weights stay inside this module's inputs; callers only ever see pct / lbs aggregates. */
import type { Row } from '../../work-challenge-board/src/board';
import { daysBetween, isoWeek, type Season } from './season';

export interface W { date: string; v: number }
export const WEIGH_ACTION = 'count-weight';
const round1 = (n: number) => Math.round(n * 10) / 10;

/** userId -> weigh-ins sorted by date (one per day, last row wins). Rows dated after `today` are dropped. */
export function series(rows: Row[], today: string): Map<string, W[]> {
  const byUser = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || r.dateActionId.slice(i + 1) !== WEIGH_ACTION) continue;
    const date = r.dateActionId.slice(0, i);
    if (date > today || typeof r.value !== 'number' || !(r.value > 0)) continue;
    const m = byUser.get(r.userId) ?? new Map<string, number>();
    m.set(date, r.value); byUser.set(r.userId, m);
  }
  return new Map([...byUser].map(([id, m]) => [id, [...m].map(([date, v]) => ({ date, v })).sort((a, b) => a.date.localeCompare(b.date))]));
}

export const inSeason = (ws: W[] | undefined, s: Season): W[] => (ws ?? []).filter(w => w.date >= s.start && w.date <= s.end);

/** % lost (gain clamps to 0) and net lbs (unclamped). Needs >=2 weigh-ins, first and latest >=7 days apart. */
export function personPct(ws: W[]): { pct: number; lbs: number } | null {
  if (ws.length < 2) return null;
  const a = ws[0], b = ws[ws.length - 1];
  if (daysBetween(a.date, b.date) < 7) return null;
  return { pct: Math.max(0, round1(((a.v - b.v) / a.v) * 100)), lbs: a.v - b.v };
}

export const consistentWeeks = (ws: W[]) => new Set(ws.map(w => isoWeek(w.date))).size;

/** Season k-2 loser (>=1%) with a weigh-in IN season k-1 whose latest is at or below their k-2 finish. */
export function heldItOff(prev: W[], inK1: W[]): boolean {
  const p = personPct(prev);
  if (!p || p.pct < 1 || !inK1.length) return false;
  return inK1[inK1.length - 1].v <= prev[prev.length - 1].v;
}

/** Company aggregate over participants (non-null pct). */
export function companyStats(results: ({ pct: number; lbs: number } | null)[]) {
  const p = results.filter((r): r is { pct: number; lbs: number } => r !== null);
  return {
    participants: p.length,
    lbsTogether: Math.round(p.reduce((s, r) => s + r.lbs, 0)),
    avgPct: p.length ? round1(p.reduce((s, r) => s + r.pct, 0) / p.length) : 0,
  };
}
