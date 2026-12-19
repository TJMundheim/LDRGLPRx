// Helpers for the one next-step card (My4MLife at Work). Pure and testable;
// NextStepCard.astro's processed script wires them to the DOM.
import type { NextStepCard, NextStepInput } from '@my4mlife/next-step';

export const RESULTS_READY_EVENT = 'my4m:results-ready';
/** The only property keys any next-step event may carry. */
export const ALLOWED_PROP_KEYS = ['surface', 'cardId', 'org'] as const;

export function buildResultsInput(top3: unknown, sex: unknown): NextStepInput {
  const slugs = Array.isArray(top3) ? top3.filter((s): s is string => typeof s === 'string') : [];
  const input: NextStepInput = { surface: 'results', top3: slugs };
  if (sex === 'male' || sex === 'female') input.sex = sex;
  return input;
}

/** Cards that are the same for everyone. Every other card is picked from a person's results, so its id would reveal them. */
const PUBLIC_CARD_IDS: readonly string[] = ['hr-lunch-and-learn'];

export function eventProps(card: NextStepCard, org: string | null) {
  return { surface: card.surface, cardId: PUBLIC_CARD_IDS.includes(card.id) ? card.id : 'personal', org };
}

export function track(
  ph: { capture?: (name: string, props?: Record<string, unknown>) => void } | undefined,
  name: 'next_step_shown' | 'next_step_click',
  card: NextStepCard,
  org: string | null,
): void {
  try { ph?.capture?.(name, eventProps(card, org)); } catch { /* analytics must never break the page */ }
}
