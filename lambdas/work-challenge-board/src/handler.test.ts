import { describe, it, expect, vi } from 'vitest';
vi.mock('./data', () => ({
  getUser: vi.fn(async (id: string) => (id === 'u1' ? { id, orgCode: 'test-co', peoId: 'test-peo' } : id === 'u2' ? { id } : null)),
  usersInPeo: vi.fn(async () => [{ id: 'u1', orgCode: 'test-co', peoId: 'test-peo' }]),
  metricRows: vi.fn(async () => []),
}));
import { handler, challengeWindow } from './handler';
import { metricRows } from './data';

const ev = (sub?: string) => ({ requestContext: { authorizer: { jwt: { claims: sub ? { sub } : {} } } } }) as never;

describe('handler', () => {
  it('401 without a JWT sub', async () => {
    expect((await handler(ev()) as { statusCode: number }).statusCode).toBe(401);
  });
  it('empty mine:null when the caller has no orgCode', async () => {
    const r = await handler(ev('u2')) as { statusCode: number; body: string };
    expect(JSON.parse(r.body)).toEqual({ mine: null });
  });
  it('returns the board for a tagged caller, warming-up with no participants', async () => {
    const r = await handler(ev('u1')) as { body: string };
    const b = JSON.parse(r.body);
    expect(b.peoId).toBe('test-peo');
    expect(b.mine).toMatchObject({ orgCode: 'test-co', company: 'Test Company', rank: null, status: 'warming-up' });
  });
});

describe('CHALLENGE_METRIC', () => {
  const run = async (m?: string) => {
    if (m === undefined) delete process.env.CHALLENGE_METRIC; else process.env.CHALLENGE_METRIC = m;
    vi.mocked(metricRows).mockClear();
    const b = JSON.parse(((await handler(ev('u1'))) as { body: string }).body);
    return { b, action: vi.mocked(metricRows).mock.calls[0][2] };
  };
  it('defaults to steps', async () => {
    const { b, action } = await run();
    expect(action).toBe('count-steps');
    expect(b).toMatchObject({ metric: 'steps', unit: 'steps/day' });
  });
  it('sleep and water select their actionIds', async () => {
    expect((await run('sleep')).action).toBe('count-sleep');
    const w = await run('water');
    expect(w.action).toBe('count-water');
    expect(w.b).toMatchObject({ metric: 'water', unit: 'glasses/day' });
  });
  it('invalid falls back to steps', async () => {
    const { b, action } = await run('bogus');
    expect(action).toBe('count-steps');
    expect(b.metric).toBe('steps');
    delete process.env.CHALLENGE_METRIC;
  });
});

describe('challengeWindow', () => {
  it('uses env dates when valid', () => {
    expect(challengeWindow({ CHALLENGE_START: '2026-12-01', CHALLENGE_END: '2026-12-14' }, new Date())).toEqual({ start: '2026-12-01', end: '2026-12-14' });
  });
  it('falls back to the current month on missing or bad env', () => {
    const now = new Date('2026-12-03T00:00:00Z');
    expect(challengeWindow({}, now)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(challengeWindow({ CHALLENGE_START: 'x', CHALLENGE_END: 'y' }, now)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });
});
