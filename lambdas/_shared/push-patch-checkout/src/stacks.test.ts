import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  STACK_SKUS, STACK_LIST_CENTS, STACK_OFF_CENTS, STACK_NAMES, STACK_SCREEN_VERSIONS, STACK_CONSENT_VERSIONS, stackConsentVersion, stackKind, glpBaseSku, boxHasPatch, stackDose, stackDoseOk,
  isGlp1Sku, GLP1_SKUS, GLP1_PRODUCT_NAMES, laneEntry, rxRefillPriceId, resolveOffer, autoshipOfferFor, buildOrderQuote, toQuoteMetadata, fromQuoteMetadata,
  buildLaneSessionParams, buildApprovalSessionParams, evaluateScreening, glp1ScreenVersion,
} from './index';
import { setGlp1PricesForTest } from './lanes';
import { STACK_PRICES } from './stacks.fixture';

const TESA = 'glp1-sema-tesa', SUPER = 'glp1-reta-super';
const OPEN = new Date('2026-12-20T12:00:00Z'), LATER = new Date('2028-01-01T00:00:00Z');
const offer = (skuId: string, o: object = {}) => resolveOffer({ lane: 'glp1', skuId, now: OPEN, hasPriorGlp1Order: false, ambassador: false, ...o });
beforeEach(() => setGlp1PricesForTest(STACK_PRICES));
afterEach(() => setGlp1PricesForTest(undefined));

describe('stack catalog', () => {
  it('all 9 GLP skus share the lane, names included', () => {
    expect(GLP1_SKUS).toEqual(['glp1-sema', 'glp1-tirzep', 'glp1-reta', ...STACK_SKUS]);
    for (const s of GLP1_SKUS) { expect(isGlp1Sku(s)).toBe(true); expect(GLP1_PRODUCT_NAMES[s]).toBeTruthy(); }
    for (const s of STACK_SKUS) expect(GLP1_PRODUCT_NAMES[s]).toBe(STACK_NAMES[s]);
    expect(Object.values(GLP1_PRODUCT_NAMES).join()).not.toMatch(/retatrutide|genesis/i);
  });
  it('kind, base sku, boxes and doses', () => {
    expect([stackKind(TESA), stackKind(SUPER), stackKind('glp1-sema'), stackKind(undefined)]).toEqual(['tesa', 'super', null, null]);
    expect([glpBaseSku(SUPER), glpBaseSku('glp1-sema')]).toEqual(['glp1-reta', 'glp1-sema']);
    expect([1, 2, 3, 4, 5, 6].map((b) => boxHasPatch(SUPER, b))).toEqual([true, true, false, true, true, false]);
    expect(boxHasPatch(TESA, 1)).toBe(false);
    expect(stackDoseOk(TESA, stackDose('0.25 mg', '1 mg'))).toBe(true);
    expect(stackDoseOk(TESA, '0.25 mg')).toBe(false);
  });
  it('success stays the GLP thank-you page; super cancels back to its own page', () => {
    for (const s of STACK_SKUS) {
      const e = laneEntry('glp1', s, 'test', false)!;
      expect(e.successUrl).toBe('https://www.my4mlife.com/go/glp-1/thank-you');
      expect(e.cancelUrl).toBe(`https://www.my4mlife.com/go/${s.endsWith('-super') ? 'glp-super' : 'glp-1'}`);
    }
  });
  it('dark while the mode has no stack price; refill price ids resolve like any GLP', () => {
    expect(buildOrderQuote({ lane: 'glp1', skuId: TESA, mode: 'live' })).toBeNull();
    expect(rxRefillPriceId(TESA, 'once', 'test')).toBe(`o_${TESA}`);
    expect(rxRefillPriceId(TESA, 'recurring', 'test')).toBe(`r_${TESA}`);
  });
});

