import { describe, it, expect, vi } from 'vitest';
import { fetchChallengeBoard, challengeView, type ChallengeBoard } from './workChallenge.js';

const board = (over: Partial<ChallengeBoard['mine']> = {}, end = '2026-12-31'): ChallengeBoard => ({
  peoId: 'p1', window: { start: '2026-12-01', end },
  mine: { orgCode: 'ACME', company: 'Acme', rank: 2, status: 'ranked', ...over },
  companies: [{ company: 'Acme', rank: 2, avgSteps: 8000, status: 'ranked' }, { company: 'B', rank: 1, avgSteps: 9000, status: 'ranked' }, { company: 'C', rank: null, avgSteps: null, status: 'warming-up' }],
  updatedAt: '2026-12-03T00:00:00Z',
});
const now = new Date('2026-12-10T12:00:00Z');

describe('challengeView', () => {
  it('ranked: "#2 of 2"-style line counts ranked companies', () => {
    const v = challengeView(board(), now);
    expect(v.kind).toBe('ranked');
    expect(v.kind === 'ranked' && v.text).toBe('Your company: #2 of 2 in the step challenge');
  });
  it('warming up message', () => {
    const v = challengeView(board({ rank: null, status: 'warming-up' }), now);
    expect(v).toEqual({ kind: 'warming-up', text: "Your company's team is warming up — fewer than 5 people so far." });
  });
  it('after window end returns the finish next-step card', () => {
    const v = challengeView(board({}, '2026-12-05'), now, { sex: 'male' });
    expect(v.kind).toBe('finished');
    expect(v.kind === 'finished' && v.card.surface).toBe('challenge');
    expect(v.kind === 'finished' && v.card.id).toBe('flag-challenge-finished');
  });
  it('null board -> none', () => expect(challengeView(null, now)).toEqual({ kind: 'none' }));
});

describe('challengeView metrics', () => {
  it('sleep and water labels', () => {
    const v = challengeView({ ...board(), metric: 'sleep' }, now);
    expect(v.kind === 'ranked' && v.text).toBe('Your company: #2 of 2 in the sleep week');
    const w = challengeView({ ...board(), metric: 'water' }, now);
    expect(w.kind === 'ranked' && w.text).toBe('Your company: #2 of 2 in the hydration challenge');
  });
  it('warming-up line adapts, steps/missing metric unchanged', () => {
    const wu = { rank: null, status: 'warming-up' as const };
    expect(challengeView({ ...board(wu), metric: 'sleep' }, now)).toEqual({ kind: 'warming-up', text: "Your company's team is warming up in the sleep week — fewer than 5 people so far." });
    expect(challengeView({ ...board(wu), metric: 'water' }, now)).toMatchObject({ text: expect.stringContaining('hydration challenge') });
    expect(challengeView({ ...board(wu), metric: 'steps' }, now)).toMatchObject({ text: "Your company's team is warming up — fewer than 5 people so far." });
  });
  it('unknown metric is treated as steps', () => {
    const v = challengeView({ ...board(), metric: 'bogus' as never }, now);
    expect(v.kind === 'ranked' && v.text).toBe('Your company: #2 of 2 in the step challenge');
  });
  it('finished sleep challenge with a short sleeper yields the sleep card; long sleeper does not', () => {
    const done = { ...board({}, '2026-12-05'), metric: 'sleep' as const };
    const short = challengeView(done, now, { sleepAvgH: 5.5 });
    expect(short.kind === 'finished' && short.card.id).toBe('vitals-sleep');
    const ok = challengeView(done, now, { sleepAvgH: 8 });
    expect(ok.kind === 'finished' && ok.card.id).toBe('flag-challenge-finished');
    const steps = challengeView({ ...board({}, '2026-12-05'), metric: 'steps' }, now, { sleepAvgH: 5.5 });
    expect(steps.kind === 'finished' && steps.card.id).toBe('flag-challenge-finished');
  });
});

describe('fetchChallengeBoard', () => {
  it('returns null with no orgCode or no base, without fetching', async () => {
    const f = vi.fn();
    expect(await fetchChallengeBoard({ orgCode: null, apiBase: 'https://x', getToken: () => 't', fetchImpl: f })).toBeNull();
    expect(await fetchChallengeBoard({ orgCode: 'A', apiBase: '', getToken: () => 't', fetchImpl: f })).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it('GETs /api/work/challenge-board with a Bearer ID token (same as customer-portal-session)', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => board() });
    const r = await fetchChallengeBoard({ orgCode: 'A', apiBase: 'https://x/', getToken: () => 'tok', fetchImpl: f as any });
    expect(f).toHaveBeenCalledWith('https://x/api/work/challenge-board', { headers: { Authorization: 'Bearer tok' } });
    expect(r?.mine.rank).toBe(2);
  });
  it('returns null on failure', async () => {
    const f = vi.fn().mockRejectedValue(new Error('x'));
    expect(await fetchChallengeBoard({ orgCode: 'A', apiBase: 'https://x', getToken: () => 't', fetchImpl: f as any })).toBeNull();
    const g = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    expect(await fetchChallengeBoard({ orgCode: 'A', apiBase: 'https://x', getToken: () => 't', fetchImpl: g as any })).toBeNull();
  });
});
