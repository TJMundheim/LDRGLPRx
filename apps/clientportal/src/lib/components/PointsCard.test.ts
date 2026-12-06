import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';

const pts = vi.fn();
const rws = vi.fn();
vi.mock('../api/operations.js', () => ({
  listMyWorkPoints: (...a: unknown[]) => pts(...a),
  listMyWorkRewards: (...a: unknown[]) => rws(...a),
}));
import PointsCard from './PointsCard.svelte';

const ev = (points: number, eventKey = 'day#2026-12-01') => ({ userId: 'u', eventKey, kind: 'day', points, earnedAt: '2026-12-01T00:00:00Z', orgCode: 'test-co' });
const rw = (o = {}) => ({ rewardId: 'r1', milestoneKey: 'points-50', rewardLabel: 'Gift card', status: 'earned', earnedAt: '2026-12-03T00:00:00Z', fulfilledAt: null, ...o });
beforeEach(() => { vi.clearAllMocks(); pts.mockResolvedValue({ listMyWorkPoints: [ev(50, 'assessment#first'), ev(5), ev(25, 'week#2026-W49')] }); rws.mockResolvedValue({ listMyWorkRewards: [] }); });

describe('PointsCard', () => {
  it('sums points, explains participation, reassures privacy', async () => {
    const { container } = render(PointsCard, { orgCode: 'test-co' });
    await waitFor(() => expect(screen.getByTestId('points-total').textContent).toContain('80'));
    expect(container.textContent).toContain('Your company never sees who earned what.');
    expect(container.textContent).toMatch(/showing up|taking part/i);
  });
  it('shows next milestone and its reward label when a plan is known', async () => {
    render(PointsCard, { orgCode: 'test-co', plan: [{ key: 'points-500', kind: 'points', threshold: 500, rewardLabel: 'Gift card' }] } as never);
    await waitFor(() => expect(screen.getByTestId('next-milestone').textContent).toMatch(/420.*Gift card/s));
  });
  it('shows earned and delivered rewards in the member\'s words', async () => {
    rws.mockResolvedValue({ listMyWorkRewards: [rw(), rw({ rewardId: 'r2', rewardLabel: 'Lunch', status: 'fulfilled', fulfilledAt: '2026-12-04T00:00:00Z' })] });
    render(PointsCard, { orgCode: 'test-co' });
    await waitFor(() => expect(screen.getByText(/Gift card/)).toBeTruthy());
    expect(screen.getByText(/on its way/i)).toBeTruthy();
    expect(screen.getByText(/delivered/i)).toBeTruthy();
  });
  it('renders nothing with no ledger rows', async () => {
    pts.mockResolvedValue({ listMyWorkPoints: [] });
    const { container } = render(PointsCard, { orgCode: 'test-co' });
    await waitFor(() => expect(pts).toHaveBeenCalled());
    expect(container.textContent?.trim()).toBe('');
  });
  it('renders nothing and fetches nothing for a family member (no orgCode)', () => {
    const { container } = render(PointsCard, { orgCode: null });
    expect(container.textContent?.trim()).toBe(''); expect(pts).not.toHaveBeenCalled();
  });
  it('renders nothing when the fetch fails', async () => {
    pts.mockRejectedValue(new Error('x'));
    const { container } = render(PointsCard, { orgCode: 'test-co' });
    await waitFor(() => expect(pts).toHaveBeenCalled());
    expect(container.textContent?.trim()).toBe('');
  });
  it('never uses score/risk/result/rank wording or "coming soon"', async () => {
    rws.mockResolvedValue({ listMyWorkRewards: [rw()] });
    const { container } = render(PointsCard, { orgCode: 'test-co', plan: [{ key: 'p', kind: 'points', threshold: 500, rewardLabel: 'X' }] } as never);
    await waitFor(() => expect(screen.getByTestId('points-total')).toBeTruthy());
    expect(container.textContent).not.toMatch(/score|risk|result|rank|coming soon/i);
  });
});