describe('stack offers: one discount, never two', () => {
  const O = {
    tesaAuto: { offerId: 'glp-tesa-autoship-75', couponId: 'glp-tesa-autoship-75', amountOffCents: 7500, recurring: true },
    superAuto: { offerId: 'glp-super-autoship-100', couponId: 'glp-super-autoship-100', amountOffCents: 10000, recurring: true },
    tesaAmb: { offerId: 'glp-tesa-ambassador-75', couponId: 'glp-tesa-ambassador-75', amountOffCents: 7500 },
    superAmb: { offerId: 'glp-super-ambassador-100', couponId: 'glp-super-ambassador-100', amountOffCents: 10000 },
  };
  it('auto-ship: the stack coupon, forever, any date, and it beats the ambassador offer', () => {
    for (const o of [{}, { ambassador: true }, { now: LATER, hasPriorGlp1Order: true, ambassador: true }]) {
      expect(offer(TESA, { autoShip: true, ...o })).toEqual(O.tesaAuto);
      expect(offer(SUPER, { autoShip: true, ...o })).toEqual(O.superAuto);
    }
    expect(autoshipOfferFor('glp1', TESA)).toEqual(O.tesaAuto);
    expect(autoshipOfferFor('glp1', SUPER)).toEqual(O.superAuto);
  });
  it('one month through an active ambassador: once, no end date, a past order does not matter', () => {
    for (const o of [{}, { now: LATER }, { hasPriorGlp1Order: true }]) {
      expect(offer(TESA, { ambassador: true, ...o })).toEqual(O.tesaAmb);
      expect(offer(SUPER, { ambassador: true, ...o })).toEqual(O.superAmb);
    }
  });
  it('one month without an ambassador: list price, never the New Year $50', () => {
    for (const s of STACK_SKUS) expect(offer(s)).toBeNull();
  });
  it('plain GLP and patches are unchanged when a sku is passed', () => {
    expect(offer('glp1-sema')?.offerId).toBe('ny27-glp-50');
    expect(offer('glp1-sema', { ambassador: true })?.offerId).toBe('ny27-glp-50');
    expect(offer('glp1-sema', { autoShip: true, ambassador: true })?.offerId).toBe('glp-autoship-50');
    expect(autoshipOfferFor('glp1', 'glp1-sema').offerId).toBe('glp-autoship-50');
    expect(autoshipOfferFor('glp1').offerId).toBe('glp-autoship-50');
    expect(autoshipOfferFor('push-patch', 'push-patch-wolverine').offerId).toBe('patch-autoship-100');
  });
  // The TJ-approved sheet, typed out: list, ambassador / auto-ship.
  it.each([
    ['glp1-sema-tesa', 59900, 52400], ['glp1-tirzep-tesa', 64900, 57400], ['glp1-reta-tesa', 69500, 62000],
    ['glp1-sema-super', 104900, 94900], ['glp1-tirzep-super', 109900, 99900], ['glp1-reta-super', 114900, 104900],
  ])('%s: list %i, discounted %i', (skuId, list, off) => {
    expect(STACK_LIST_CENTS[skuId]).toBe(list);
    expect(list - STACK_OFF_CENTS[stackKind(skuId)!]).toBe(off);
    const q = (o: { autoShip?: boolean; ambassador?: boolean }) => buildOrderQuote({ lane: 'glp1', skuId, mode: 'test', autoShip: o.autoShip, offer: offer(skuId, o) })!;
    expect(q({})).toMatchObject({ priceId: `o_${skuId}`, listCents: list, amountCents: list, autoShip: false });
    expect(q({ ambassador: true })).toMatchObject({ listCents: list, amountCents: off });
    expect(q({ ambassador: true }).renewalCents).toBeUndefined();
    const auto = q({ autoShip: true, ambassador: true });
    expect(auto).toMatchObject({ priceId: `r_${skuId}`, listCents: list, amountCents: off, renewalCents: off, intervalDays: 28 });
    expect(fromQuoteMetadata(toQuoteMetadata(auto))).toEqual(auto);
  });
});

