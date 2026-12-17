/**
 * Contract assumed for ./awards (implementer must match):
 *
 *   import type { Metric, Row, Window } from './board';
 *   export interface Recognition {
 *     leaders: { name: string; value: number }[];
 *     awards: {
 *       top: { name: string; value: number } | null;
 *       improved: { name: string; pct: number } | null;
 *       consistent: { name: string; days: number } | null;
 *     };
 *   }
 *   export function buildRecognition(input: {
 *     people: { id: string; name: string }[];  // already filtered to opted-in, named members of one company
 *     rows: Row[];      // this window's rows, may hold several actions (count-steps plus the metric's own action)
 *     prevRows: Row[];  // previous calendar month's rows (count-steps used for "improved")
 *     win: Window;      // this window; rows outside it are ignored
 *     metric: Metric;
 *   }): Recognition;
 *
 * Assumptions: only people in `people` appear; a person with no valid rows for the metric is not a leader;
 * a row counts only if value is a number > 0 and its date is inside win; leader value =
 * personValue(metric, sum, days) from board.ts (not rounded; tests use whole numbers);
 * `improved` uses count-steps daily averages whatever the metric; prevRows are all in the previous month.
 */
import { describe, it, expect } from 'vitest';
import type { Row } from './board';
import { buildRecognition } from './awards';

const win = { start: '2026-12-01', end: '2026-12-31' };
const d = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const pd = (n: number) => `2026-11-${String(n).padStart(2, '0')}`;
const row = (userId: string, date: string, v: number, a = 'count-steps'): Row => ({ userId, dateActionId: `${date}#${a}`, value: v });
/** n days (starting day 1) of the same value */
const days = (id: string, n: number, v: number, f = d, a = 'count-steps') => Array.from({ length: n }, (_, i) => row(id, f(i + 1), v, a));
const people = (...names: string[]) => names.map(n => ({ id: n.toLowerCase(), name: n }));
const run = (o: Partial<Parameters<typeof buildRecognition>[0]>) =>
  buildRecognition({ people: [], rows: [], prevRows: [], win, metric: 'steps', ...o });

describe('buildRecognition: empty and leaders', () => {
  it('empty input returns empty leaders and null awards', () => {
    expect(run({})).toEqual({ leaders: [], awards: { top: null, improved: null, consistent: null } });
  });
  it('people with no rows are not leaders', () => {
    const r = run({ people: people('Ana', 'Bo'), rows: days('ana', 1, 5000) });
    expect(r.leaders.map(l => l.name)).toEqual(['Ana']);
  });
  it('steps metric: daily average, descending, ties by name', () => {
    const r = run({ people: people('Zed', 'Amy', 'Cy'), rows: [...days('zed', 2, 8000), ...days('amy', 2, 8000), ...days('cy', 2, 9000)] });
    expect(r.leaders).toEqual([{ name: 'Cy', value: 9000 }, { name: 'Amy', value: 8000 }, { name: 'Zed', value: 8000 }]);
    expect(r.awards.top).toEqual({ name: 'Cy', value: 9000 });
  });
  it('texas metric: total steps / 200 = map miles', () => {
    const r = run({ metric: 'texas', people: people('Ana', 'Bo'), rows: [...days('ana', 4, 5000), ...days('bo', 10, 4000)] });
    expect(r.leaders).toEqual([{ name: 'Bo', value: 200 }, { name: 'Ana', value: 100 }]);
    expect(r.awards.top).toEqual({ name: 'Bo', value: 200 });
  });
  it('sleep and water use their own action and daily average', () => {
    const rows = [...days('ana', 2, 7, d, 'count-sleep'), ...days('bo', 2, 9, d, 'count-sleep'), ...days('ana', 2, 99999)];
    const r = run({ metric: 'sleep', people: people('Ana', 'Bo'), rows });
    expect(r.leaders).toEqual([{ name: 'Bo', value: 9 }, { name: 'Ana', value: 7 }]);
    const w = run({ metric: 'water', people: people('Ana'), rows: days('ana', 3, 6, d, 'count-water') });
    expect(w.leaders).toEqual([{ name: 'Ana', value: 6 }]);
  });
  it('caps leaders at 10 and orders them', () => {
    const names = Array.from({ length: 12 }, (_, i) => `P${String(i).padStart(2, '0')}`);
    const rows = names.flatMap((n, i) => days(n.toLowerCase(), 1, 1000 + i * 100));
    const r = run({ people: people(...names), rows });
    expect(r.leaders).toHaveLength(10);
    expect(r.leaders[0]).toEqual({ name: 'P11', value: 2100 });
    expect(r.leaders[9]).toEqual({ name: 'P02', value: 1200 });
  });
  it('non-opted people (not in people) never appear anywhere', () => {
    const r = run({ people: people('Ana'), rows: [...days('ana', 6, 3000), ...days('ghost', 20, 20000)], prevRows: [...days('ghost', 10, 100, pd)] });
    expect(JSON.stringify(r)).not.toMatch(/ghost/i);
    expect(r.leaders).toEqual([{ name: 'Ana', value: 3000 }]);
    expect(r.awards.top?.name).toBe('Ana');
  });
  it('ignores rows outside the window, other actions, zero and missing values', () => {
    const rows = [row('ana', '2026-11-30', 9000), row('ana', '2027-01-01', 9000), row('ana', d(5), 0), { userId: 'ana', dateActionId: `${d(6)}#count-steps`, value: null }, row('ana', d(7), 4000)];
    expect(run({ people: people('Ana'), rows }).leaders).toEqual([{ name: 'Ana', value: 4000 }]);
  });
});

