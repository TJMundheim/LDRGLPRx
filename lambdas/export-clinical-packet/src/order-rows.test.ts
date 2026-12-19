// What the packet says about the order itself: the product, a GLP the patient already has, and a stack's answers as readable rows.
import { describe, it, expect } from 'vitest';
import { assemblePacket, renderSummary } from './handler';
import { PRODUCT_NAMES, productName } from './order-rows';

const shared = (p: string) => import(/* @vite-ignore */ new URL(p, import.meta.url).href);
const html = (encounter: Record<string, unknown>, record: Record<string, unknown> = {}) => renderSummary(assemblePacket({ contactId: 'c', encounterId: 'e', exportedAt: 'now', record, encounter }));
const row = (label: string, value: string) => new RegExp(`<th[^>]*>${label}</th><td>${value.replace(/[.*+?()]/g, '\\$&')}</td>`);

describe('Product row', () => {
  it('has the same names as the order flow, for every product sold', async () => {
    const { GLP1_PRODUCT_NAMES } = await shared('../../_shared/push-patch-checkout/src/lanes.ts');
    const { BLENDS } = await shared('../../_shared/push-patch-decision-core/src/blends.ts');
    const { RX_PRODUCTS } = await shared('../../_shared/push-patch-decision-core/src/rx-products.ts');
    expect(PRODUCT_NAMES).toEqual({
      ...Object.fromEntries(Object.entries(RX_PRODUCTS).map(([k, v]: any) => [k, v.name])), ...GLP1_PRODUCT_NAMES,
      ...Object.fromEntries(Object.entries(BLENDS).map(([k, v]: any) => [k, `Push Patch (${v.name})`])),
    });
    expect(JSON.stringify(PRODUCT_NAMES)).not.toMatch(/retatrutide|genesis/i);
  });
  it.each([['glp1', 'glp1-sema', 'GLP-1 · Sema (semaglutide)'], ['glp1', 'glp1-reta-super', 'Super Stack with GLP-3 · Reta'], ['push-patch', 'push-patch-nad-ghk', 'Push Patch (NAD+ Restore)'], ['rx-refill', 'gut-brain-rx', 'Gut-Brain Rx'], ['x', 'something-new', 'something-new']])('%s %s', (category, sku, name) => {
    expect(html({ category, sku })).toMatch(row('Product', name));
  });
  it('a visit with no product has no row, and a strange sku is escaped', () => {
    expect(html({ category: 'weight-loss' })).not.toContain('Product');
    expect(html({ sku: '<b>' })).toContain('<td>&lt;b&gt;</td>');
    expect(productName('constructor')).toBe('constructor');
  });
  it('is the only new thing in a plain Push Patch packet', () => {
    const rec = { screeningAnswers: { pushPatch: { version: 'pp-screen-v2', denied: ['seizures'], placement: { woundOrScar: false }, suitableArea: true } }, consents: { 'consent-telehealth-push-patch-v3': { version: 'consent-telehealth-push-patch-v3', agreed: true } } };
    const enc = { category: 'push-patch', visitType: 'async', state: 'sent-to-provider' };
    const added = '<tr><th style="text-align:left;padding:4px 12px 4px 0;color:#555">Product</th><td>Push Patch (Repair)</td></tr>';
    const now = html({ ...enc, sku: 'push-patch-bpc-nad-ghk' }, rec);
    expect(now).toContain(added);
    expect(now.replace(added, '')).toBe(html(enc, rec));
  });
});

describe('a GLP the patient already has', () => {
  const W = 'ALREADY HAS AN ACTIVE GLP: GLP-1 · Sema (semaglutide), refills left, since Dec 1, 2026.';
  it('is in red above everything else', () => {
    const out = html({ sku: 'glp1-reta', activeOrderWarnings: [W, 'second <line>'] });
    expect(out).toMatch(/<p style="color:#b00020;font-weight:700">ALREADY HAS AN ACTIVE GLP/);
    expect(out.indexOf(W)).toBeLessThan(out.indexOf('<h1'));
    expect(out).toContain('second &lt;line&gt;');
  });
  it.each([undefined, [], 'text', null])('no warning stored (%s): nothing is printed', (activeOrderWarnings) => {
    expect(html({ sku: 'glp1-reta', activeOrderWarnings })).toBe(html({ sku: 'glp1-reta' }));
  });
});

describe('stack answers', () => {
  const EXTRA = ['Has had cancer in the past: Yes', 'Has a suitable skin area: Yes', 'An allergy to tesamorelin or mannitol: No'];
  const glp1 = { version: 'glp1-super-screen-v1', at: 'T', denied: ['pancreatitis', 'cancer', 'pituitary', 'tesa-allergy', 'seizures', 'pacemaker'], suitableArea: true,
    health: { sex: 'female', tesa: { sugarOrRetinopathy: false, ghUse: false, pastCancer: true }, patch: { woundOrScar: false } }, extraAnswers: EXTRA };
  it('one row each, and no raw copy of them', () => {
    const out = html({ sku: 'glp1-reta-super' }, { screeningAnswers: { glp1 } });
    expect(out).toMatch(row('Has had cancer in the past', 'Yes'));
    expect(out).toMatch(row('An allergy to tesamorelin or mannitol', 'No'));
    expect(out).toMatch(row('glp1', 'version: glp1-super-screen-v1; at: T; denied: pancreatitis; health: sex: female'));
    for (const raw of ['sugarOrRetinopathy', 'pastCancer', 'woundOrScar', 'suitableArea', 'extraAnswers', 'tesa-allergy']) expect(out).not.toContain(raw);
  });
  it('a plain GLP after a declined add-on: the note is its own row', () => {
    const note = 'Answered YES when asked about: an allergy to tesamorelin or mannitol. The patient tried to add tesamorelin.';
    const out = html({ sku: 'glp1-sema' }, { screeningAnswers: { glp1: { version: 'glp1-screen-v1', at: 'T', denied: ['pancreatitis'], health: { sex: 'female', addOnDeclined: ['tesa-allergy'] }, extraAnswers: [note] } } });
    expect(out).toMatch(row('Note', note));
    expect(out).toMatch(row('glp1', 'version: glp1-screen-v1; at: T; denied: pancreatitis; health: sex: female'));
  });
  it('each stack consent is a readable row of its own', () => {
    const c = (encounterId: string) => ({ version: 'consent-telehealth-glp1-tesa-v1', agreed: true, name: 'Jane', sku: 'glp1-sema-tesa', encounterId });
    const out = html({}, { consents: { 'consent-telehealth-glp1-tesa-v1#g1-a': c('g1-a'), 'consent-telehealth-glp1-tesa-v1#g1-b': c('g1-b') } });
    for (const id of ['g1-a', 'g1-b']) expect(out).toMatch(row('consent-telehealth-glp1-tesa-v1', `version: consent-telehealth-glp1-tesa-v1; agreed: true; name: Jane; sku: glp1-sema-tesa; encounterId: ${id}`));
  });
});
