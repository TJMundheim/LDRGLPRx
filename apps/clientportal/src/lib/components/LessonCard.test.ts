import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const recordAdherence = vi.fn();
vi.mock('../api/operations.js', () => ({ recordAdherence: (...a: unknown[]) => recordAdherence(...a) }));
vi.mock('../toast/toast.svelte.js', () => ({ pushToast: vi.fn() }));
const state = { all: false };
vi.mock('../content/lessons.js', async (orig) => {
  const m = await orig<typeof import('../content/lessons.js')>();
  return { ...m, lessonForWeek: (w: number) => (state.all ? m.LESSONS.find((l) => l.week === w) ?? null : null) };
});

import LessonCard from './LessonCard.svelte';

describe('LessonCard', () => {
  beforeEach(() => { recordAdherence.mockReset(); recordAdherence.mockResolvedValue({}); state.all = false; });

  it('renders nothing while lessons are unapproved', () => {
    const { container } = render(LessonCard, { props: { week: 1 } });
    expect(container.querySelector('[data-testid="lesson-card"]')).toBeNull();
  });
  it('renders nothing after week 18', () => {
    state.all = true;
    const { container } = render(LessonCard, { props: { week: 19 } });
    expect(container.querySelector('[data-testid="lesson-card"]')).toBeNull();
  });
  it('shows the lesson and marks it read via recordAdherence', async () => {
    state.all = true;
    render(LessonCard, { props: { week: 3 } });
    expect(screen.getByText('Read more in your book, My4MLife Wellness at Work.')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    await waitFor(() => expect(recordAdherence).toHaveBeenCalledWith(expect.objectContaining({ actionId: 'lesson-03', completed: true })));
    expect(await screen.findByText('Read')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as read' })).toBeNull();
  });
  it('shows Read when entries already hold the lesson', () => {
    state.all = true;
    render(LessonCard, { props: { week: 2, entries: [{ dateActionId: '2026-12-01#lesson-02' }] } });
    expect(screen.getByText('Read')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as read' })).toBeNull();
  });
});
