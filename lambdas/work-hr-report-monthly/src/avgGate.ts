// Month-over-month privacy gate: a published average only moves once 3+ new results have arrived,
// so a CEO cannot back out one new joiner's score. n = total assessment results (first takes plus retakes),
// not people: a retake overwrites the stored score, so a people count would freeze the average forever.
import type { Deps } from './run';

export const MIN_NEW = 3;
const prevMonth = (m: string, back: number) => {
  const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 - back, 1));
  return d.toISOString().slice(0, 7);
};

/** Returns the average + count to publish. Falls back to the last published pair when fewer than MIN_NEW new results. */
export async function gateAverage(deps: Deps, orgCode: string, month: string, avg: number | null, n: number) {
  if (avg === null) return { avg, n };
  for (let back = 1; back <= 12; back++) {
    const m = await deps.getMarker(orgCode, prevMonth(month, back));
    if (typeof m?.avg === 'number' && typeof m.n === 'number') return n - m.n >= MIN_NEW ? { avg, n } : { avg: m.avg, n: m.n };
    if (typeof m?.avg === 'number') return { avg, n }; // legacy marker with no count: nothing to compare against
  }
  return { avg, n };
}
