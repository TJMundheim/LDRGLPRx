import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';

vi.mock('../api/operations.js', () => ({ listMyAssessments: vi.fn() }));
import * as ops from '../api/operations.js';
import ThenVsNowCard from './ThenVsNowCard.svelte';
import RetakeReminderCard from './RetakeReminderCard.svelte';

const row = (takenAt: string, score: number, factors: Record<string, number>) =>
  ({ userId: 'u', takenAt, score, band: 'Time for a plan', top3: '[]', factorScores: JSON.stringify(factors), source: 'assessment' });
const A = row('2026-09-01T10:00:00.000Z', 50, { gut: 4, sleep: 2 });
const B = row('2026-12-01T10:00:00.000Z', 38, { gut: 2, sleep: 2 });
const mock = (rows: unknown[]) => (ops.listMyAssessments as any).mockResolvedValue({ listMyAssessments: rows });
beforeEach(() => { (ops.listMyAssessments as any).mockReset(); localStorage.clear(); });

describe('ThenVsNowCard', () => {
  it('two rows: Then, Now and the change in plain words', async () => {
    mock([A, B]);
    render(ThenVsNowCard);
    await waitFor(() => expect(screen.getByTestId('then-vs-now')).toBeTruthy());
    expect(screen.getByText('Then')).toBeTruthy();
    expect(screen.getByText('Now')).toBeTruthy();
    expect(screen.getByTestId('then-vs-now').textContent).toMatch(/Gut/);
  });
  it('shows Lower is better, and a dash for a null score instead of 0', async () => {
    mock([{ ...A, score: null }, B]);
    render(ThenVsNowCard);
    await waitFor(() => expect(screen.getByTestId('then-vs-now')).toBeTruthy());
    expect(screen.getByText('Lower is better')).toBeTruthy();
    expect(screen.getByTestId('then-vs-now').textContent).toContain('—');
    expect(screen.getByTestId('then-vs-now').textContent).not.toMatch(/Then\s*[A-Za-z]{3} \d+, \d+\s*0\b/);
  });
  it('one row: baseline and "retake in 90 days"', async () => {
    mock([A]);
    render(ThenVsNowCard);
    await waitFor(() => expect(screen.getByTestId('then-vs-now-baseline')).toBeTruthy());
    expect(screen.getByTestId('then-vs-now-baseline').textContent).toMatch(/retake in 90 days/i);
  });
  it('no rows or an API error: nothing', async () => {
    mock([]);
    const a = render(ThenVsNowCard);
    await new Promise(r => setTimeout(r, 20));
    expect(a.container.querySelector('[data-testid^="then-vs-now"]')).toBeNull();
    a.unmount();
    (ops.listMyAssessments as any).mockRejectedValue(new Error('x'));
    const b = render(ThenVsNowCard);
    await new Promise(r => setTimeout(r, 20));
    expect(b.container.querySelector('[data-testid^="then-vs-now"]')).toBeNull();
  });
});

describe('RetakeReminderCard', () => {
  const now = new Date('2027-03-15T00:00:00Z');
  it('shows when due, links to the retake, shows no score, any track', async () => {
    mock([A, B]);
    for (const track of ['work', 'standard']) {
      const r = render(RetakeReminderCard, { props: { track, now } });
      await waitFor(() => expect(screen.getByTestId('retake-reminder')).toBeTruthy());
      const el = screen.getByTestId('retake-reminder');
      expect(el.querySelector('a')!.getAttribute('href')).toMatch(/^https:\/\/my4mlife\.com\/assessment/);
      expect(el.textContent).not.toMatch(/\b38\b|\b50\b/);
      r.unmount();
    }
  });
  it('hidden when not due', async () => {
    mock([A, B]);
    const r = render(RetakeReminderCard, { props: { track: 'work', now: new Date('2026-12-20T00:00:00Z') } });
    await new Promise(x => setTimeout(x, 20));
    expect(r.container.querySelector('[data-testid="retake-reminder"]')).toBeNull();
  });
  it('dismiss hides it', async () => {
    mock([A, B]);
    render(RetakeReminderCard, { props: { track: 'work', now } });
    await waitFor(() => screen.getByTestId('retake-reminder'));
    await fireEvent.click(screen.getByRole('button', { name: /not now|dismiss/i }));
    expect(screen.queryByTestId('retake-reminder')).toBeNull();
  });
  it('hidden on API error', async () => {
    (ops.listMyAssessments as any).mockRejectedValue(new Error('x'));
    const r = render(RetakeReminderCard, { props: { track: 'work', now } });
    await new Promise(x => setTimeout(x, 20));
    expect(r.container.querySelector('[data-testid="retake-reminder"]')).toBeNull();
  });
});