describe('buildRecognition: most consistent', () => {
  it('most logged days wins, counting only days with steps > 0', () => {
    const rows = [...days('ana', 16, 5000), ...days('bo', 10, 9000), row('bo', d(20), 0)];
    expect(run({ people: people('Ana', 'Bo'), rows }).awards.consistent).toEqual({ name: 'Ana', days: 16 });
  });
  it('tie on days goes to the higher metric value, then name', () => {
    const hi = run({ people: people('Ana', 'Bo'), rows: [...days('ana', 5, 4000), ...days('bo', 5, 6000)] });
    expect(hi.awards.consistent).toEqual({ name: 'Bo', days: 5 });
    const nm = run({ people: people('Zed', 'Amy'), rows: [...days('zed', 5, 4000), ...days('amy', 5, 4000)] });
    expect(nm.awards.consistent).toEqual({ name: 'Amy', days: 5 });
  });
  it('is null when nobody logged steps', () => {
    expect(run({ people: people('Ana'), rows: days('ana', 3, 7, d, 'count-sleep'), metric: 'sleep' }).awards.consistent).toBeNull();
  });
});

describe('buildRecognition: most improved', () => {
  it('compares this window avg to last month avg: pct rounded, whole-number percent', () => {
    const r = run({ people: people('Sam'), rows: days('sam', 5, 5900), prevRows: days('sam', 3, 5000, pd) });
    expect(r.awards.improved).toEqual({ name: 'Sam', pct: 18 });
  });
  it('needs at least 3 logged days last month and 5 this month (else null)', () => {
    expect(run({ people: people('Sam'), rows: days('sam', 4, 9000), prevRows: days('sam', 3, 5000, pd) }).awards.improved).toBeNull();
    expect(run({ people: people('Sam'), rows: days('sam', 5, 9000), prevRows: days('sam', 3, 5000, pd) }).awards.improved).not.toBeNull();
  });
  it('last month with only 2 days and this window under 14 days gives null', () => {
    expect(run({ people: people('Sam'), rows: days('sam', 13, 9000), prevRows: days('sam', 2, 1000, pd) }).awards.improved).toBeNull();
  });
  it('pct <= 0 is not an award (equal and decline)', () => {
    expect(run({ people: people('Sam'), rows: days('sam', 5, 5000), prevRows: days('sam', 3, 5000, pd) }).awards.improved).toBeNull();
    expect(run({ people: people('Sam'), rows: days('sam', 5, 4000), prevRows: days('sam', 3, 5000, pd) }).awards.improved).toBeNull();
  });
  it('picks the largest pct among several people', () => {
    const rows = [...days('ana', 5, 6000), ...days('bo', 5, 7500)];
    const prevRows = [...days('ana', 3, 5000, pd), ...days('bo', 3, 5000, pd)];
    expect(run({ people: people('Ana', 'Bo'), rows, prevRows }).awards.improved).toEqual({ name: 'Bo', pct: 50 });
  });
  it('pct tie goes to the higher current average, then name', () => {
    const rows = [...days('ana', 5, 6000), ...days('bo', 5, 12000)];
    const prevRows = [...days('ana', 3, 5000, pd), ...days('bo', 3, 10000, pd)];
    expect(run({ people: people('Ana', 'Bo'), rows, prevRows }).awards.improved).toEqual({ name: 'Bo', pct: 20 });
    const nm = run({ people: people('Zed', 'Amy'), rows: [...days('zed', 5, 6000), ...days('amy', 5, 6000)], prevRows: [...days('zed', 3, 5000, pd), ...days('amy', 3, 5000, pd)] });
    expect(nm.awards.improved).toEqual({ name: 'Amy', pct: 20 });
  });
  it('uses count-steps even when the metric is sleep or texas', () => {
    const rows = [...days('sam', 5, 6000), ...days('sam', 5, 7, d, 'count-sleep')];
    const prevRows = [...days('sam', 3, 5000, pd), ...days('sam', 3, 9, pd, 'count-sleep')];
    expect(run({ metric: 'sleep', people: people('Sam'), rows, prevRows }).awards.improved).toEqual({ name: 'Sam', pct: 20 });
    expect(run({ metric: 'texas', people: people('Sam'), rows, prevRows }).awards.improved).toEqual({ name: 'Sam', pct: 20 });
  });
  it('first-month rule: last month <3 days and >=14 days now compares last 7 logged vs first 7 logged', () => {
    // days 1-7 at 4000, days 8-14 at 6000 -> +50%
    const rows = [...days('sam', 7, 4000), ...Array.from({ length: 7 }, (_, i) => row('sam', d(8 + i), 6000))];
    expect(run({ people: people('Sam'), rows, prevRows: days('sam', 2, 99999, pd) }).awards.improved).toEqual({ name: 'Sam', pct: 50 });
    expect(run({ people: people('Sam'), rows, prevRows: [] }).awards.improved).toEqual({ name: 'Sam', pct: 50 });
  });
  it('first-month rule uses the first 7 and the last 7 of more than 14 logged days', () => {
    const rows = [...days('sam', 7, 4000), ...Array.from({ length: 4 }, (_, i) => row('sam', d(8 + i), 100000)), ...Array.from({ length: 7 }, (_, i) => row('sam', d(12 + i), 5000))];
    expect(run({ people: people('Sam'), rows }).awards.improved).toEqual({ name: 'Sam', pct: 25 });
  });
  it('first-month rule with a decline gives null', () => {
    const rows = [...days('sam', 7, 6000), ...Array.from({ length: 7 }, (_, i) => row('sam', d(8 + i), 4000))];
    expect(run({ people: people('Sam'), rows }).awards.improved).toBeNull();
  });
});
