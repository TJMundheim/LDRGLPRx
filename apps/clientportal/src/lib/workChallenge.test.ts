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

describe('challengeView texas', () => {
  const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 }, { town: 'Galveston', mile: 1161 }];
  const b = (over: object = {}, mine: object = {}) => ({
    metric: 'texas', unit: 'map miles', route, peoId: 'p', window: { start: '2026-12-01', end: '2099-01-01' },
    mine: { orgCode: 'A', company: 'Acme', rank: 2, status: 'ranked', miles: 512, ...mine },
    companies: [1, 2, 3].map(i => ({ company: `c${i}`, rank: i, avgSteps: 1, status: 'ranked' })), updatedAt: 'x', ...over,
  }) as any;
  it('ranked line with position', () => {
    const v = challengeView(b(), new Date('2026-12-10')) as any;
    expect(v.text).toBe('Your company: #2 of 3 in the Texas map race. Past Abilene, 512 map miles. Next stop: Fort Worth.');
    expect(v.miles).toBe(512);
    expect(v.route).toEqual(route);
  });
  it('done', () => {
    expect((challengeView(b({}, { miles: 1200 }), new Date('2026-12-10')) as any).text).toBe('Your company: #2 of 3 in the Texas map race. Made it to Galveston!');
  });
  it('warming up', () => {
    expect(challengeView(b({}, { rank: null, status: 'warming-up', miles: null }), new Date('2026-12-10'))).toEqual({
      kind: 'warming-up', text: "Your company's team is warming up in the Texas map race — fewer than 5 people so far." });
  });
  it('no route: plain text, no map', () => {
    const v = challengeView(b({ route: undefined }), new Date('2026-12-10')) as any;
    expect(v.text).toBe('Your company: #2 of 3 in the Texas map race');
    expect(v.route).toBeUndefined();
  });
});

describe('challengeView texas standings', () => {
  const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Galveston', mile: 1161 }];
  const b: any = {
    metric: 'texas', route, peoId: 'p', window: { start: '2026-12-01', end: '2099-01-01' }, updatedAt: 'x',
    mine: { orgCode: 'A', company: 'Acme', rank: 2, status: 'ranked', miles: 512 },
    companies: [{ company: 'Zed', rank: 1, avgSteps: 700, status: 'ranked' }, { company: 'Acme', rank: 2, avgSteps: 512, status: 'ranked' }, { company: 'New', rank: null, avgSteps: null, status: 'warming-up' }],
  };
  it('carries standings (company names only) and the window start', () => {
    const v = challengeView(b, new Date('2026-12-05')) as any;
    expect(v.standings).toEqual([{ name: 'Zed', miles: 700, mine: false }, { name: 'Acme', miles: 512, mine: true }]);
    expect(v.windowStart).toBe('2026-12-01');
  });
  it('adds mine when the list lacks it', () => {
    const v = challengeView({ ...b, companies: [b.companies[0]] }, new Date('2026-12-05')) as any;
    expect(v.standings).toContainEqual({ name: 'Acme', miles: 512, mine: true });
  });
});

/*
 * Recognition (opt-in names + awards). Expected NEW fields on the 'ranked' ChallengeView:
 *   view.leaders: { name: string; display: string }[]   // texas "554 mi", steps "7,420 steps/day"; [] when none
 *   view.awards:  string[]                               // up to 3 lines, null awards omitted, in order:
 *                                                        //   "Top: Mary J · 554 mi", "Most improved: Sam · +18%", "Most consistent: Ana · 16 days"
 * ChallengeBoard gains optional `recognition?: { leaders: {name,value}[]; awards: {top,improved,consistent} } | null`.
 * 'warming-up' / 'none' / 'finished' views carry NO leaders and NO awards properties.
 */
