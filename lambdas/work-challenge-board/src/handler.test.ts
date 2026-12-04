import { describe, it, expect, vi } from 'vitest';
vi.mock('./data', () => ({
  getUser: vi.fn(async (id: string) => (id === 'u1' ? { id, orgCode: 'test-co', peoId: 'test-peo' } : id === 'u2' ? { id } : null)),
  usersInPeo: vi.fn(async () => [{ id: 'u1', orgCode: 'test-co', peoId: 'test-peo' }]),
  stepRows: vi.fn(async () => []),
}));
import { handler, challengeWindow } from './handler';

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
