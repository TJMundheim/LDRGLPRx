import { describe, it, expect } from 'vitest';
import { teamView } from './teamBoard';

const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 }, { town: 'Galveston', mile: 1161 }];
const t = (i: number) => ({ name: `t${i}`, status: 'ranked' as const, rank: i, avg: 1, mine: false });
const board = (rank: number | null, extra: object = {}) => ({
  metric: 'texas', unit: 'map miles', route, teams: [1, 2, 3, 4].map(t),
  mine: { name: 'Alpha', status: 'ranked' as const, rank, avg: 512, joinCode: 'AAAA11' }, ...extra,
});
describe('teamView texas', () => {
  it('ranked', () => {
    const v = teamView(board(1)) as any;
    expect(v.text).toBe('Your team: #1 of 4 in the Texas map race. Past Abilene, 512 map miles. Next stop: Fort Worth.');
    expect(v.miles).toBe(512); expect(v.route).toEqual(route);
  });
  it('no rank part when rank is null', () => {
    expect((teamView(board(null)) as any).text).toBe('Your team is in the Texas map race. Past Abilene, 512 map miles. Next stop: Fort Worth.');
  });
  it('done', () => {
    expect((teamView(board(1, { mine: { name: 'A', status: 'ranked', rank: 1, avg: 1300, joinCode: 'X' } })) as any).text).toContain('Made it to Galveston!');
  });
  it('warming up unchanged; steps unchanged; no route -> plain', () => {
    expect((teamView(board(1, { mine: { name: 'A', status: 'warming-up', rank: null, avg: null, joinCode: 'X' } })) as any).text).toBe('Your team is warming up');
    expect((teamView({ ...board(1), metric: 'steps', unit: 'steps/day', route: undefined }) as any).text).toBe('Your team: #1 of 4, 512 steps/day average');
    const v = teamView(board(1, { route: undefined })) as any;
    expect(v.route).toBeUndefined();
    expect(v.text).toBe('Your team: #1 of 4 in the Texas map race');
  });
});

describe('teamView texas standings', () => {
  it('lists ranked teams only, flags mine, and carries the window key', () => {
    const b = board(1, { teams: [{ name: 'Alpha', status: 'ranked', rank: 1, avg: 512, mine: true }, { name: 'Beta', status: 'ranked', rank: 2, avg: 300, mine: false }, { name: 'Warm', status: 'warming-up', rank: null, avg: null, mine: false }] });
    const v = teamView(b) as any;
    expect(v.standings).toEqual([{ name: 'Alpha', miles: 512, mine: true }, { name: 'Beta', miles: 300, mine: false }]);
  });
});

describe('teamView texas window', () => {
  it('carries window.start for the postcard key', () => {
    const v = teamView(board(1, { window: { start: '2026-12-01', end: '2026-12-31' } })) as any;
    expect(v.windowStart).toBe('2026-12-01');
  });
});
