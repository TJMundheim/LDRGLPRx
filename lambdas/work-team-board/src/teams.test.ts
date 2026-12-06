import { describe, it, expect } from 'vitest';
import { buildTeamBoard, MIN_TEAM } from './teams';

const win = { start: '2026-12-01', end: '2026-12-31' };
const row = (u: string, v: number, d = '2026-12-02') => ({ userId: u, dateActionId: `${d}#count-steps`, value: v });
const team = (id: string, n: number, who = 'a') => Array.from({ length: n }, (_, i) => ({ userId: `${who}${i}`, teamId: id }));
const teams = [{ teamId: 't1', name: 'Alpha', joinCode: 'AAAA11' }, { teamId: 't2', name: 'Beta', joinCode: 'BBBB22' }];
const logAll = (who: string, n: number, v: number) => Array.from({ length: n }, (_, i) => row(`${who}${i}`, v));

describe('buildTeamBoard', () => {
  it('needs 5 logging members for a number', () => {
    const b = buildTeamBoard(logAll('a', 4, 9000), team('t1', 6), [teams[0]], win, 'steps', 'a0');
    expect(b.teams[0]).toMatchObject({ status: 'warming-up', rank: null, avg: null });
    expect(JSON.stringify(b.teams[0])).not.toMatch(/"(count|members|participants)"/);
  });
  it('a team under 5 members never ranks even if one logs a lot', () => {
    const b = buildTeamBoard([row('a0', 99999)], team('t1', 4), [teams[0]], win, 'steps', 'a0');
    expect(b.teams[0].avg).toBeNull();
    expect(MIN_TEAM).toBe(5);
  });
  it('ranks only with 2 or more ranked teams', () => {
    const rows = [...logAll('a', 5, 8000), ...logAll('b', 5, 10000)];
    const one = buildTeamBoard(logAll('a', 5, 8000), team('t1', 5), [teams[0]], win, 'steps', 'a0');
    expect(one.teams[0]).toMatchObject({ status: 'ranked', avg: 8000, rank: null });
    const two = buildTeamBoard(rows, [...team('t1', 5), ...team('t2', 5, 'b')], teams, win, 'steps', 'a0');
    expect(two.teams.find(t => t.name === 'Beta')?.rank).toBe(1);
    expect(two.mine).toMatchObject({ name: 'Alpha', rank: 2, avg: 8000, joinCode: 'AAAA11' });
  });
  it('ignores rows outside the window and exposes no user ids or join codes of others', () => {
    const rows = [...logAll('a', 5, 8000), row('a0', 1, '2026-11-30')];
    const b = buildTeamBoard(rows, [...team('t1', 5), ...team('t2', 5, 'b')], teams, win, 'steps', 'a0');
    const s = JSON.stringify(b);
    expect(s).not.toMatch(/a0|a1|b0/);
    expect(s).not.toContain('BBBB22');
  });
  it('a caller on no team gets mine:null', () => {
    expect(buildTeamBoard([], [], teams, win, 'steps', 'zz').mine).toBeNull();
  });
});
