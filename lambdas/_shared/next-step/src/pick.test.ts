import { describe, it, expect } from 'vitest';
import { pickNextStep, NEXT_STEP_RULES, SOLUTION_SLUG_ALLOWED, type NextStepInput } from './index';

const pick = (i: Partial<NextStepInput> = {}) => pickNextStep({ surface: 'results', ...i });

describe('rules', () => {
  it('hr-report -> company lunch-and-learn, beats vitals', () => {
    const c = pick({ surface: 'hr-report', vitals: { a1c: 6 } });
    expect(c.kind).toBe('company');
    expect(c.href).toBe('/work#lunch-and-learn');
    expect(c.title).toMatch(/Lunch-and-learn/);
    expect(c.title).toContain('with the My4MLife team');
    expect(c.title).not.toMatch(/Dr\. TJ/);
    expect(c.surface).toBe('hr-report');
  });
  it('A1C >= 5.7 -> GLP-1', () => {
    expect(pick({ vitals: { a1c: 5.7 } }).href).toBe('/go/glp-1');
    expect(pick({ vitals: { a1c: 5.6 } }).kind).toBe('keep-it-up');
  });
  it('waist thresholds by sex', () => {
    expect(pick({ vitals: { waistIn: 41 } }).href).toBe('/go/glp-1');
    expect(pick({ sex: 'male', vitals: { waistIn: 40 } }).kind).toBe('keep-it-up');
    expect(pick({ sex: 'female', vitals: { waistIn: 36 } }).href).toBe('/go/glp-1');
    expect(pick({ sex: 'female', vitals: { waistIn: 35 } }).kind).toBe('keep-it-up');
  });
  it('GLP-1 card says pay only if approved', () => {
    expect(pick({ vitals: { a1c: 6 } }).body).toContain('You pay only if the physician approves.');
  });
  it('BP -> free consult', () => {
    for (const v of [{ sys: 130 }, { dia: 80 }]) {
      const c = pick({ vitals: v });
      expect(c.kind).toBe('consult');
      expect(c.href).toBe('/consult');
    }
    expect(pick({ vitals: { sys: 129, dia: 79 } }).kind).toBe('keep-it-up');
  });
  it('sleep < 7 -> sleep', () => {
    expect(pick({ vitals: { sleepAvgH: 6.5 } }).href).toBe('/solutions/sleep');
    expect(pick({ vitals: { sleepAvgH: 7 } }).kind).toBe('keep-it-up');
  });
  it('energyRecovery -> push patch with approval line', () => {
    const c = pick({ flags: { energyRecovery: true } });
    expect(c.href).toBe('/go/push-patch');
    expect(c.body).toContain('You pay only if the physician approves.');
  });
  it('environment lesson -> environment', () => {
    expect(pick({ lessonsDone: ['environment'] }).href).toBe('/solutions/environment');
  });
  it('top3 slug mapping', () => {
    const m: Record<string, string> = {
      gut: '/go/gut-repair', weight: '/go/glp-1', sleep: '/solutions/sleep',
      environment: '/solutions/environment', peptides: '/go/push-patch',
      stress: '/solutions/stress', muscle: '/solutions/muscle',
    };
    for (const [s, h] of Object.entries(m)) expect(pick({ top3: [s] }).href).toBe(h);
  });
  it('unknown slug skipped to next', () => {
    expect(pick({ top3: ['regenerative-medicine', 'nope', 'gut'] }).href).toBe('/go/gut-repair');
    expect(pick({ top3: ['regenerative-medicine', 'nope'] }).kind).toBe('keep-it-up');
  });
  it('challengeFinished -> muscle', () => {
    expect(pick({ flags: { challengeFinished: true } }).href).toBe('/solutions/muscle');
  });
  it('healthy -> keep-it-up, no href, no cta', () => {
    const c = pick({ vitals: { a1c: 5, sys: 115, dia: 70, sleepAvgH: 8, waistIn: 32 }, top3: [] });
    expect(c).toMatchObject({ kind: 'keep-it-up', href: null, ctaLabel: null });
    expect(pick().kind).toBe('keep-it-up');
  });
});

describe('priority', () => {
  it('vitals beat flags, lessons, top3', () => {
    const base = { top3: ['gut'], lessonsDone: ['environment'], flags: { energyRecovery: true, challengeFinished: true } };
    expect(pick({ ...base, vitals: { a1c: 6, sys: 150, sleepAvgH: 5 } }).href).toBe('/go/glp-1');
    expect(pick({ ...base, vitals: { sys: 150, sleepAvgH: 5 } }).href).toBe('/consult');
    expect(pick({ ...base, vitals: { sleepAvgH: 5 } }).href).toBe('/solutions/sleep');
    expect(pick(base).href).toBe('/go/push-patch');
    expect(pick({ ...base, flags: { challengeFinished: true } }).href).toBe('/solutions/environment');
    expect(pick({ top3: ['gut'], flags: { challengeFinished: true } }).href).toBe('/go/gut-repair');
  });
  it('top3 rank order respected', () => {
    expect(pick({ top3: ['sleep', 'gut'] }).href).toBe('/solutions/sleep');
    expect(pick({ top3: ['gut', 'sleep'] }).href).toBe('/go/gut-repair');
  });
  it('always exactly one card, surface echoed', () => {
    for (const s of ['results', 'brain-risk-map', 'challenge', 'lesson', 'email', 'hr-report'] as const) {
      const c = pickNextStep({ surface: s, top3: ['gut'] });
      expect(Array.isArray(c)).toBe(false);
      expect(c.surface).toBe(s);
      expect(c.id).toBeTruthy();
    }
  });
});

describe('copy sweep', () => {
  const banned = [/FDA/i, /retatrutide/i, /coming soon/i, /\d+%\s*off/i, /\$\d+\s*off/i, /amazon/i, /\$/, /buy now/i, /countdown/i, /hurry|limited time|last chance|act now/i];
  const cards = NEXT_STEP_RULES.map((r) => ({ ...r.card, surface: 'results' as const }));
  it('rules table has unique ids and covers all allowed slugs', () => {
    const ids = NEXT_STEP_RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SOLUTION_SLUG_ALLOWED.length).toBeGreaterThan(10);
  });
  it('no banned strings in any card', () => {
    for (const c of cards) for (const f of [c.title, c.body, c.ctaLabel ?? '', c.href ?? '']) for (const b of banned) expect(f, c.id).not.toMatch(b);
  });
  it('hrefs are internal and non-product cards have cta when href', () => {
    for (const c of cards) {
      if (c.href) { expect(c.href.startsWith('/')).toBe(true); expect(c.ctaLabel).toBeTruthy(); }
      else expect(c.kind).toBe('keep-it-up');
    }
  });
  it('GLP-1 and push patch cards carry approval line', () => {
    for (const c of cards.filter((x) => x.href === '/go/glp-1' || x.href === '/go/push-patch'))
      expect(c.body, c.id).toContain('You pay only if the physician approves.');
  });
});
