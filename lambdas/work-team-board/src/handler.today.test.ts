import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
vi.mock('../../work-challenge-board/src/data', () => ({
  getUser: vi.fn(async (id: string) => ({ id, orgCode: 'test-co', peoId: 'test-peo' })),
  metricRows: vi.fn(async (ids: string[]) =>
    ids.flatMap(userId => [['2026-12-10', 1000], ['2026-12-11', 99999]].map(([d, v]) => ({ userId, dateActionId: `${d}#count-steps`, value: v as number })))),
}));
vi.mock('./store', () => ({
  loadOrg: vi.fn(async () => ({
    teams: [{ teamId: 't1', name: 'Alpha', joinCode: 'ABC' }],
    members: ['a', 'b', 'c', 'd', 'e'].map(userId => ({ userId, teamId: 't1' })),
  })),
}));
import { handler } from './handler';
import { metricRows } from '../../work-challenge-board/src/data';

const ev = { requestContext: { authorizer: { jwt: { claims: { sub: 'a' } } }, http: { method: 'GET' } } } as never;

beforeEach(() => { delete process.env.CHALLENGE_METRIC; delete process.env.CHALLENGE_START; delete process.env.CHALLENGE_END; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-10T15:00:00Z')); });
afterEach(() => vi.useRealTimers());

describe('team board counts only dates up to today', () => {
  it('ignores future rows, keeps the full-month window', async () => {
    const b = JSON.parse(((await handler(ev)) as { body: string }).body);
    expect(b.window).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(b.mine.avg).toBe(1000);
    expect(vi.mocked(metricRows).mock.calls[0][1]).toEqual({ start: '2026-12-01', end: '2026-12-10' });
  });
});