describe('stack checkout params', () => {
  const input = { contactId: 'c1', intakeId: 'i1', screenMeta: { screen_v: 's' }, email: 'a@b.co', marketingConsent: false, walkthrough: false };
  it('the card screen states the discounted price now and for refills, with a thousands comma', () => {
    const q = buildOrderQuote({ lane: 'glp1', skuId: SUPER, mode: 'test', autoShip: true, offer: autoshipOfferFor('glp1', SUPER) })!;
    const p = buildApprovalSessionParams(q, input)!;
    expect(p.custom_text.submit.message).toContain("You'll be charged $1,049.00 only if the physician approves");
    expect(p.custom_text.submit.message).toContain('Auto-ship refills are $1,049.00 every 4 weeks.');
    expect(p.cancel_url).toBe(`https://www.my4mlife.com/go/glp-super?sku=${SUPER}`);
    expect(p.metadata).toMatchObject({ lane: 'glp1', skuIds: SUPER, q_couponId: 'glp-super-autoship-100' });
    const w = buildApprovalSessionParams(q, { ...input, walkthrough: true, walkthroughToken: 't' })!;
    expect(w.cancel_url).toBe(`https://www.my4mlife.com/walkthrough/go/glp-super?sku=${SUPER}&w=t`);
  });
  it('pay-first auto-ship uses the coupon of the sku', () => {
    const mk = (skuId: string) => buildLaneSessionParams({ ...input, lane: 'glp1', skuId, mode: 'test', autoShip: true })!.discounts;
    expect(mk(TESA)).toEqual([{ coupon: 'glp-tesa-autoship-75' }]);
    expect(mk(SUPER)).toEqual([{ coupon: 'glp-super-autoship-100' }]);
    expect(mk('glp1-sema')).toEqual([{ coupon: 'glp-autoship-50' }]);
  });
});

describe('stack screening', () => {
  const GLP = ['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder'];
  const IDS = { tesa: [...GLP, 'cancer', 'pituitary', 'tesa-allergy'], super: [...GLP, 'cancer', 'pituitary', 'tesa-allergy', 'seizures', 'pacemaker'] };
  const no = (ids: string[]) => Object.fromEntries(ids.map((i) => [i, false]));
  const screen = (kind: 'tesa' | 'super', over: object = {}) =>
    evaluateScreening({ version: STACK_SCREEN_VERSIONS[kind], answers: { ...no(IDS[kind]), ...(kind === 'super' ? { suitableArea: true } : {}), ...over } }, 'glp1');
  it.each(['tesa', 'super'] as const)('%s: all clear passes, any Yes knocks out, any gap is refused', (kind) => {
    const ok = screen(kind);
    expect(ok.ok && ok.metadata).toMatchObject({ screen_v: STACK_SCREEN_VERSIONS[kind], screen_denied: IDS[kind].join(',') });
    for (const id of IDS[kind]) {
      expect(screen(kind, { [id]: true })).toEqual({ ok: false, reason: 'not eligible' });
      expect(screen(kind, { [id]: undefined })).toEqual({ ok: false, reason: 'screening required' });
    }
  });
  it('super needs a suitable area; tesa has no area question', () => {
    expect(screen('super', { suitableArea: false })).toEqual({ ok: false, reason: 'not eligible' });
    expect(screen('super', { suitableArea: undefined })).toEqual({ ok: false, reason: 'screening required' });
    const t = screen('tesa'), s = screen('super');
    expect(t.ok && 'screen_area' in t.metadata).toBe(false);
    expect(s.ok && s.metadata['screen_area']).toBe('yes');
  });
  it('each sku names the one version it accepts', () => {
    expect(glp1ScreenVersion('glp1-sema')).toBe('glp1-screen-v1');
    expect(glp1ScreenVersion(TESA)).toBe('glp1-tesa-screen-v1');
    expect(glp1ScreenVersion(SUPER)).toBe('glp1-super-screen-v1');
  });
  it('each kind has its own consent version', () => {
    expect(STACK_CONSENT_VERSIONS).toEqual({ tesa: 'consent-telehealth-glp1-tesa-v1', super: 'consent-telehealth-glp1-super-v1' });
    for (const s of STACK_SKUS) expect(stackConsentVersion(stackKind(s)!)).toBe(STACK_CONSENT_VERSIONS[stackKind(s)!]);
  });
});
