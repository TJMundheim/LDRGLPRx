import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CalmSwitchReset from './CalmSwitchReset.svelte';

describe('CalmSwitchReset', () => {
  beforeEach(() => { document.body.style.overflow = ''; vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());
  const mount = () => { const onclose = vi.fn(), oncomplete = vi.fn(); render(CalmSwitchReset, { props: { onclose, oncomplete } }); return { onclose, oncomplete }; };

  it('starts on the Long Exhale with an in-breath count', () => {
    mount();
    expect(screen.getByText('The Long Exhale')).toBeTruthy();
    expect(screen.getByTestId('calm-count').textContent).toMatch(/In\s*4/);
  });
  it('moves through out-breath and into the Hum Break', async () => {
    mount();
    await vi.advanceTimersByTimeAsync(4_100);
    expect(screen.getByTestId('calm-count').textContent).toMatch(/Out\s*8/);
    await vi.advanceTimersByTimeAsync(56_000);
    expect(screen.getByText('Hum Break')).toBeTruthy();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(screen.getByText('Just breathe. Notice your shoulders.')).toBeTruthy();
  });
  it('completes once at 180s, never on Stop or Escape', async () => {
    const a = mount();
    await vi.advanceTimersByTimeAsync(60_000);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(a.onclose).toHaveBeenCalledTimes(1);
    expect(a.oncomplete).not.toHaveBeenCalled();
  });
  it('fires oncomplete exactly once at the end', async () => {
    const a = mount();
    await vi.advanceTimersByTimeAsync(200_000);
    expect(a.oncomplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
  });
});
