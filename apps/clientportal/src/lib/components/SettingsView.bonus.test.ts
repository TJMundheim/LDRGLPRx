import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
vi.mock('../api/operations', () => ({ upsertMyProfile: vi.fn() }));
vi.mock('../auth/cognito.js', () => ({ signOut: vi.fn() }));
vi.mock('../auth/store.svelte.js', () => ({ clearUser: vi.fn() }));
import SettingsView from './SettingsView.svelte';

describe('SettingsView', () => {
  it('has no dead bonus-targets toggle', () => {
    const { container } = render(SettingsView, { props: { email: 'a@b.co', eatingWindowStart: null, eatingWindowEnd: null, bonusTargetsEnabled: false, onUpdated: () => {} } });
    expect(container.textContent).not.toContain('Bonus targets');
    expect(container.textContent).not.toContain('cold shower');
  });
});
