/** Pure ranking core. No I/O. Output carries company-level aggregates only. */
export interface Row { userId: string; dateActionId: string; value?: number | null }
export interface UserTag { id: string; orgCode?: string | null; peoId?: string | null; familyTag?: string | null }
export type Registry = Record<string, { company: string; peoId: string }>;
export interface Window { start: string; end: string }
/** avgSteps holds the active metric's company average (map miles for texas); name kept for older apps. */
export interface CompanyRow { company: string; rank: number | null; avgSteps: number | null; status: 'ranked' | 'warming-up' }

import { ROUTE, STEPS_PER_MAP_MILE } from './texas';

export const MIN_PARTICIPANTS = 5;
export const STEPS_ACTION = 'count-steps';

export type Metric = 'steps' | 'sleep' | 'water' | 'texas';
export interface MetricDef { actionId: string; unit: string; decimals: number; total?: boolean; perUnit?: number }
/** Per-person figure: daily average, or (total metrics) total / perUnit. */
export const personValue = (m: Metric, sum: number, days: number) => METRICS[m].total ? sum / (METRICS[m].perUnit ?? 1) : sum / days;
/** actionIds match apps/clientportal counts.ts COUNT_FIELDS. decimals = rounding of the company average. */
export const METRICS: Record<Metric, MetricDef> = {
  steps: { actionId: 'count-steps', unit: 'steps/day', decimals: 0 },
  sleep: { actionId: 'count-sleep', unit: 'hours/night', decimals: 1 },
  water: { actionId: 'count-water', unit: 'glasses/day', decimals: 0 },
  // total steps in the window / 200 = map miles (sum, not daily average)
  texas: { actionId: 'count-steps', unit: 'map miles', decimals: 0, total: true, perUnit: STEPS_PER_MAP_MILE },
};
export function parseMetric(v?: string | null): Metric {
  return v && Object.prototype.hasOwnProperty.call(METRICS, v) ? (v as Metric) : 'steps';
}

export function currentMonthWindow(now = new Date()): Window {
  const y = now.getUTCFullYear(), m = now.getUTCMonth();
  const pad = (n: number) => String(n).padStart(2, '0');
  return { start: `${y}-${pad(m + 1)}-01`, end: `${y}-${pad(m + 1)}-${pad(new Date(Date.UTC(y, m + 1, 0)).getUTCDate())}` };
}

/** The part of a window that counts: never past today (UTC), so future-dated rows are ignored. */
export function countingWindow(win: Window, now = new Date()): Window {
  const today = now.toISOString().slice(0, 10);
  return { start: win.start, end: win.end < today ? win.end : today };
}

/** The calendar month before the window's start month (UTC). */
export function prevMonthWindow(win: Window): Window {
  return currentMonthWindow(new Date(Date.UTC(+win.start.slice(0, 4), +win.start.slice(5, 7) - 2, 1)));
}

export function rankCompanies(rows: Row[], users: UserTag[], registry: Registry, win: Window, peoId: string, metric: Metric = 'steps'): CompanyRow[] {
  const { actionId, decimals } = METRICS[metric];
  const f = 10 ** decimals;
  const codeOf = new Map<string, string>();
  for (const u of users) {
    if (u.familyTag) continue; // family accounts never count toward company totals
    const reg = u.orgCode ? registry[u.orgCode] : undefined;
    if (reg && reg.peoId === peoId && u.peoId === peoId) codeOf.set(u.id, u.orgCode as string);
  }
  const perUser = new Map<string, { sum: number; days: number }>();
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || !codeOf.has(r.userId)) continue;
    const date = r.dateActionId.slice(0, i);
    if (r.dateActionId.slice(i + 1) !== actionId || date < win.start || date > win.end) continue;
    if (typeof r.value !== 'number' || !(r.value > 0)) continue;
    const a = perUser.get(r.userId) ?? { sum: 0, days: 0 };
    a.sum += r.value; a.days += 1;
    perUser.set(r.userId, a);
  }
  const perCo = new Map<string, number[]>();
  for (const [id, a] of perUser) {
    const code = codeOf.get(id)!;
    perCo.set(code, [...(perCo.get(code) ?? []), personValue(metric, a.sum, a.days)]);
  }
  const all = Object.entries(registry).filter(([, v]) => v.peoId === peoId).map(([code, v]) => {
    const p = perCo.get(code) ?? [];
    const ok = p.length >= MIN_PARTICIPANTS;
    return { code, company: v.company, avg: ok ? Math.round((p.reduce((s, x) => s + x, 0) / p.length) * f) / f : null };
  });
  const ranked = all.filter(c => c.avg !== null).sort((x, y) => y.avg! - x.avg! || x.company.localeCompare(y.company));
  const warming = all.filter(c => c.avg === null).sort((x, y) => x.company.localeCompare(y.company));
  const out = ranked.map((c, i) => ({ ...c, rank: i > 0 && ranked[i - 1].avg === c.avg ? 0 : i + 1 }));
  out.forEach((c, i) => { if (c.rank === 0) c.rank = out[i - 1].rank; });
  return [
    ...out.map(c => ({ company: c.company, rank: c.rank as number, avgSteps: c.avg, status: 'ranked' as const })),
    ...warming.map(c => ({ company: c.company, rank: null, avgSteps: null, status: 'warming-up' as const })),
  ];
}

export function buildBoard(rows: Row[], users: UserTag[], registry: Registry, win: Window, orgCode: string, updatedAt: string, metric: Metric = 'steps') {
  const reg = registry[orgCode];
  if (!reg) return null;
  const companies = rankCompanies(rows, users, registry, win, reg.peoId, metric);
  const me = companies.find(c => c.company === reg.company)!;
  const tx = metric === 'texas' ? { route: ROUTE } : {};
  const miles = metric === 'texas' ? { miles: me.avgSteps } : {};
  return { peoId: reg.peoId, metric, unit: METRICS[metric].unit, window: win, mine: { orgCode, company: reg.company, rank: me.rank, status: me.status, ...miles }, companies, updatedAt, ...tx };
}
