/** Then-vs-now for dated MindSpan retakes (My4MLife at Work). Pure logic; lower scores are better. */
import { factorLabel } from './factorLabels.js';

export const RETAKE_DAYS = 90;
/** At Work: the one retest date is week 18, which starts on day 119. */
export const WORK_RETAKE_DAYS = 18 * 7 - 7;

/** Assessment link on the marketing site; carries the company (org) or family code so the retake stays attached. */
export function retakeUrl(c: { orgCode?: string | null; familyTag?: string | null }): string {
  const base = 'https://my4mlife.com/assessment';
  if (c.familyTag === 'partner') return `${base}?rel=partner`;
  if (c.familyTag) return `${base}?fam=${encodeURIComponent(c.familyTag)}`;
  if (c.orgCode) return `${base}?org=${encodeURIComponent(c.orgCode)}`;
  return base;
}
export const DISMISS_DAYS = 7;
const DAY = 864e5;
const DISMISS_KEY = 'work-retake-dismissed-until';

export interface HistoryRow { takenAt: string; score?: number | null; band?: string | null; top3?: unknown; factorScores?: unknown }
export type FactorChange = { id: string; label: string; from: number; to: number; change: 'improved' | 'same' | 'worse' };
export interface Comparison {
  enough: boolean; first?: HistoryRow; latest?: HistoryRow; previous?: HistoryRow;
  scoreChange: number | null; bandChange: { from: string; to: string } | null; factorChanges: FactorChange[];
}
export interface KeyValueStore { getItem(k: string): string | null; setItem(k: string, v: string): void }

const sorted = (h: HistoryRow[]) => [...h].sort((a, b) => a.takenAt.localeCompare(b.takenAt));
function factors(r?: HistoryRow): Record<string, number> {
  let v = r?.factorScores;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { return {}; } }
  if (!v || typeof v !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) if (typeof n === 'number' && Number.isFinite(n)) out[k] = n;
  return out;
}

export function compareAssessments(history: HistoryRow[]): Comparison {
  const h = sorted(history ?? []);
  const first = h[0], latest = h[h.length - 1];
  if (h.length < 2) return { enough: false, first, scoreChange: null, bandChange: null, factorChanges: [] };
  const previous = h[h.length - 2];
  const a = factors(first), b = factors(latest);
  const factorChanges: FactorChange[] = Object.keys(a).filter(id => id in b).map(id => ({
    id, label: factorLabel(id), from: a[id], to: b[id],
    change: b[id] < a[id] ? 'improved' : b[id] > a[id] ? 'worse' : 'same',
  }));
  const scoreChange = typeof first.score === 'number' && typeof latest.score === 'number' ? latest.score - first.score : null;
  const bandChange = first.band && latest.band && first.band !== latest.band ? { from: first.band, to: latest.band } : null;
  return { enough: true, first, latest, previous, scoreChange, bandChange, factorChanges };
}

/** True 90 days after the latest row (or after signup when there are none). */
export function retakeDue(history: HistoryRow[], now: Date, signupAt?: string | null, days: number = RETAKE_DAYS): boolean {
  const h = sorted(history ?? []);
  const base = h.length ? h[h.length - 1].takenAt : signupAt;
  if (!base) return false;
  const t = new Date(base).getTime();
  return Number.isFinite(t) && now.getTime() - t >= days * DAY;
}

export function isDismissed(store: KeyValueStore, now: Date): boolean {
  try { return now.getTime() < Number(store.getItem(DISMISS_KEY) ?? 0); } catch { return false; }
}
export function dismissFor(store: KeyValueStore, now: Date): void {
  try { store.setItem(DISMISS_KEY, String(now.getTime() + DISMISS_DAYS * DAY)); } catch { /* private mode */ }
}

/** Plain-words summary for the card. Never names a diagnosis or product. */
export function thenVsNowWords(c: Comparison, retest: 'days' | 'week18' = 'days'): { headline: string; lines: string[] } {
  if (!c.enough) return { headline: 'Your starting point is saved.', lines: [`Retake in ${retest === 'week18' ? 'week 18' : '90 days'} to see what moved.`] };
  const d = c.scoreChange;
  const headline = d === null ? 'Here is how your answers moved.'
    : d < 0 ? `Your score moved ${Math.abs(Math.round(d))} points lower, which is better.`
    : d > 0 ? `Your score moved ${Math.round(d)} points higher. That is worth a look.`
    : 'Your score held steady.';
  const lines = c.factorChanges.filter(f => f.change !== 'same').map(f =>
    `${f.label}: ${f.change === 'improved' ? 'better than before' : 'needs another look'}`);
  if (c.bandChange) lines.unshift(`${c.bandChange.from} to ${c.bandChange.to}`);
  return { headline, lines };
}
