import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';

vi.mock('../api/operations', () => ({ upsertMyProfile: vi.fn() }));
vi.mock('../auth/cognito.js', () => ({ signOut: vi.fn() }));
vi.mock('../auth/store.svelte.js', () => ({ clearUser: vi.fn() }));

import SettingsView from './SettingsView.svelte';

const base = { email: 'a@b.co', eatingWindowStart: null, eatingWindowEnd: null, bonusTargetsEnabled: false, onUpdated: () => {} };

describe('SettingsView eating window by track', () => {
  it('hidden for the work track', () => {
    const { container } = render(SettingsView, { props: { ...base, track: 'work' } });
    expect(container.textContent).not.toContain('Eating window');
    expect(container.textContent).not.toContain('Bonus targets');
  });
  it.each([[undefined], ['standard']])('shown for standard (%s)', (t) => {
    const { container } = render(SettingsView, { props: { ...base, ...(t ? { track: t as 'standard' } : {}) } });
    expect(container.textContent).toContain('Eating window');
  });
});
