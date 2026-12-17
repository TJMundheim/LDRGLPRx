/** Pure recognition core. No I/O. Input is already limited to opted-in, named members of one company. */
import { METRICS, STEPS_ACTION, personValue } from './board';
import type { Metric, Row, Window } from './board';

export interface Recognition {
  leaders: { name: string; value: number }[];
  awards: {
    top: { name: string; value: number } | null;
    improved: { name: string; pct: number } | null;
    consistent: { name: string; days: number } | null;
  };
}
interface Input { people: { id: string; name: string }[]; rows: Row[]; prevRows: Row[]; win: Window; metric: Metric }
type Series = Map<string, Map<string, number>>; // userId -> date -> value

/** Valid rows (value > 0, date in range) for one action, grouped by user and date. */
function series(rows: Row[], actionId: string, ids: Set<string>, lo?: string, hi?: string): Series {
  const out: Series = new Map();
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || !ids.has(r.userId) || r.dateActionId.slice(i + 1) !== actionId) continue;
    const date = r.dateActionId.slice(0, i);
    if ((lo && date < lo) || (hi && date > hi) || typeof r.value !== 'number' || !(r.value > 0)) continue;
    const m = out.get(r.userId) ?? new Map<string, number>();
    m.set(date, r.value);
    out.set(r.userId, m);
  }
  return out;
}
const avg = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

/** Current vs previous daily average, or first 7 vs last 7 logged days when last month is too thin. */
function growth(cur: Map<string, number> | undefined, prev: Map<string, number> | undefined): { pct: number; cur: number } | null {
  if (!cur) return null;
  let a: number, b: number;
  if (prev && prev.size >= 3) {
    if (cur.size < 5) return null;
    a = avg([...prev.values()]); b = avg([...cur.values()]);
  } else {
    if (cur.size < 14) return null;
    const v = [...cur.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(e => e[1]);
    a = avg(v.slice(0, 7)); b = avg(v.slice(-7));
  }
  const pct = Math.round(((b - a) / a) * 100);
  return pct > 0 ? { pct, cur: b } : null;
}

export function buildRecognition({ people, rows, prevRows, win, metric }: Input): Recognition {
  const ids = new Set(people.map(p => p.id));
  const own = series(rows, METRICS[metric].actionId, ids, win.start, win.end);
  const steps = series(rows, STEPS_ACTION, ids, win.start, win.end);
  const prev = series(prevRows, STEPS_ACTION, ids);
  const val = (id: string) => { const m = own.get(id); return m ? personValue(metric, [...m.values()].reduce((s, x) => s + x, 0), m.size) : 0; };

  const leaders = people.filter(p => own.has(p.id)).map(p => ({ name: p.name, value: val(p.id) }))
    .sort((a, b) => b.value - a.value || byName(a, b)).slice(0, 10);

  const cons = people.filter(p => steps.has(p.id)).map(p => ({ name: p.name, days: steps.get(p.id)!.size, v: val(p.id) }))
    .sort((a, b) => b.days - a.days || b.v - a.v || byName(a, b))[0];

  const imp = people.map(p => ({ name: p.name, g: growth(steps.get(p.id), prev.get(p.id)) }))
    .filter((x): x is { name: string; g: { pct: number; cur: number } } => x.g !== null)
    .sort((a, b) => b.g.pct - a.g.pct || b.g.cur - a.g.cur || byName(a, b))[0];

  return {
    leaders,
    awards: {
      top: leaders[0] ? { ...leaders[0] } : null,
      improved: imp ? { name: imp.name, pct: imp.g.pct } : null,
      consistent: cons ? { name: cons.name, days: cons.days } : null,
    },
  };
}
