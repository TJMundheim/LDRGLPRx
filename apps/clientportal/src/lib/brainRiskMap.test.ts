import { describe, it, expect } from 'vitest';
import { brainRiskMap, siteHref } from './brainRiskMap.js';

const byKey = (m: ReturnType<typeof brainRiskMap>, k: string) => m.factors.find(f => f.key === k)!;

describe('brainRiskMap', () => {
  it('returns the 14 Lancet 2024 factors, all unknown for an empty member', () => {
    const m = brainRiskMap({});
    expect(m.factors).toHaveLength(14);
    expect(m.factors.map(f => f.key).sort()).toEqual([
      'air-pollution', 'alcohol', 'depression', 'diabetes', 'hearing-loss', 'high-ldl', 'hypertension',
      'inactivity', 'less-education', 'obesity', 'smoking', 'social-isolation', 'tbi', 'vision-loss',
    ]);
    for (const f of m.factors) {
      expect(f.status).toBe('unknown');
      expect(f.label && f.plainWhy && f.sourceNote).toBeTruthy();
    }
    expect(m.card.kind).toBe('keep-it-up');
    expect(m.card.surface).toBe('brain-risk-map');
  });
  it('flags BP at 130/80 (either number)', () => {
    expect(byKey(brainRiskMap({ sys: 130, dia: 70 }), 'hypertension').status).toBe('flagged');
    expect(byKey(brainRiskMap({ sys: 118, dia: 80 }), 'hypertension').status).toBe('flagged');
    expect(byKey(brainRiskMap({ sys: 118, dia: 76 }), 'hypertension').status).toBe('known');
  });
  it('flags A1C >= 5.7 and LDL >= 130', () => {
    expect(byKey(brainRiskMap({ a1c: 5.7 }), 'diabetes').status).toBe('flagged');
    expect(byKey(brainRiskMap({ a1c: 5.4 }), 'diabetes').status).toBe('known');
    expect(byKey(brainRiskMap({ ldl: 130 }), 'high-ldl').status).toBe('flagged');
    expect(byKey(brainRiskMap({ ldl: 99 }), 'high-ldl').status).toBe('known');
  });
  it('waist limit is 40 male/unknown, 35 female', () => {
    expect(byKey(brainRiskMap({ waistIn: 38, sex: 'female' }), 'obesity').status).toBe('flagged');
    expect(byKey(brainRiskMap({ waistIn: 38, sex: 'male' }), 'obesity').status).toBe('known');
    expect(byKey(brainRiskMap({ waistIn: 38 }), 'obesity').status).toBe('known');
    expect(byKey(brainRiskMap({ waistIn: 41 }), 'obesity').status).toBe('flagged');
  });
  it('flags average steps under 5000', () => {
    expect(byKey(brainRiskMap({ avgSteps: 4200 }), 'inactivity').status).toBe('flagged');
    expect(byKey(brainRiskMap({ avgSteps: 7000 }), 'inactivity').status).toBe('known');
  });
  it('factor rows never name products', () => {
    const m = brainRiskMap({ a1c: 6, ldl: 160, sys: 150, dia: 95, waistIn: 45, avgSteps: 1000 });
    const text = JSON.stringify(m.factors);
    expect(text).not.toMatch(/GLP|Push Patch|gut repair|Biome|peptide/i);
  });
  it('produces exactly one card; A1C flagged routes to GLP-1, BP to consult', () => {
    expect(brainRiskMap({ a1c: 6 }).card.href).toBe('/go/glp-1');
    const bp = brainRiskMap({ sys: 140, dia: 90 }).card;
    expect(bp.kind).toBe('consult');
    expect(bp.surface).toBe('brain-risk-map');
  });
  it('healthy member gets keep-it-up with no button', () => {
    const c = brainRiskMap({ a1c: 5.2, ldl: 90, sys: 115, dia: 72, waistIn: 34, sex: 'male', avgSteps: 9000, sleepAvgH: 7.5 }).card;
    expect(c.kind).toBe('keep-it-up');
    expect(c.href).toBeNull();
    expect(c.ctaLabel).toBeNull();
  });
});

describe('siteHref', () => {
  it('points site paths at my4mlife.com (the app runs on app.my4mlife.com)', () => {
    expect(siteHref('/go/glp-1')).toBe('https://my4mlife.com/go/glp-1');
    expect(siteHref('https://example.com/x')).toBe('https://example.com/x');
  });
});

describe('alcohol line by track', () => {
  it('work members are told to log drinks; standard keeps the doctor line', () => {
    expect(byKey(brainRiskMap({ track: 'work' }), 'alcohol').sourceNote).toBe('Log your drinks in My counts.');
    expect(byKey(brainRiskMap({}), 'alcohol').sourceNote).toBe('Not something the app tracks. Ask your doctor.');
  });
});
