import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ users: [] as Record<string, unknown>[] }));
vi.mock('./data', () => ({
  getUser: vi.fn(async (id: string) => ({ id, orgCode: 'test-co', peoId: 'test-peo' })),
  usersInPeo: vi.fn(async () => h.users),
  metricRows: vi.fn(async (ids: string[], w: { start: string }, action = 'count-steps') =>
    ids.flatMap((userId, i) => [1, 2, 3, 4, 5, 6].map(d => ({
      userId, dateActionId: `${w.start.slice(0, 8)}0${d}#${action}`, value: action === 'count-steps' ? (w.start.startsWith('2026-11') ? 3000 : 4000 + i * 100) : 8,
    })))),
}));
import { handler } from './handler';
import { getUser, metricRows } from './data';

const mk = (id: string, extra: Record<string, unknown> = {}) => ({ id, orgCode: 'test-co', peoId: 'test-peo', firstName: id.toUpperCase(), ...extra });
const optIn = (extra: Record<string, unknown> = {}) => ({ prefs: { showOnBoard: true }, ...extra });
const ev = { requestContext: { authorizer: { jwt: { claims: { sub: 'a' } } } } } as never;
const call = async () => JSON.parse(((await handler(ev)) as { body: string }).body);

beforeEach(() => {
  delete process.env.CHALLENGE_METRIC;
  process.env.CHALLENGE_START = '2026-12-01'; process.env.CHALLENGE_END = '2026-12-31';
  vi.mocked(metricRows).mockClear();
  h.users = ['a', 'b', 'c', 'd', 'e'].map(id => mk(id));
});

describe('recognition', () => {
  it('is null when the company is warming up', async () => {
    h.users = [mk('a', optIn())];
    const b = await call();
    expect(b.mine.status).toBe('warming-up');
    expect(b.recognition).toBeNull();
  });
  it('lists only opted-in members of the caller company, never family or other companies', async () => {
    h.users = [
      mk('a', optIn()), mk('b', optIn({ prefs: { showOnBoard: true, boardName: '  Bee  ' } })), mk('c'), mk('d'), mk('e'),
      mk('f', { prefs: { showOnBoard: false } }), mk('g', optIn({ familyTag: 'spouse' })),
      mk('h', optIn({ orgCode: 'other-co' })), mk('i', optIn({ firstName: '   ' })),
    ];
    const b = await call();
    expect(b.mine.status).toBe('ranked');
    expect(b.recognition.leaders.map((l: { name: string }) => l.name).sort()).toEqual(['A', 'Bee']);
    const text = JSON.stringify(b.recognition);
    for (const n of ['C', 'D', 'E', 'F', 'G', 'H']) expect(text).not.toContain(`"${n}"`);
    expect(b.recognition.awards.top.name).toBe('Bee');
  });
  it('fetches count-steps for this window and the previous calendar month, only for opted-in ids', async () => {
    h.users = [mk('a', optIn()), mk('b'), mk('c'), mk('d'), mk('e')];
    await call();
    const calls = vi.mocked(metricRows).mock.calls;
    const prev = calls.find(c => c[1].start === '2026-11-01');
    expect(prev).toBeTruthy();
    expect(prev![1]).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(prev![0]).toEqual(['a']);
    expect(prev![2]).toBe('count-steps');
  });
  it('is null for a family-account caller (names go to coworkers only)', async () => {
    vi.mocked(getUser).mockResolvedValueOnce({ id: 'a', orgCode: 'test-co', peoId: 'test-peo', familyTag: 'spouse' });
    h.users = [mk('a', optIn()), mk('b', optIn()), mk('c'), mk('d'), mk('e')];
    const b = await call();
    expect(b.mine.status).toBe('ranked');
    expect(b.recognition).toBeNull();
  });
  it('skips a non-string boardName or firstName instead of failing', async () => {
    h.users = [mk('a', optIn({ prefs: { showOnBoard: true, boardName: 7 }, firstName: 9 })), mk('b', optIn()), mk('c'), mk('d'), mk('e')];
    const b = await call();
    expect(b.recognition.leaders.map((l: { name: string }) => l.name)).toEqual(['B']);
  });
  it('for sleep, still fetches count-steps for the awards', async () => {
    process.env.CHALLENGE_METRIC = 'sleep';
    h.users = [mk('a', optIn()), mk('b'), mk('c'), mk('d'), mk('e')];
    const b = await call();
    expect(vi.mocked(metricRows).mock.calls.some(c => c[2] === 'count-steps' && c[1].start === '2026-12-01' && c[0].join() === 'a')).toBe(true);
    expect(b.recognition.leaders[0]).toEqual({ name: 'A', value: 8 });
    expect(b.recognition.awards.consistent).toEqual({ name: 'A', days: 6 });
  });
});