describe('challengeView recognition', () => {
  const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Galveston', mile: 1161 }];
  const withRec = (metric: string, recognition: unknown, mine: object = {}): any => ({
    metric, route, peoId: 'p', window: { start: '2026-12-01', end: '2099-01-01' }, updatedAt: 'x',
    mine: { orgCode: 'A', company: 'Acme', rank: 2, status: 'ranked', miles: 512, ...mine },
    companies: [1, 2, 3].map(i => ({ company: `c${i}`, rank: i, avgSteps: 1, status: 'ranked' })), recognition,
  });
  const full = {
    leaders: [{ name: 'Mary J', value: 554 }, { name: 'Sam', value: 400 }],
    awards: { top: { name: 'Mary J', value: 554 }, improved: { name: 'Sam', pct: 18 }, consistent: { name: 'Ana', days: 16 } },
  };
  const d = new Date('2026-12-10');

  it('texas: leaders carry "N mi" display values', () => {
    const v = challengeView(withRec('texas', full), d) as any;
    expect(v.kind).toBe('ranked');
    expect(v.leaders).toEqual([{ name: 'Mary J', display: '554 mi' }, { name: 'Sam', display: '400 mi' }]);
  });
  it('steps: leaders carry comma-formatted "steps/day" display values', () => {
    const rec = { leaders: [{ name: 'Mary J', value: 7420 }], awards: { top: { name: 'Mary J', value: 7420 }, improved: null, consistent: null } };
    const v = challengeView(withRec('steps', rec), d) as any;
    expect(v.leaders).toEqual([{ name: 'Mary J', display: '7,420 steps/day' }]);
    expect(v.awards).toEqual(['Top: Mary J · 7,420 steps/day']);
  });
  it('missing metric is treated as steps for display', () => {
    const rec = { leaders: [{ name: 'Ana', value: 9000 }], awards: { top: null, improved: null, consistent: null } };
    const v = challengeView(withRec(undefined as never, rec), d) as any;
    expect(v.leaders).toEqual([{ name: 'Ana', display: '9,000 steps/day' }]);
  });
  it('sleep and water leaders use their own units', () => {
    const rec = (v: number) => ({ leaders: [{ name: 'Ana', value: v }], awards: { top: { name: 'Ana', value: v }, improved: null, consistent: null } });
    expect((challengeView(withRec('sleep', rec(7.46)), d) as any).leaders).toEqual([{ name: 'Ana', display: '7.5 hours/night' }]);
    expect((challengeView(withRec('water', rec(8.2)), d) as any).awards).toEqual(['Top: Ana · 8 glasses/day']);
  });
  it('all three award lines, in order', () => {
    const v = challengeView(withRec('texas', full), d) as any;
    expect(v.awards).toEqual(['Top: Mary J · 554 mi', 'Most improved: Sam · +18%', 'Most consistent: Ana · 16 days']);
  });
  it('null awards are omitted', () => {
    const rec = { leaders: full.leaders, awards: { top: full.awards.top, improved: null, consistent: { name: 'Ana', days: 1 } } };
    const v = challengeView(withRec('texas', rec), d) as any;
    expect(v.awards).toEqual(['Top: Mary J · 554 mi', 'Most consistent: Ana · 1 day']);
  });
  it('recognition null on a ranked board: empty leaders and awards', () => {
    const v = challengeView(withRec('texas', null), d) as any;
    expect(v.kind).toBe('ranked');
    expect(v.leaders).toEqual([]);
    expect(v.awards).toEqual([]);
  });
  it('older response without the field still parses: empty leaders and awards, text unchanged', () => {
    const b = withRec('texas', undefined);
    delete b.recognition;
    const v = challengeView(b, d) as any;
    expect(v.text).toBe('Your company: #2 of 3 in the Texas map race. Past Abilene, 512 map miles. Next stop: Galveston.');
    expect(v.leaders).toEqual([]);
    expect(v.awards).toEqual([]);
  });
  it('warming-up: no leaders, no awards, even if recognition is present', () => {
    const v = challengeView(withRec('texas', full, { rank: null, status: 'warming-up', miles: null }), d) as any;
    expect(v.kind).toBe('warming-up');
    expect(v.leaders).toBeUndefined();
    expect(v.awards).toBeUndefined();
  });
  it('none: no leaders, no awards', () => {
    const v = challengeView(null, d) as any;
    expect(v.leaders).toBeUndefined();
    expect(v.awards).toBeUndefined();
  });
});
