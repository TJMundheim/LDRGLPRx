import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';

vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));
import CompanyChallengeCard from './CompanyChallengeCard.svelte';

const board = (status: 'ranked' | 'warming-up', end = '2099-01-01') => ({
  peoId: 'p', window: { start: '2026-12-01', end },
  mine: { orgCode: 'A', company: 'Acme', rank: status === 'ranked' ? 4 : null, status },
  companies: [1, 2, 3, 4, 5].map(i => ({ company: `c${i}`, rank: i, avgSteps: 1, status: 'ranked' })),
  updatedAt: 'x',
});
const mockFetch = (b: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => b }));

describe('CompanyChallengeCard', () => {
  beforeEach(() => vi.unstubAllGlobals());
  it('shows rank', async () => {
    mockFetch(board('ranked'));
    render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your company: #4 of 5 in the step challenge')).toBeTruthy());
  });
  it('adapts the label to the sleep and water metrics', async () => {
    mockFetch({ ...board('ranked'), metric: 'sleep' });
    const a = render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your company: #4 of 5 in the sleep week')).toBeTruthy());
    a.unmount();
    mockFetch({ ...board('ranked'), metric: 'water' });
    render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your company: #4 of 5 in the hydration challenge')).toBeTruthy());
  });
  it('shows warming up', async () => {
    mockFetch(board('warming-up'));
    render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText(/warming up/)).toBeTruthy());
  });
  it('renders nothing without orgCode or on failure', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    const a = render(CompanyChallengeCard, { props: { orgCode: null, apiBase: 'https://x' } });
    expect(f).not.toHaveBeenCalled();
    expect(a.container.querySelector('.cc')).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    const b = render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await new Promise(r => setTimeout(r, 20));
    expect(b.container.querySelector('.cc')).toBeNull();
  });
  it('fetches once orgCode arrives after mount, with a Bearer token', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => board('ranked') });
    vi.stubGlobal('fetch', f);
    const r = render(CompanyChallengeCard, { props: { orgCode: null, apiBase: 'https://x' } });
    expect(f).not.toHaveBeenCalled();
    await r.rerender({ orgCode: 'A', apiBase: 'https://x' });
    await waitFor(() => expect(screen.getByText('Your company: #4 of 5 in the step challenge')).toBeTruthy());
    expect(f).toHaveBeenCalledWith('https://x/api/work/challenge-board', { headers: { Authorization: 'Bearer tok' } });
  });
  it('after window end shows the next-step card', async () => {
    mockFetch(board('ranked', '2020-01-01'));
    render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByTestId('company-challenge-finished')).toBeTruthy());
  });
});

describe('CompanyChallengeCard texas', () => {
  const route = [{ town: 'El Paso', mile: 0 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 }, { town: 'Galveston', mile: 1161 }];
  const tx = (over: object = {}) => ({ ...board('ranked'), metric: 'texas', route, mine: { orgCode: 'A', company: 'Acme', rank: 2, status: 'ranked', miles: 512 }, ...over });
  it('shows the sentence, the route bar and the footnote', async () => {
    mockFetch(tx());
    const r = render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText(/Next stop: Fort Worth\./)).toBeTruthy());
    expect(r.container.querySelector('svg[role="img"][aria-label*="Your company: 512 of 1,161 map miles"]')).toBeTruthy();
    expect(r.container.querySelectorAll('[data-testid="race-marker"]').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Every 1,000 steps moves you 5 map miles. Companies move by their average, so size doesn\'t matter.')).toBeTruthy();
  });
  it('no route: plain text, no bar', async () => {
    mockFetch(tx({ route: undefined }));
    const r = render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText('Your company: #2 of 5 in the Texas map race')).toBeTruthy());
    expect(r.container.querySelector('[data-testid="texas-race"]')).toBeNull();
  });
  it('steps metric never shows the bar', async () => {
    mockFetch({ ...board('ranked'), route });
    const r = render(CompanyChallengeCard, { props: { orgCode: 'A', apiBase: 'https://x' } });
    await waitFor(() => expect(screen.getByText(/Your company: #4/)).toBeTruthy());
    expect(r.container.querySelector('[data-testid="texas-race"]')).toBeNull();
  });
});
