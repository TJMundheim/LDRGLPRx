import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import {
  RESULTS_READY_EVENT, buildResultsInput, eventProps, track, ALLOWED_PROP_KEYS,
} from '../src/lib/nextStepCard';
import { pickNextStep, NEXT_STEP_RULES } from '@my4mlife/next-step';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const assess = read('../src/pages/assessment.astro');
const card = read('../src/components/NextStepCard.astro');

describe('next-step card on assessment results', () => {
  it('mounts exactly one card, after the score block and top-3 list, before ConnectedMind', () => {
    expect(assess.match(/<NextStepCard\b/g)).toHaveLength(1);
    expect(assess).toMatch(/import NextStepCard from '..\/components\/NextStepCard.astro'/);
    const at = assess.indexOf('<NextStepCard');
    expect(at).toBeGreaterThan(assess.indexOf('id="results-score-num"'));
    expect(at).toBeGreaterThan(assess.indexOf('id="results-top3-list"'));
    expect(at).toBeLessThan(assess.indexOf('id="results-cm-block"'));
  });

  it('inline script announces results with slugs only', () => {
    expect(assess).toContain(RESULTS_READY_EVENT);
    const line = assess.split('\n').find((l) => l.includes("new CustomEvent('my4m:results-ready'"))!;
    expect(line).toContain('t.slug');
    expect(line).toContain('sex: userSex');
    expect(line).not.toMatch(/email|userName|score|answers/i);
  });

  it('leaves the ConnectedMind block untouched', () => {
    expect(assess).toContain('id="results-cm-block" hidden');
    expect(assess).toContain('Open the ConnectedMind screening &rarr;');
    expect(assess).toContain('id="results-cm-quiet"');
  });

  it('component has title, body, one link button and hides the button for keep-it-up', () => {
    expect(card).toContain('data-next-step-card');
    expect(card).toContain('data-ns-title');
    expect(card).toContain('data-ns-body');
    expect(card.match(/<a\b/g)).toHaveLength(1);
    expect(card).toMatch(/aria-live|role="complementary"|<aside/);
    expect(card).toContain("from '../lib/nextStepCard'");
  });

  it('only the two PostHog events with surface/cardId/org', () => {
    const lib = read('../src/lib/nextStepCard.ts');
    expect(lib).toContain("'next_step_shown'");
    expect(lib).toContain("'next_step_click'");
    expect([...ALLOWED_PROP_KEYS].sort()).toEqual(['cardId', 'org', 'surface']);
    expect(lib).not.toMatch(/email|userName|score|answers/i);
  });
});

describe('nextStepCard helpers', () => {
  it('builds results input with slugs in order and valid sex only', () => {
    expect(buildResultsInput(['gut', 'sleep', 'x'], 'female')).toEqual({ surface: 'results', top3: ['gut', 'sleep', 'x'], sex: 'female' });
    expect(buildResultsInput(['sleep'], 'other')).toEqual({ surface: 'results', top3: ['sleep'] });
    expect(buildResultsInput(undefined, undefined).top3).toEqual([]);
  });

  it('eventProps has exactly surface, cardId, org, and hides a card picked from answers', () => {
    const c = pickNextStep({ surface: 'results', top3: ['sleep'] });
    expect(eventProps(c, 'acme')).toEqual({ surface: 'results', cardId: 'personal', org: 'acme' });
    expect(eventProps(c, null)).toEqual({ surface: 'results', cardId: 'personal', org: null });
  });

  it('only the company card keeps its id; every other rule, present or future, is sent as "personal"', () => {
    for (const r of NEXT_STEP_RULES) {
      const sent = eventProps({ ...r.card, surface: 'results' }, null).cardId;
      expect(sent, r.id).toBe(r.id === 'hr-lunch-and-learn' ? 'hr-lunch-and-learn' : 'personal');
    }
    expect(eventProps(pickNextStep({ surface: 'results', top3: [] }), null).cardId).toBe('personal'); // keep-it-up
  });

  it('track is a no-op without posthog and calls capture with it', () => {
    const c = pickNextStep({ surface: 'results', top3: [] });
    expect(() => track(undefined, 'next_step_shown', c, null)).not.toThrow();
    const capture = vi.fn();
    track({ capture }, 'next_step_click', c, 'acme');
    expect(capture).toHaveBeenCalledWith('next_step_click', { surface: 'results', cardId: 'personal', org: 'acme' });
  });
});

describe('slug vocabulary: assessment top-3 slugs match what pickNextStep understands', () => {
  it('every ranked solutionSlug (data file + inline QUESTIONS) gets a real card, never keep-it-up', async () => {
    const { AUDIT_QUESTIONS } = await import('../src/data/audit-questions');
    const inline = [...assess.matchAll(/solutionSlug: '([a-z-]+)'/g)].map((m) => m[1]);
    const slugs = new Set([...AUDIT_QUESTIONS.map((q: { solutionSlug: string }) => q.solutionSlug), ...inline]);
    expect(slugs.size).toBeGreaterThan(5);
    for (const s of slugs) {
      const c = pickNextStep(buildResultsInput([s], 'female'));
      expect(c.kind, s).not.toBe('keep-it-up');
      expect(c.href, s).toBeTruthy();
    }
  });
});
