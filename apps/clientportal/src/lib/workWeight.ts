/**
 * At Work weight season: fetch + view model, plus the private "stalled" next
 * step. Percent lost only, never pounds per person. Nothing here posts to a server
 * except the board read.
 */
import { CHALLENGE_API_BASE } from './workChallenge.js';

export const WEIGHT_PATH = '/api/work/weight-season';
export { CHALLENGE_API_BASE };

export interface WeightSeason {
  season: { label: string; start: string; end: string; day: number };
  company: { name: string; lbsTogether: number; avgPct: number; participants: number; rank: number | null; of: number | null } | null;
  participants: number;
  me: { pct: number | null; weighIns: number };
  leaders: { name: string; pct: number }[];
  awards: {
    top: { name: string; pct: number } | null;
    consistent: { name: string; weeks: number } | null;
    heldItOff: { season: string; names: string[] } | null;
  } | null;
}

export async function fetchWeightSeason(o: {
  apiBase?: string;
  getToken: () => string | null;
  fetchImpl?: typeof fetch;
}): Promise<WeightSeason | null> {
  if (!o.apiBase) return null;
  const token = o.getToken();
  if (!token) return null;
  try {
    const f = o.fetchImpl ?? fetch;
    const res = await f(`${o.apiBase.replace(/\/+$/, '')}${WEIGHT_PATH}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    return (await res.json()) as WeightSeason;
  } catch {
    return null;
  }
}

export interface WeightView {
  seasonLine: string;
  headline: string | null;
  warmingUp: string | null;
  meLine: string;
  awards: string[];
  leaders: { name: string; display: string }[];
}

const pct = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-US')}%`;

export function weightView(s: WeightSeason | null): WeightView | null {
  if (!s) return null;
  const c = s.company;
  const headline = c && c.lbsTogether > 0 ? `${c.name} has lost ${c.lbsTogether.toLocaleString('en-US')} lbs together` : c ? 'Season under way' : null;
  const meLine = s.me.pct === null || s.me.pct === undefined
    ? 'Weigh in twice, a week apart, to see your %'
    : s.me.pct > 0 ? `You: ${pct(s.me.pct)} down` : 'You: 0% down so far';
  const a = s.awards;
  const awards: string[] = [];
  if (a?.top) awards.push(`Top % lost: ${a.top.name}, ${pct(a.top.pct)}`);
  if (a?.consistent) awards.push(`Most consistent: ${a.consistent.name}, ${a.consistent.weeks} weeks weighed in`);
  if (a?.heldItOff && a.heldItOff.names.length) awards.push(`Held it off: ${a.heldItOff.names.join(', ')}. Kept off their ${a.heldItOff.season} loss`);
  return {
    seasonLine: `Day ${s.season.day} of 90 · ${s.season.label}`,
    headline,
    warmingUp: c ? null : 'The season board shows once 5 people have weighed in twice.',
    meLine,
    awards,
    leaders: (s.leaders ?? []).map(l => ({ name: l.name, display: pct(l.pct) })),
  };
}

// ── Stalled next step (private, on-device only) ──
const DAY = 86400000;
const t = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function stalledWeighIn(rows: { date: string; value: number }[], todayISO: string): boolean {
  const r = [...rows].filter(x => x.date <= todayISO).sort((a, b) => a.date.localeCompare(b.date));
  if (r.length < 3) return false;
  const latest = r[r.length - 1];
  if ((t(latest.date) - t(r[0].date)) / DAY < 21) return false;
  // Compare to the latest weigh-in on or before (latest weigh-in - 21 days), never to the latest itself.
  const cut = new Date(t(latest.date) - 21 * DAY).toISOString().slice(0, 10);
  const prior = [...r].reverse().find(x => x.date <= cut);
  if (!prior) return false;
  return !(latest.value < prior.value);
}

/** Member's own count-weight rows from Adherence entries. */
export function weighInRows(entries: { dateActionId: string; value?: number | null }[]): { date: string; value: number }[] {
  const out: { date: string; value: number }[] = [];
  for (const e of entries) {
    const i = e.dateActionId.indexOf('#');
    if (i < 0 || e.dateActionId.slice(i + 1) !== 'count-weight' || typeof e.value !== 'number') continue;
    out.push({ date: e.dateActionId.slice(0, i), value: e.value });
  }
  return out;
}

export const NUDGE_KEY = 'm4m.weightNudge.lastShown';
export const NUDGE_GAP_MS = 7 * DAY;

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export function nudgeDue(store: Store | null | undefined, now: number): boolean {
  try {
    const v = Number(store?.getItem(NUDGE_KEY));
    return !(v > 0) || now - v >= NUDGE_GAP_MS;
  } catch { return true; }
}
export function markNudgeShown(store: Store | null | undefined, now: number): void {
  try { store?.setItem(NUDGE_KEY, String(now)); } catch { /* ignore */ }
}
