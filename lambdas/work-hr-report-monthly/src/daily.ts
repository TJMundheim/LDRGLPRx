// "Daily" in the HR report: % of members with 10+ days of daily counts in the month. Dates only, never values.
// The weekly weigh-in (count-weight) is not a daily count and never moves this number.
import type { Row } from '../../work-challenge-board/src/board';

export const MIN_DAILY_DAYS = 10;
const WEIGH_IN = 'count-weight';

export function dailyPct(rows: Row[], memberIds: string[]): number | null {
  if (!memberIds.length) return null;
  const days = new Map<string, Set<string>>();
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || r.dateActionId.slice(i + 1) === WEIGH_IN) continue;
    const s = days.get(r.userId) ?? new Set<string>();
    s.add(r.dateActionId.slice(0, i)); days.set(r.userId, s);
  }
  return Math.round(([...days.values()].filter((s) => s.size >= MIN_DAILY_DAYS).length / memberIds.length) * 100);
}
