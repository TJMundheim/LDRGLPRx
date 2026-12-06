import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const queue = vi.fn();
const fulfil = vi.fn();
vi.mock('../../api/operations.js', () => ({
  listWorkRewardQueue: (...a: unknown[]) => queue(...a),
  fulfillWorkReward: (...a: unknown[]) => fulfil(...a),
}));
import WorkRewardsPanel from './WorkRewardsPanel.svelte';

const row = (o = {}) => ({ rewardId: 'test-co#u1#points-50', userId: 'u1', orgCode: 'test-co', milestoneKey: 'points-50', rewardLabel: 'Gift card', status: 'earned', earnedAt: '2026-12-03T10:00:00Z', deliverTo: 'ann@example.com', firstName: 'Ann', fulfilledAt: null, fulfilledBy: null, note: null, ...o });
beforeEach(() => { vi.clearAllMocks(); queue.mockResolvedValue({ listWorkRewardQueue: { items: [row()], nextToken: null } }); });

describe('WorkRewardsPanel', () => {
  it('lists pending rewards: company, first name, label, earned date, deliver-to', async () => {
    const { container } = render(WorkRewardsPanel);
    await waitFor(() => expect(screen.getByText('Ann')).toBeTruthy());
    const t = container.textContent ?? '';
    expect(t).toContain('test-co'); expect(t).toContain('Gift card'); expect(t).toContain('ann@example.com'); expect(t).toMatch(/Dec/);
    expect(queue).toHaveBeenCalledWith(expect.objectContaining({ status: 'earned' }));
  });
  it('Mark delivered sends the note and moves the row to done', async () => {
    fulfil.mockResolvedValue({ fulfillWorkReward: row({ status: 'fulfilled', fulfilledAt: '2026-12-04T00:00:00Z' }) });
    render(WorkRewardsPanel);
    await waitFor(() => screen.getByText('Ann'));
    await fireEvent.input(screen.getByLabelText(/note/i), { target: { value: 'Emailed card' } });
    await fireEvent.click(screen.getByRole('button', { name: /mark delivered/i }));
    await waitFor(() => expect(fulfil).toHaveBeenCalledWith('test-co#u1#points-50', 'Emailed card'));
    await waitFor(() => expect(screen.getByTestId('rewards-done').textContent).toContain('Ann'));
    expect(screen.queryByRole('button', { name: /mark delivered/i })).toBeNull();
  });
  it('shows a plain message when the queue is empty', async () => {
    queue.mockResolvedValue({ listWorkRewardQueue: { items: [], nextToken: null } });
    render(WorkRewardsPanel);
    await waitFor(() => expect(screen.getByText(/no rewards waiting/i)).toBeTruthy());
  });
  it('never shows points, scores or counts', async () => {
    const { container } = render(WorkRewardsPanel);
    await waitFor(() => screen.getByText('Ann'));
    expect(container.textContent).not.toMatch(/points|score|count/i);
  });
  it('shows an error if the queue fails to load', async () => {
    queue.mockRejectedValue(new Error('x'));
    render(WorkRewardsPanel);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
