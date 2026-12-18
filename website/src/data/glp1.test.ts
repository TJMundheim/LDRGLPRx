import { describe, it, expect } from 'vitest';
import { GLP1_CONSENT_VERSION, GLP1_PRODUCTS, GLP1_PRICES_USD, GLP1_CONDITIONS, GLP1_SAFETY_HISTORY, GLP1_INTERACTING_MEDS, failedKnockouts, buildGlp1Body } from './glp1';
import { SCREENING } from './screening';

describe('glp1 products', () => {
  it('has the three contract SKUs and names, each with its own price', () => {
    expect(GLP1_PRODUCTS.map((p) => [p.skuId, p.name])).toEqual([
      ['glp1-sema', 'GLP-1 · Sema (semaglutide)'],
      ['glp1-tirzep', 'GLP-2 · Tirzep (tirzepatide)'],
      ['glp1-reta', 'GLP-3 · Reta'],
    ]);
    expect(GLP1_PRICES_USD).toEqual({ 'glp1-sema': 325, 'glp1-tirzep': 350, 'glp1-reta': 395 });
    expect(GLP1_PRODUCTS.map((p) => p.priceUsd)).toEqual([325, 350, 395]);
  });
  it('no display field contains retatrutide', () => {
    expect(JSON.stringify(GLP1_PRODUCTS)).not.toMatch(/retatrutide/i);
  });
  it('checkbox lists end with none', () => {
    for (const l of [GLP1_CONDITIONS, GLP1_SAFETY_HISTORY, GLP1_INTERACTING_MEDS]) expect(l[l.length - 1].id).toBe('none');
    expect(GLP1_CONDITIONS.length).toBe(8);
    expect(GLP1_SAFETY_HISTORY.length).toBe(6);
    expect(GLP1_INTERACTING_MEDS.length).toBe(4);
  });
});

describe('glp1 screening (glp1-screen-v1)', () => {
  const c = SCREENING['glp1'];
  it('knockout ids match the contract exactly', () => {
    expect(c.knockouts.map((k) => k.id)).toEqual(['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder']);
    expect(c.placement).toEqual([]);
  });
  it('failedKnockouts returns the ids answered Yes', () => {
    const a = Object.fromEntries(c.knockouts.map((k) => [k.id, false]));
    expect(failedKnockouts(a)).toEqual([]);
    expect(failedKnockouts({ ...a, pancreatitis: true, 'under-18': true })).toEqual(['pancreatitis', 'under-18']);
  });
});

describe('buildGlp1Body', () => {
  const base = {
    skuId: 'glp1-tirzep', autoShip: true,
    answers: { pancreatitis: false },
    health: { dob: '1980-01-02', sex: 'female' as const, heightFt: 5, heightIn: 6, weightLb: 200, conditions: ['none'], safetyHistory: ['none'], priorGlp1: 'never' as const, interactingMeds: ['none'], otherMeds: 'none', allergies: 'none' },
    typedName: 'Jane Q Doe',
    contact: { firstName: 'Jane', lastName: 'Doe', email: 'j@x.com', phone: '5551234567' },
    consentVersion: GLP1_CONSENT_VERSION,
  };
  it('builds the contract body', () => {
    const b = buildGlp1Body(base);
    expect(b).toEqual({
      lane: 'glp1', skuId: 'glp1-tirzep', autoShip: true,
      screening: { version: 'glp1-screen-v1', answers: { pancreatitis: false } },
      health: base.health, signature: { typedName: 'Jane Q Doe' }, contact: base.contact, followUpCall: false, consentVersion: 'consent-telehealth-glp1-v4',
    });
    expect('t' in b).toBe(false);
  });
  it('followUpCall is true only when the box was checked', () => {
    expect(buildGlp1Body({ ...base, followUpCall: true }).followUpCall).toBe(true);
    expect(buildGlp1Body({ ...base, followUpCall: false }).followUpCall).toBe(false);
  });
  it('adds the ambassador ref only when present', () => {
    expect(buildGlp1Body({ ...base, ref: 'JANE-1' }).ref).toBe('JANE-1');
    expect('ref' in buildGlp1Body(base)).toBe(false);
  });
  it('the returned body carries the consent version the page built it with', () => {
    expect(buildGlp1Body(base).consentVersion).toBe('consent-telehealth-glp1-v4');
    expect(JSON.parse(JSON.stringify(buildGlp1Body(base))).consentVersion).toBe('consent-telehealth-glp1-v4');
  });
  it('every input field reaches the returned body', () => {
    const full = { ...base, followUpCall: true, ref: 'JANE-1', testToken: 'abc', src: { a: 1 } as never };
    const b = buildGlp1Body(full) as Record<string, unknown>;
    const map: Record<string, string> = { testToken: 't', typedName: 'signature', answers: 'screening' };
    for (const k of Object.keys(full)) expect(b, k).toHaveProperty(map[k] ?? k);
  });
  it('adds the test token as t', () => {
    expect(buildGlp1Body({ ...base, testToken: 'abc' }).t).toBe('abc');
  });
});
