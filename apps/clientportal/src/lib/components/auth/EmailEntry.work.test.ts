import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';
vi.mock('../../auth/cognito.js', () => ({ requestEmailCode: vi.fn(), RateLimitError: class extends Error {} }));
import EmailEntry from './EmailEntry.svelte';

describe('EmailEntry from=work', () => {
  beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, '', '/'); });
  it('consumer screen unchanged', () => {
    const { container } = render(EmailEntry, { props: { onsuccess: () => {} } as any });
    expect(container.textContent).toContain('Protégé Sign In');
    expect(container.textContent).toContain('Take the free 4M Assessment');
    expect(container.querySelector('#firstname-input')).not.toBeNull();
  });
  it('work screen', () => {
    window.history.replaceState({}, '', '/?from=work');
    const { container } = render(EmailEntry, { props: { onsuccess: () => {} } as any });
    expect(container.textContent).toContain('Sign in');
    expect(container.textContent).toContain('Enter the email you used for your assessment.');
    expect(container.textContent).toContain('Use the invite link you were sent.');
    expect(container.textContent).not.toContain('Protégé');
    expect(container.textContent).not.toContain('Take the free 4M Assessment');
    expect(container.querySelector('#firstname-input')).toBeNull();
  });
  it('remembers via sessionStorage', () => {
    window.history.replaceState({}, '', '/?from=work');
    render(EmailEntry, { props: { onsuccess: () => {} } as any });
    window.history.replaceState({}, '', '/');
    const { container } = render(EmailEntry, { props: { onsuccess: () => {} } as any });
    expect(container.textContent).toContain('Use the invite link you were sent.');
  });
});
