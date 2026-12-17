import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';

vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));
const rec = vi.hoisted(() => vi.fn());
const prefs = vi.hoisted(() => ({ value: null as unknown }));
vi.mock('../api/operations.js', () => ({ getMyBoardPrefs: async () => prefs.value, recordAdherence: (...a: unknown[]) => rec(...a) }));
vi.mock('../toast/toast.svelte.js', () => ({ pushToast: vi.fn() }));
import WeightSeasonCard from './WeightSeasonCard.svelte';

const data = (o: object = {}) => ({
  season: { label: 'Season 1', start: '2027-01-01', end: '2027-03-31', day: 12 },
  company: { name: 'Acme', lbsTogether: 312, avgPct: 2, participants: 7, rank: 1, of: 2 },
  participants: 7, me: { pct: 2.4, weighIns: 3 }, leaders: [{ name: 'Sam', pct: 4.2 }],
  awards: { top: { name: 'Sam', pct: 4.2 }, consistent: null, heldItOff: null }, ...o,
});
const mockFetch = (b: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => b }));
const props = { today: '2027-01-12', apiBase: 'https://x', entries: [] as any[] };

describe('WeightSeasonCard', () => {
  beforeEach(() => { vi.unstubAllGlobals(); rec.mockReset(); rec.mockResolvedValue({}); prefs.value = null; localStorage.clear(); });

  it('renders nothing on fetch failure', async () => {
    mockFetch({}, false);
    const r = render(WeightSeasonCard, { props });
    await new Promise(r => setTimeout(r, 20));
    expect(r.container.querySelector('[data-testid="weight-season"]')).toBeNull();
  });
  it('shows headline, day, me line, awards, collapsible top 10', async () => {
    mockFetch(data());
    render(WeightSeasonCard, { props });
    await waitFor(() => expect(screen.getByText('Acme has lost 312 lbs together')).toBeTruthy());
    expect(screen.getByText(/Day 12 of 90/)).toBeTruthy();
    expect(screen.getByText('You: 2.4% down')).toBeTruthy();
    expect(screen.getByTestId('weight-awards').textContent).toContain('Top % lost');
    expect(screen.queryByTestId('weight-top10')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: /Top 10/ }));
    expect(screen.getByTestId('weight-top10').textContent).toContain('4.2%');
  });
  it('warming up state', async () => {
    mockFetch(data({ company: null, me: { pct: null, weighIns: 0 }, leaders: [], awards: null }));
    render(WeightSeasonCard, { props });
    await waitFor(() => expect(screen.getByText('The season board shows once 5 people have weighed in twice.')).toBeTruthy());
  });
  it('settings hint only when not opted in', async () => {
    mockFetch(data());
    prefs.value = { data: { getMyProfile: { prefs: { showOnBoard: false } } } };
    render(WeightSeasonCard, { props });
    await waitFor(() => expect(screen.getByText('Want your name on the board? Turn it on in Settings.')).toBeTruthy());
  });
  it('validates, saves count-weight, shows Saved and refetches', async () => {
    mockFetch(data());
    const onEntries = vi.fn();
    render(WeightSeasonCard, { props: { ...props, onEntries } });
    await waitFor(() => screen.getByLabelText('Weigh-in lbs'));
    await fireEvent.input(screen.getByLabelText('Weigh-in lbs'), { target: { value: '5' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toMatch(/70 to 700/);
    expect(rec).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByLabelText('Weigh-in lbs'), { target: { value: '182.4' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('Saved')).toBeTruthy());
    expect(rec.mock.calls[0][0]).toMatchObject({ date: '2027-01-12', actionId: 'count-weight', completed: true, value: 182.4 });
    expect(onEntries.mock.calls[0][0][0]).toMatchObject({ dateActionId: '2027-01-12#count-weight', value: 182.4 });
    await waitFor(() => expect((fetch as any).mock.calls.length).toBeGreaterThanOrEqual(2));
  });
  it('shows last weigh-in date when weighed in this week', async () => {
    mockFetch(data());
    render(WeightSeasonCard, { props: { ...props, entries: [{ dateActionId: '2027-01-10#count-weight', value: 180 }] } });
    await waitFor(() => expect(screen.getByText('Last weigh-in: 2027-01-10')).toBeTruthy());
  });
  it('stalled nudge shows once, with links, then is gated for a week', async () => {
    mockFetch(data());
    const entries = [
      { dateActionId: '2026-12-15#count-weight', value: 200 }, { dateActionId: '2026-12-29#count-weight', value: 199 }, { dateActionId: '2027-01-12#count-weight', value: 200 },
    ];
    const a = render(WeightSeasonCard, { props: { ...props, entries } });
    await waitFor(() => expect(screen.getByText('Stuck? That happens.')).toBeTruthy());
    const l = screen.getByRole('link', { name: 'Ask about our weight program' });
    expect(l).toHaveAttribute('href', 'https://my4mlife.com/go/glp-1');
    expect(l).toHaveAttribute('rel', 'noopener');
    expect(screen.getByRole('link', { name: 'Talk it through free' })).toHaveAttribute('href', 'https://my4mlife.com/consult');
    a.unmount();
    render(WeightSeasonCard, { props: { ...props, entries } });
    await waitFor(() => screen.getByTestId('weight-season'));
    expect(screen.queryByText('Stuck? That happens.')).toBeNull();
  });
});
