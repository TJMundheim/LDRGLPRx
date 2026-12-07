import { describe, it, expect } from 'vitest';
import { factorLabel } from './factorLabels.js';
import { AUDIT_CATEGORIES } from './data/audit.js';
import { focusPills } from './focusPills.js';

describe('factorLabel', () => {
  it('covers every assessment key with the website label', () => {
    for (const c of AUDIT_CATEGORIES.filter(x => x.id !== 'already-diagnosed')) expect(factorLabel(c.id)).toBe(c.label);
    expect(factorLabel('hearing-vision-dental')).toBe('Hearing, vision & dental');
    expect(factorLabel('gut-microbiome')).toBe('Gut health');
  });
});

describe('focusPills', () => {
  const scores = { 'hearing-vision-dental': 3, 'weight-body-fat': 3, alcohol: 3, 'gut-microbiome': 2 };
  const top3 = [
    { id: 'weight-body-fat', label: 'Weight', slug: 'weight', score: 3 },
    { id: 'gut-microbiome', label: 'Gut health', slug: 'gut', score: 2 },
    { id: 'hearing-vision-dental', label: 'Hearing, vision & dental', slug: 'x', score: 3 },
  ];
  it('uses the stored top 3 in order with ranked wording', () => {
    const p = focusPills(scores, JSON.stringify(top3));
    expect(p.map(x => x.label)).toEqual(['Weight', 'Gut health', 'Hearing, vision & dental']);
    expect(p.map(x => x.status)).toEqual(['#1 priority', '#2 priority', '#3 priority']);
  });
  it('handles a double-encoded AWSJSON string and a plain array', () => {
    for (const raw of [JSON.stringify(JSON.stringify(top3)), top3]) {
      const p = focusPills(scores, raw);
      expect(p.map(x => x.label)).toEqual(['Weight', 'Gut health', 'Hearing, vision & dental']);
      expect(p.map(x => x.status)).toEqual(['#1 priority', '#2 priority', '#3 priority']);
    }
  });
  it('ranked pills are all marked ranked and none are hot; fallback keeps hot and is not ranked', () => {
    const p = focusPills(scores, JSON.stringify(top3));
    expect(p.every(x => x.ranked && !x.hot)).toBe(true);
    const f = focusPills(scores, null);
    expect(f.every(x => !x.ranked)).toBe(true);
  });
  it('falls back to the score sort when no top 3 is stored', () => {
    const p = focusPills(scores, null);
    expect(p).toHaveLength(3);
    expect(p[0].status).toBe('highest priority');
  });
  it('no scores and no top 3 gives nothing', () => { expect(focusPills(null, null)).toEqual([]); });
});
