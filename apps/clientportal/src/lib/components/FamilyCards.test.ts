import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));
import HelpParentCard from './HelpParentCard.svelte';
import SpouseInviteCard from './SpouseInviteCard.svelte';

const writeText = vi.fn(async (_t: string) => {});
beforeEach(() => {
  vi.unstubAllGlobals();
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
const okFetch = () => { const f = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ url: 'https://www.my4mlife.com/work/join?fam=abcd123456' }) }); vi.stubGlobal('fetch', f); return f; };

describe('SpouseInviteCard', () => {
  it('shows the counted-separately line and a copy button, no network call until tapped', () => {
    const f = okFetch();
    render(SpouseInviteCard, { props: { familyKind: null, apiBase: 'https://x', hasCompany: true } });
    expect(screen.getByText("Spouses and partners join free. They are counted separately and never in company numbers.")).toBeTruthy();
    expect(screen.getByRole('button', { name: /copy link/i })).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });
  it('fetches the link once, with the bearer token, and copies it; a second tap reuses it', async () => {
    const f = okFetch();
    render(SpouseInviteCard, { props: { apiBase: 'https://x' } });
    const btn = screen.getByRole('button', { name: /copy link/i });
    await fireEvent.click(btn);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://www.my4mlife.com/work/join?fam=abcd123456'));
    await fireEvent.click(btn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toBe('https://x/api/work/family-link?kind=spouse');
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer tok');
  });
  it('a failed fetch shows a retry message and a later tap retries', async () => {
    const f = vi.fn().mockResolvedValueOnce({ ok: false, json: async () => ({}) }).mockResolvedValue({ ok: true, json: async () => ({ url: 'https://www.my4mlife.com/work/join?fam=zzzz1111' }) });
    vi.stubGlobal('fetch', f);
    render(SpouseInviteCard, { props: { apiBase: 'https://x' } });
    await fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    await waitFor(() => expect(screen.getByText(/did not work.*try again/i)).toBeTruthy());
    await fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://www.my4mlife.com/work/join?fam=zzzz1111'));
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('names no employer', () => {
    const { container } = render(SpouseInviteCard, { props: { apiBase: 'https://x' } });
    expect(container.textContent).not.toMatch(/Acme|employer/i);
  });
});

describe('no-company wording', () => {
  it('SpouseInviteCard without a company says "on their own account" and never mentions a company', () => {
    for (const props of [{ apiBase: 'https://x' }, { apiBase: 'https://x', hasCompany: false }]) {
      const { container, unmount } = render(SpouseInviteCard, { props });
      expect(screen.getByText('Spouses and partners join free, on their own account.')).toBeTruthy();
      expect(container.textContent).not.toMatch(/compan/i);
      unmount();
    }
  });
  it('HelpParentCard without a company says "on their own account" and never mentions a company', () => {
    for (const props of [{}, { hasCompany: false }]) {
      const { container, unmount } = render(HelpParentCard, { props });
      expect(screen.getByText('Your parent joins the regular free program, on their own account.')).toBeTruthy();
      expect(container.textContent).not.toMatch(/compan/i);
      unmount();
    }
  });
  it('HelpParentCard with a company keeps the separate-from-company line', () => {
    render(HelpParentCard, { props: { hasCompany: true } });
    expect(screen.getByText("Your parent joins the regular free program. It is separate from your company's.")).toBeTruthy();
  });
});

describe('HelpParentCard', () => {
  it('shows the script, what to watch for, and a copy button for the regular free program link', async () => {
    const f = okFetch();
    const { container } = render(HelpParentCard, { props: { familyKind: 'spouse' } });
    expect(screen.getByText(/How to bring it up/i)).toBeTruthy();
    expect(screen.getByText(/What to watch for/i)).toBeTruthy();
    expect(container.querySelectorAll('[data-testid="parent-script"] li').length).toBeGreaterThanOrEqual(4);
    expect(container.querySelector('[data-testid="parent-script"]')!.textContent).not.toMatch(/diagnos|dementia|alzheimer/i);
    await fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://www.my4mlife.com/assessment?src=work-parent'));
    expect(f).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/Acme|employer/i);
  });
  it('shows a retry message when the copy fails', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'));
    render(HelpParentCard, { props: {} });
    await fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    await waitFor(() => expect(screen.getByText(/did not work.*try again/i)).toBeTruthy());
  });
});
