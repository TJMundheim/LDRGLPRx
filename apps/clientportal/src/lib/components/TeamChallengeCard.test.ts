import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';

vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));
import TeamChallengeCard from './TeamChallengeCard.svelte';

const mine = (status: 'ranked' | 'warming-up') => ({ name: 'Alpha', status, rank: status === 'ranked' ? 2 : null, avg: status === 'ranked' ? 8000 : null, joinCode: 'AAAA11' });
const board = (m: unknown) => ({ unit: 'steps/day', mine: m, teams: [1, 2, 3].map(i => ({ name: `t${i}`, status: 'ranked', rank: i, avg: 1, mine: false })) });
const texasTeams = [{ name: 'Alpha', status: 'ranked', rank: 1, avg: 512, mine: true }, { name: 'Beta', status: 'ranked', rank: 2, avg: 300, mine: false }, { name: 'Warm', status: 'warming-up', rank: null, avg: null, mine: false }];
const ok = (b: unknown) => ({ ok: true, json: async () => b });

describe('TeamChallengeCard', () => {
  beforeEach(() => vi.unstubAllGlobals());
  it('no team: invites to start or join', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(board(null))));
    render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Start a team or join one with a code')).toBeTruthy());
  });
  it('under 5: warming up, no figure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(board(mine('warming-up')))));
    const r = render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your team is warming up')).toBeTruthy());
    expect(r.container.textContent).not.toMatch(/\d{3}/);
  });
  it('5 or more: average and rank among teams', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(board(mine('ranked')))));
    render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your team: #2 of 3, 8,000 steps/day average')).toBeTruthy());
  });
  it('leave posts and reloads', async () => {
    const f = vi.fn().mockResolvedValueOnce(ok(board(mine('warming-up')))).mockResolvedValueOnce(ok({ ok: true })).mockResolvedValue(ok(board(null)));
    vi.stubGlobal('fetch', f);
    render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await fireEvent.click(await screen.findByText('Leave team'));
    await waitFor(() => expect(screen.getByText('Start a team or join one with a code')).toBeTruthy());
    expect(JSON.parse(f.mock.calls[1][1].body)).toEqual({ action: 'leave' });
    expect(f.mock.calls[1][1].headers.Authorization).toBe('Bearer tok');
  });
  it('renders nothing without orgCode or on failure', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    const a = render(TeamChallengeCard, { props: { orgCode: null, apiBase: 'https://x' } });
    expect(f).not.toHaveBeenCalled();
    expect(a.container.querySelector('.tc')).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    const b = render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await new Promise(r => setTimeout(r, 20));
    expect(b.container.querySelector('.tc')).toBeNull();
  });
});

describe('TeamChallengeCard texas', () => {
  const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 }, { town: 'Galveston', mile: 1161 }];
  const tx = (over: object = {}) => ({ ...board({ name: 'Alpha', status: 'ranked', rank: 1, avg: 512, joinCode: 'AAAA11' }), metric: 'texas', unit: 'map miles', route, teams: texasTeams, ...over });
  it('shows the sentence, the route bar and the footnote', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(tx())));
    const r = render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your team: #1 of 2 in the Texas map race. Past Abilene, 512 map miles. Next stop: Fort Worth.')).toBeTruthy());
    expect(r.container.querySelector('svg[role="img"][aria-label*="Your team: 512 of 1,161 map miles"]')).toBeTruthy();
    expect(r.container.querySelectorAll('[data-testid="race-marker"]')).toHaveLength(2);
    expect(screen.getByText('See the whole map')).toBeTruthy();
    expect(screen.getByText("Every 1,000 steps moves you 5 map miles. Teams move by their average, so size doesn't matter.")).toBeTruthy();
  });
  it('steps metric never shows the map', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ ...board(mine('ranked')), route })));
    const r = render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText(/Your team: #2 of 3/)).toBeTruthy());
    expect(r.container.querySelector('[data-testid="texas-race"]')).toBeNull();
  });
  it('no route: no bar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(tx({ route: undefined }))));
    const r = render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your team: #1 of 2 in the Texas map race')).toBeTruthy());
    expect(r.container.querySelector('[data-testid="texas-race"]')).toBeNull();
  });
});

describe('TeamChallengeCard postcard key', () => {
  it('keys by window start', async () => {
    localStorage.clear();
    const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Galveston', mile: 1161 }];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ metric: 'texas', unit: 'map miles', route, window: { start: '2026-12-01', end: '2026-12-31' },
      teams: [{ name: 'Alpha', status: 'ranked', rank: 1, avg: 512, mine: true }], mine: { name: 'Alpha', status: 'ranked', rank: 1, avg: 512, joinCode: 'AAAA11' } })));
    render(TeamChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(localStorage.getItem('m4m_race_seen_team_2026-12-01')).toBe('Abilene'));
  });
});
