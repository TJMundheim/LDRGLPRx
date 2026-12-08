import { describe, it, expect } from 'vitest';
import { ROUTE, STEPS_PER_MAP_MILE } from './texas';
import { rankCompanies, buildBoard, parseMetric, METRICS, type Row } from './board';
import { buildTeamBoard } from '../../work-team-board/src/teams';

const reg = { a: { company: 'Alpha', peoId: 'p1' }, b: { company: 'Beta', peoId: 'p1' } };
const win = { start: '2026-12-01', end: '2026-12-31' };
const mk = (n: number, code: string) => Array.from({ length: n }, (_, i) => ({ id: `${code}${i}`, orgCode: code, peoId: 'p1' }));
const row = (userId: string, date: string, v: number): Row => ({ userId, dateActionId: `${date}#count-steps`, value: v });

describe('Texas route', () => {
  it('route and constant', () => {
    expect(ROUTE[0]).toEqual({ town: 'El Paso', mile: 0 });
    expect(ROUTE[ROUTE.length - 1]).toEqual({ town: 'Galveston', mile: 1161 });
    expect(STEPS_PER_MAP_MILE).toBe(200);
  });
});

describe('texas metric', () => {
  it('config and parse', () => {
    expect(parseMetric('texas')).toBe('texas');
    expect(METRICS.texas).toMatchObject({ actionId: 'count-steps', unit: 'map miles', decimals: 0 });
  });
  it('uses each person total steps / 200, not the daily average', () => {
    const ua = mk(5, 'a'), ub = mk(5, 'b');
    const rows = [...ua.flatMap(u => [row(u.id, '2026-12-02', 10000), row(u.id, '2026-12-03', 10000)]), ...ub.map(u => row(u.id, '2026-12-02', 12000))];
    const out = rankCompanies(rows, [...ua, ...ub], reg, win, 'p1', 'texas');
    expect(out[0]).toMatchObject({ company: 'Alpha', rank: 1, avgSteps: 100 });
    expect(out[1]).toMatchObject({ company: 'Beta', rank: 2, avgSteps: 60 });
  });
  it('still needs 5 loggers', () => {
    const ua = mk(4, 'a');
    const out = rankCompanies(ua.map(u => row(u.id, '2026-12-02', 9000)), ua, reg, win, 'p1', 'texas');
    expect(out[0]).toMatchObject({ rank: null, status: 'warming-up' });
  });
  it('buildBoard adds route and own miles; steps board does not', () => {
    const ua = mk(5, 'a');
    const rows = ua.map(u => row(u.id, '2026-12-02', 20000));
    const b = buildBoard(rows, ua, reg, win, 'a', 'now', 'texas') as any;
    expect(b.route).toEqual(ROUTE);
    expect(b.mine.miles).toBe(100);
    const w = buildBoard([], ua, reg, win, 'a', 'now', 'texas') as any;
    expect(w.mine.miles).toBeNull();
    const s = buildBoard(rows, ua, reg, win, 'a', 'now', 'steps') as any;
    expect(s.route).toBeUndefined();
    expect(s.mine.miles).toBeUndefined();
    expect(JSON.stringify(b)).not.toMatch(/a0/);
  });
  it('team board ranks by miles and carries route', () => {
    const members = (id: string, who: string) => Array.from({ length: 5 }, (_, i) => ({ userId: `${who}${i}`, teamId: id }));
    const teams = [{ teamId: 't1', name: 'Alpha', joinCode: 'AAAA11' }, { teamId: 't2', name: 'Beta', joinCode: 'BBBB22' }];
    const rows = [...members('t1', 'a').map(m => row(m.userId, '2026-12-02', 20000)), ...members('t2', 'b').map(m => row(m.userId, '2026-12-02', 40000))];
    const b = buildTeamBoard(rows, [...members('t1', 'a'), ...members('t2', 'b')], teams, win, 'texas', 'a0') as any;
    expect(b.route).toEqual(ROUTE);
    expect(b.mine).toMatchObject({ name: 'Alpha', rank: 2, avg: 100 });
    expect(b.teams[0]).toMatchObject({ name: 'Beta', avg: 200 });
    expect(JSON.stringify(b)).not.toMatch(/"a0"|b0/);
    expect((buildTeamBoard(rows, members('t1', 'a'), teams, win, 'steps', 'a0') as any).route).toBeUndefined();
  });
});
