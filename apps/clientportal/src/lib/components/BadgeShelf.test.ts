import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/svelte';
import BadgeShelf from './BadgeShelf.svelte';

const day = (n: number) => new Date(Date.UTC(2026, 0, 5 + n)).toISOString().slice(0, 10);
const entries = Array.from({ length: 7 }, (_, i) => ['a', 'b', 'c'].map((a) => ({ dateActionId: `${day(i)}#count-${a}`, completedAt: `${day(i)}T12:00:00Z`, value: 5 }))).flat();
const props = { entries, createdAt: day(0), now: day(6) };

afterEach(() => vi.restoreAllMocks());

describe('BadgeShelf', () => {
  it('shows earned badges and names the next one', () => {
    const { container } = render(BadgeShelf, props);
    expect(container.querySelectorAll('[data-earned="true"]').length).toBe(1);
    expect(container.querySelectorAll('[data-earned="false"]').length).toBe(8);
    expect(container.querySelector('[data-testid="next-badge"]')?.textContent).toMatch(/\S/);
  });
  it('is private: no network, no analytics, no share', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    (window as any).posthog = { capture: vi.fn() };
    const { container } = render(BadgeShelf, props);
    expect(f).not.toHaveBeenCalled();
    expect((window as any).posthog.capture).not.toHaveBeenCalled();
    expect(container.querySelectorAll('button, a, [role="button"]').length).toBe(0);
    expect(container.textContent).not.toMatch(/share|copy|company|team|rank/i);
    vi.unstubAllGlobals();
  });
  it('renders with no entries', () => {
    const { container } = render(BadgeShelf, { entries: [], createdAt: day(0), now: day(0) });
    expect(container.querySelectorAll('[data-earned="true"]').length).toBe(0);
  });
  it('renders with no props at all (as mounted today)', () => {
    expect(() => render(BadgeShelf)).not.toThrow();
  });
});
