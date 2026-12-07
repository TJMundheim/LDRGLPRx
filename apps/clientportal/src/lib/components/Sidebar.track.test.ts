import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
vi.mock('../auth/cognito.js', () => ({ signOut: vi.fn() }));
vi.mock('../auth/store.svelte.js', () => ({ clearUser: vi.fn() }));
import Sidebar from './Sidebar.svelte';

const base = { navHtml: '', name: 'A', stats: { audit: 'x', score: 'y', morn: '', cold: '' } };
describe('Sidebar progress block', () => {
  it('hidden for work track', () => {
    const { container } = render(Sidebar, { props: { ...base, track: 'work' } });
    expect(container.textContent).not.toContain('LOGBOOK PROGRESS');
  });
  it('shown for standard', () => {
    const { container } = render(Sidebar, { props: { ...base, track: 'standard' } });
    expect(container.textContent).toContain('LOGBOOK PROGRESS');
  });
});
