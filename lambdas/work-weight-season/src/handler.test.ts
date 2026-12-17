import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const h = vi.hoisted(() => ({ users: [] as Record<string, unknown>[], rows: [] as unknown[], caller: 'a' }));
vi.mock('../../audit-complete/src/orgLookup', () => ({
  loadOrgRegistry: async () => ({ 'co-a': { company: 'Alpha', peoId: 'peo' }, 'co-b': { company: 'Beta', peoId: 'peo' }, 'co-c': { company: 'Gamma', peoId: 'peo' } }),
}));
vi.mock('./data', () => ({
  getUser: vi.fn(async (id: string) => h.users.find(u => u.id === id) ?? null),
  usersInPeo: vi.fn(async () => h.users),
  weighRows: vi.fn(async () => h.rows),
}));
import { handler } from './handler';
import { weighRows } from './data';

const mk = (id: string, orgCode = 'co-a', extra: Record<string, unknown> = {}) => ({ id, orgCode, peoId: 'peo', firstName: id.toUpperCase(), ...extra });
const opt = { prefs: { showOnBoard: true } };
const row = (userId: string, date: string, value: number) => ({ userId, dateActionId: `${date}#count-weight`, value });
// pair of weigh-ins 14 days apart; first = f, last = l
const pair = (id: string, f: number, l: number) => [row(id, '2027-01-05', f), row(id, '2027-01-19', l)];
const call = async (sub = h.caller) => {
  const r = await handler({ requestContext: { authorizer: { jwt: { claims: sub ? { sub } : {} } } } } as never) as { statusCode: number; body: string };
  return { status: r.statusCode, raw: r.body, b: JSON.parse(r.body) };
};
const team = (code: string, n: number, prefix: string, extra: Record<string, unknown> = {}) => Array.from({ length: n }, (_, i) => mk(`${prefix}${i}`, code, extra));

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-25T12:00:00Z')); h.caller = 'a0'; });
afterEach(() => vi.useRealTimers());

describe('handler', () => {
  it('401 without sub', async () => { expect((await call('')).status).toBe(401); });
  it('unknown caller gets an empty shape with the season', async () => {
    h.users = []; h.rows = [];
    const { b } = await call('zz');
    expect(b).toMatchObject({ season: { label: 'Season 1', start: '2027-01-01', end: '2027-03-31', day: 25 }, company: null, participants: 0, awards: null, leaders: [] });
  });
  it('ranked company: totals, rank among companies, leaders, awards; no weights anywhere', async () => {
    h.users = [...team('co-a', 5, 'a', opt), ...team('co-b', 5, 'b')];
    h.rows = [
      ...pair('a0', 213.7, 201.3), ...pair('a1', 187.4, 180.1), ...pair('a2', 164.9, 164.9), ...pair('a3', 151.2, 149.6), ...pair('a4', 233.8, 230.2),
      ...['b0', 'b1', 'b2', 'b3', 'b4'].flatMap(id => pair(id, 100.5, 99.5)),
    ];
    const { b, raw } = await call();
    expect(b.company).toMatchObject({ name: 'Alpha', participants: 5, rank: 1, of: 2 });
    expect(b.company.lbsTogether).toBe(Math.round(12.4 + 7.3 + 0 + 1.6 + 3.6));
    expect(b.participants).toBe(5);
    expect(b.me).toEqual({ pct: 5.8, weighIns: 2 });
    expect(b.leaders[0]).toEqual({ name: 'A0', pct: 5.8 });
    expect(b.awards.top).toEqual({ name: 'A0', pct: 5.8 });
    expect(b.awards.consistent.weeks).toBe(2);
    expect(b.awards.heldItOff).toBeNull();
    for (const w of ['213.7', '201.3', '187.4', '180.1', '164.9', '151.2', '149.6', '233.8', '230.2', '100.5', '99.5']) expect(raw).not.toContain(w);
  });
  it('rank 2 when another company has a higher average', async () => {
    h.users = [...team('co-a', 5, 'a', opt), ...team('co-b', 5, 'b')];
    h.rows = [...h.users.flatMap(u => (String(u.id).startsWith('a') ? pair(String(u.id), 100, 99) : pair(String(u.id), 100, 90)))];
    expect((await call()).b.company).toMatchObject({ rank: 2, of: 2 });
  });
  it('unranked under 5 participants: company null, no leaders or awards, participants still shown', async () => {
    h.users = team('co-a', 5, 'a', opt);
    h.rows = ['a0', 'a1', 'a2', 'a3'].flatMap(id => pair(id, 200, 190));
    const { b } = await call();
    expect(b).toMatchObject({ company: null, participants: 4, leaders: [], awards: null, me: { pct: 5, weighIns: 2 } });
  });
  it('family callers get totals but no names', async () => {
    h.users = [...team('co-a', 5, 'a', opt), mk('f', 'co-a', { ...opt, familyTag: 'spouse' })];
    h.rows = [...['a0', 'a1', 'a2', 'a3', 'a4', 'f'].flatMap(id => pair(id, 200, 190))];
    const { b } = await call('f');
    expect(b.company).toMatchObject({ participants: 5, rank: 1 });
    expect(b).toMatchObject({ leaders: [], awards: null, me: { pct: 5 } });
  });
  it('only opted-in names appear, from the callers own company', async () => {
    h.users = [...team('co-a', 4, 'a'), mk('a4', 'co-a', opt), ...team('co-b', 2, 'b', opt)];
    h.rows = h.users.flatMap(u => pair(String(u.id), 200, 190));
    const { b } = await call();
    expect(b.leaders).toEqual([{ name: 'A4', pct: 5 }]);
  });
  it('future-dated rows are ignored and the query is capped at today', async () => {
    h.users = team('co-a', 5, 'a', opt);
    h.rows = h.users.flatMap(u => [row(String(u.id), '2027-01-05', 200), row(String(u.id), '2027-02-20', 150)]);
    const { b } = await call();
    expect(b).toMatchObject({ company: null, participants: 0, me: { pct: null, weighIns: 1 } });
    expect(vi.mocked(weighRows).mock.calls.at(-1)).toEqual([expect.any(Array), '2026-10-03', '2027-01-25']);
  });
});
