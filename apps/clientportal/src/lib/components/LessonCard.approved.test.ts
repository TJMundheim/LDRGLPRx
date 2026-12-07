import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';

vi.mock('../api/operations.js', () => ({ recordAdherence: vi.fn() }));
vi.mock('../toast/toast.svelte.js', () => ({ pushToast: vi.fn() }));

import LessonCard from './LessonCard.svelte';
import { LESSONS } from '../content/lessons.js';

// Real (unmocked) lessons are approved as of 2026-12-07.
describe('LessonCard with approved lessons', () => {
  it('renders the real week-1 lesson', () => {
    const { container } = render(LessonCard, { props: { week: 1 } });
    const card = container.querySelector('[data-testid="lesson-card"]');
    expect(card).toBeTruthy();
    expect(card!.textContent).toContain(LESSONS.find((l) => l.week === 1)!.title);
  });
});
