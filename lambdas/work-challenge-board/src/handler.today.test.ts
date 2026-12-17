import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./data', () => ({
  getUser: vi.fn(async (id: string) => ({ id, orgCode: 'test-co', peoId: 'test-peo' })),
  usersInPeo: vi.fn(async () => ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, orgCode: 'test-co', peoId: 'test-peo', firstName: id.toUpperCase(), prefs: { showOnBoard: true } }))),
  // today (12-10) = 1000 steps, future (12-11, 12-12) = 99999: demo data pre-loaded for later days
  metricRows: vi.fn(async (ids: string[], w: { start: string }, action = 'count-steps') =>
    w.start.startsWith('2026-12')
      ? ids.flatMap(userId => [['2026-12-10', 1000], ['2026-12-11', 99999], ['2026-12-12', 99999]].map(([d, v]) => ({ userId, dateActionId: `${d}#${action}`, value: v as number })))
      : []),
}));
import { handler, challengeWindow } from './handler';
import { countingWindow } from './board';
import { metricRows } from './data';

const ev = { requestContext: { authorizer: { jwt: { claims: { sub: 'a' } } } } } as never;
const call = async () => JSON.parse(((await handler(ev)) as { body: string }).body);

beforeEach(() => {
  delete process.env.CHALLENGE_METRIC; delete process.env.CHALLENGE_START; delete process.env.CHALLENGE_END;
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-10T15:00:00Z'));
  vi.mocked(metricRows).mockClear();
});
afterEach(() => vi.useRealTimers());

describe('countingWindow', () => {
  it('caps the end at today (UTC) and never extends past the window end', () => {
    const now = new Date('2026-12-10T23:59:00Z');
    expect(countingWindow({ start: '2026-12-01', end: '2026-12-31' }, now)).toEqual({ start: '2026-12-01', end: '2026-12-10' });
    expect(countingWindow({ start: '2026-11-01', end: '2026-11-30' }, now)).toEqual({ start: '2026-11-01', end: '2026-11-30' });
  });
});

describe('only dates up to today count', () => {
  it('company ranking ignores future-dated rows but the response window stays the full month', async () => {
    const b = await call();
    expect(b.window).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(b.companies[0].avgSteps).toBe(1000);
  });
  it('recognition leaders and awards ignore future rows', async () => {
    const b = await call();
    expect(b.recognition.leaders.every((l: { value: number }) => l.value === 1000)).toBe(true);
    expect(b.recognition.awards.top.value).toBe(1000);
    expect(b.recognition.awards.consistent.days).toBe(1);
  });
  it('a row dated today counts (texas: 1000 steps / 200 = 5 map miles)', async () => {
    process.env.CHALLENGE_METRIC = 'texas';
    const b = await call();
    expect(b.mine.miles).toBe(5);
  });
  it('fetches rows only through today', async () => {
    await call();
    expect(vi.mocked(metricRows).mock.calls[0][1]).toEqual({ start: '2026-12-01', end: '2026-12-10' });
  });
  it('challengeWindow itself is still the full month', () => {
    expect(challengeWindow({}, new Date('2026-12-10T00:00:00Z'))).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });
});
