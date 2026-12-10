import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CalmSwitchCard from './CalmSwitchCard.svelte';

describe('CalmSwitchCard', () => {
  beforeEach(() => { localStorage.clear(); document.body.style.overflow = ''; vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it('shows title, line, button and a zero tally', () => {
    render(CalmSwitchCard);
    expect(screen.getByText('Your Calm Switch')).toBeTruthy();
    expect(screen.getByText('The line between your gut and your brain. One minute to flip it.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start a 3-minute reset' })).toBeTruthy();
    expect(screen.getByText('Resets this week: 0')).toBeTruthy();
  });
  it('opens the reset, Escape closes it, scroll lock restored, no tally', async () => {
    render(CalmSwitchCard);
    await fireEvent.click(screen.getByRole('button', { name: 'Start a 3-minute reset' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(screen.getByText('Resets this week: 0')).toBeTruthy();
    expect(localStorage.getItem('m4m_calm_resets')).toBeNull();
  });
  it('Stop does not count; finishing all 180s counts once', async () => {
    render(CalmSwitchCard);
    await fireEvent.click(screen.getByRole('button', { name: 'Start a 3-minute reset' }));
    await vi.advanceTimersByTimeAsync(30_000);
    await fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(screen.getByText('Resets this week: 0')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Start a 3-minute reset' }));
    await vi.advanceTimersByTimeAsync(181_000);
    expect(screen.getByText('Resets this week: 1')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Resets this week: 1')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('m4m_calm_resets')!)).toHaveLength(1);
  });
  it('lists all 9 ways with the cold-water safety line', async () => {
    render(CalmSwitchCard);
    await fireEvent.click(screen.getByRole('button', { name: 'See all 9 ways' }));
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(9);
    expect(screen.getByText(/if you have a heart condition, ask your doctor/)).toBeTruthy();
  });
});
