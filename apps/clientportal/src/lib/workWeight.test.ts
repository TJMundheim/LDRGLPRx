import { describe, it, expect, vi } from 'vitest';
import { fetchWeightSeason, weightView, stalledWeighIn, weighInRows, nudgeDue, markNudgeShown, NUDGE_KEY, type WeightSeason } from './workWeight';

const season = (o: Partial<WeightSeason> = {}): WeightSeason => ({
  season: { label: 'Season 1', start: '2027-01-01', end: '2027-03-31', day: 12 },
  company: { name: 'Acme', lbsTogether: 1312, avgPct: 2.1, participants: 9, rank: 1, of: 3 },
  participants: 9, me: { pct: 2.44, weighIns: 3 }, leaders: [{ name: 'Sam', pct: 4.26 }], awards: null, ...o,
});

describe('fetchWeightSeason', () => {
  it('GETs with bearer token', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => season() });
    const r = await fetchWeightSeason({ apiBase: 'https://x/', getToken: () => 'tok', fetchImpl: f as any });
    expect(f).toHaveBeenCalledWith('https://x/api/work/weight-season', { headers: { Authorization: 'Bearer tok' } });
    expect(r?.participants).toBe(9);
  });
  it('null on no token, !ok, throw', async () => {
    expect(await fetchWeightSeason({ apiBase: 'https://x', getToken: () => null, fetchImpl: vi.fn() as any })).toBeNull();
    expect(await fetchWeightSeason({ apiBase: 'https://x', getToken: () => 't', fetchImpl: vi.fn().mockResolvedValue({ ok: false }) as any })).toBeNull();
    expect(await fetchWeightSeason({ apiBase: 'https://x', getToken: () => 't', fetchImpl: vi.fn().mockRejectedValue(new Error('x')) as any })).toBeNull();
  });
});

describe('weightView', () => {
  it('null for null', () => expect(weightView(null)).toBeNull());
  it('headline, season line, me line', () => {
    const v = weightView(season())!;
    expect(v.headline).toBe('Acme has lost 1,312 lbs together');
    expect(v.seasonLine).toBe('Day 12 of 90 · Season 1');
    expect(v.meLine).toBe('You: 2.4% down');
    expect(v.leaders).toEqual([{ name: 'Sam', display: '4.3%' }]);
    expect(v.warmingUp).toBeNull();
  });
  it('season under way when lbsTogether <= 0', () => {
    expect(weightView(season({ company: { name: 'Acme', lbsTogether: 0, avgPct: 0, participants: 5, rank: null, of: null } }))!.headline).toBe('Season under way');
    expect(weightView(season({ company: { name: 'Acme', lbsTogether: -4, avgPct: 0, participants: 5, rank: null, of: null } }))!.headline).toBe('Season under way');
  });
  it('warming up when company null', () => {
    const v = weightView(season({ company: null, me: { pct: null, weighIns: 1 } }))!;
    expect(v.headline).toBeNull();
    expect(v.warmingUp).toBe('The season board shows once 5 people have weighed in twice.');
    expect(v.meLine).toBe('Weigh in twice, a week apart, to see your %');
  });
  it('award labels', () => {
    const v = weightView(season({ awards: { top: { name: 'Sam', pct: 4.3 }, consistent: { name: 'Jo', weeks: 11 }, heldItOff: { season: 'Season 1', names: ['Al', 'Bo'] } } }))!;
    expect(v.awards[0]).toContain('Top % lost');
    expect(v.awards[1]).toContain('Most consistent');
    expect(v.awards[1]).toContain('11 weeks weighed in');
    expect(v.awards[2]).toContain('Held it off');
    expect(v.awards[2]).toContain('Kept off their Season 1 loss');
  });
});

describe('stalledWeighIn', () => {
  const today = '2027-02-01';
  it('false with 2 weigh-ins', () => expect(stalledWeighIn([{ date: '2027-01-01', value: 200 }, { date: '2027-02-01', value: 205 }], today)).toBe(false));
  it('false when span is 20 days', () => expect(stalledWeighIn([{ date: '2027-01-12', value: 200 }, { date: '2027-01-25', value: 200 }, { date: '2027-02-01', value: 201 }], today)).toBe(false));
  it('equal value is stalled', () => expect(stalledWeighIn([{ date: '2027-01-01', value: 200 }, { date: '2027-01-11', value: 199 }, { date: '2027-02-01', value: 200 }], today)).toBe(true));
  it('lower is not stalled', () => expect(stalledWeighIn([{ date: '2027-01-01', value: 200 }, { date: '2027-01-11', value: 199 }, { date: '2027-02-01', value: 197 }], today)).toBe(false));
  it('compares to 3 weeks before the latest weigh-in, never to itself', () => {
    const rows = [{ date: '2027-01-01', value: 200 }, { date: '2027-01-11', value: 199 }, { date: '2027-01-22', value: 190 }];
    expect(stalledWeighIn(rows, '2027-02-15')).toBe(false);
    expect(stalledWeighIn([...rows.slice(0, 2), { date: '2027-01-22', value: 200 }], '2027-02-15')).toBe(true);
  });
  it('higher is stalled', () => expect(stalledWeighIn([{ date: '2027-01-01', value: 200 }, { date: '2027-01-11', value: 199 }, { date: '2027-02-01', value: 204 }], today)).toBe(true));
});

describe('weighInRows + gate', () => {
  it('extracts only count-weight rows', () => {
    expect(weighInRows([{ dateActionId: '2027-01-01#count-weight', value: 180 }, { dateActionId: '2027-01-01#count-steps', value: 5 }])).toEqual([{ date: '2027-01-01', value: 180 }]);
  });
  it('shows at most once per 7 days', () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const now = Date.parse('2027-02-01T12:00:00Z');
    expect(nudgeDue(store, now)).toBe(true);
    markNudgeShown(store, now);
    expect(m.has(NUDGE_KEY)).toBe(true);
    expect(nudgeDue(store, now + 6 * 86400000)).toBe(false);
    expect(nudgeDue(store, now + 7 * 86400000)).toBe(true);
  });
});
