import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ddbSendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSendMock(...a) }) },
  GetCommand: class GetCommand { input: any; constructor(input: any) { this.input = input; } },
  PutCommand: class PutCommand { input: any; constructor(input: any) { this.input = input; } },
  UpdateCommand: class UpdateCommand { input: any; constructor(input: any) { this.input = input; } },
  DeleteCommand: class DeleteCommand { input: any; constructor(input: any) { this.input = input; } },
  QueryCommand: class QueryCommand { input: any; constructor(input: any) { this.input = input; } },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class DynamoDBClient { constructor(_: any) {} } }));
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class LambdaClient { constructor(_: any) {} send = vi.fn(); },
  InvokeCommand: class InvokeCommand { input: any; constructor(input: any) { this.input = input; } },
}));
vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: class SSMClient { constructor(_: any) {} send = vi.fn(); },
  GetParameterCommand: class GetParameterCommand { input: any; constructor(input: any) { this.input = input; } },
}));
const sessionCreateMock = vi.fn();
const promoListMock = vi.fn();
const priceRetrieveMock = vi.fn();
const getClientMock = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: (...a: any[]) => {
    getClientMock(...a);
    return Promise.resolve({ checkout: { sessions: { create: sessionCreateMock } }, promotionCodes: { list: promoListMock }, prices: { retrieve: priceRetrieveMock } });
  },
}));
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: vi.fn() }));
const walkMock = vi.fn();
vi.mock('@my4mlife/push-patch-checkout', async (orig) => {
  const real = await orig<typeof import('@my4mlife/push-patch-checkout')>();
  return {
    ...real,
    isWalkthroughToken: (...a: any[]) => walkMock(...a),
    resolveTestPrice: async () => null,
    buildLaneSessionParams: (i: any) => ({ mode: 'payment', metadata: { lane: 'glp1', skuIds: i.skuId } }),
  };
});

import * as checkout from '@my4mlife/push-patch-checkout';
import { deriveContactId } from '@my4mlife/contact-id';
import { handler } from './handler';

const TIRZEP_IDS = (['live', 'test'] as const).flatMap((mode) => [true, false].map((autoShip) => checkout.glp1Entry('glp1-tirzep', mode, autoShip)!.priceId));

const EMAIL = 'jane@example.com';
const BODY: any = {
  email: 'Jane@Example.com', firstName: 'Jane', lastName: 'Doe', skuId: 'push-patch-nad-ghk',
  screening: { version: 'pp-screen-v2', answers: { seizures: false, pacemaker: false, pregnant: false, suitableArea: true, woundOrScar: false } },
  dob: '1984-03-09', sex: 'female', phone: '+15551234567', medications: [], allergies: [], conditions: [],
  consentName: 'Jane Q Doe', privacyAck: true,
};
const KO = ['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder'];
const GLP: any = {
  lane: 'glp1', skuId: 'glp1-tirzep', autoShip: false, // one month; GLPA below is auto-ship
  screening: { version: 'glp1-screen-v1', answers: Object.fromEntries(KO.map((k) => [k, false])) },
  health: { dob: '1980-05-02', sex: 'female', heightFt: 5, heightIn: 6, weightLb: 200, conditions: [], safetyHistory: [], priorGlp1: 'never', interactingMeds: [], otherMeds: 'none', allergies: 'none' },
  signature: { typedName: 'Jane Q Doe' }, contact: { firstName: 'Jane', lastName: 'Doe', email: EMAIL, phone: '+15551234567' },
};
const GLPA: any = { ...GLP, autoShip: true };
const call = async (b: any = BODY) => (await handler({
  rawPath: '/api/push-patch-pre-intake', body: JSON.stringify(b), headers: {},
  requestContext: { http: { method: 'POST', path: '/api/push-patch-pre-intake', sourceIp: '1.1.1.1' } },
} as any)) as any;
const queries = () => ddbSendMock.mock.calls.map((c) => c[0]).filter((c) => c.constructor.name === 'QueryCommand').map((c) => c.input);
const history = (Items: any[]) => ddbSendMock.mockImplementation(async (c: any) => (c.constructor.name === 'QueryCommand' ? { Items } : {}));
const puts = () => ddbSendMock.mock.calls.map((c) => c[0].input).filter((i) => i.Item);
const partnerRow = (meta: any) => ({ id: 'promo_h', code: 'HERITAGE', active: true, metadata: meta, coupon: { id: 'co_h', valid: true, amount_off: 5000 } });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-20T18:00:00Z'));
  process.env['STRIPE_MODE'] = 'live';
  delete process.env['CHARGE_ON_APPROVAL_LANES'];
  ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
  sessionCreateMock.mockReset(); sessionCreateMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/setup/x' });
  promoListMock.mockReset(); promoListMock.mockResolvedValue({ data: [] });
  priceRetrieveMock.mockReset(); priceRetrieveMock.mockImplementation(async (id: string) => ({ unit_amount: TIRZEP_IDS.includes(id) ? 35000 : 70000, product: 'prod_1' }));
  getClientMock.mockReset(); walkMock.mockReset(); walkMock.mockResolvedValue(false);
});
afterEach(() => { vi.useRealTimers(); delete process.env['CHARGE_ON_APPROVAL_LANES']; });

describe('pay-first (switch off)', () => {
  it('params equal the legacy builder output; walkthrough token never consulted without body.w', async () => {
    const r = await call();
    expect(r.statusCode).toBe(200);
    const intakeId = puts()[0].Item.intakeId;
    const expected = checkout.buildPushPatchSessionParams({
      skuId: BODY.skuId, mode: 'live', contactId: deriveContactId(EMAIL), intakeId,
      screenMeta: { screen_v: 'pp-screen-v2', screen_at: expect.anything() } as any, email: EMAIL, firstName: 'Jane', phone: '+15551234567', testPrice: null,
    } as any);
    const got = sessionCreateMock.mock.calls[0][0];
    expect(got.mode).toBe('payment');
    expect(got.metadata.intakeId).toBe(intakeId);
    expect(got.line_items).toEqual((expected as any).line_items);
    expect(got.success_url).toBe((expected as any).success_url);
    expect(walkMock).not.toHaveBeenCalled();
    expect(priceRetrieveMock).not.toHaveBeenCalled();
    expect(getClientMock).toHaveBeenCalledWith();
  });
  it('a walkthrough token is consulted when body.w is present', async () => {
    await call({ ...BODY, w: 'tok' });
    expect(walkMock).toHaveBeenCalledWith('tok');
  });
});

describe.each([['push-patch', BODY], ['glp1', GLP]] as const)('invalid walkthrough token fails closed (%s)', (lane, body) => {
  it.each([['wrong/expired', false], ['SSM error', false]])('410, nothing written, no session (%s)', async (_n, v) => {
    process.env['CHARGE_ON_APPROVAL_LANES'] = lane; // even with the live flow on
    walkMock.mockResolvedValue(v);
    const r = await call({ ...body, w: 'bad' });
    expect(r.statusCode).toBe(410);
    expect(JSON.parse(r.body)).toEqual({ error: 'This walkthrough link has expired. Ask Dr. TJ for a new one.' });
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });
  it('410 with the switch off too (no silent pay-first fallback)', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    expect((await call({ ...body, w: 'bad' })).statusCode).toBe(410);
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });
  it('empty-string w is ignored (not a walkthrough request)', async () => {
    expect((await call({ ...body, w: '' })).statusCode).toBe(200);
  });
});

describe('charge-on-approval (push-patch)', () => {
  beforeEach(() => { process.env['CHARGE_ON_APPROVAL_LANES'] = 'push-patch'; });

  it('verifies the price, creates a setup session in the resolved mode, returns { url }', async () => {
    const r = await call();
    expect(r.statusCode).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ url: 'https://checkout.stripe.com/c/setup/x' });
    expect(getClientMock).toHaveBeenCalledWith({ modeOverride: 'live' });
    expect(priceRetrieveMock).toHaveBeenCalledWith(expect.stringMatching(/^price_/));
    const p = sessionCreateMock.mock.calls[0][0];
    expect(p.mode).toBe('setup');
    expect(p.metadata).toMatchObject({ paymentFlow: 'charge-on-approval', marketingConsent: 'false', q_amountCents: '70000', phone: '+15551234567' });
    expect(puts().length).toBeGreaterThan(0);
  });
  it('marketingConsent true only when exactly true', async () => {
    await call({ ...BODY, marketingConsent: true });
    expect(sessionCreateMock.mock.calls[0][0].metadata.marketingConsent).toBe('true');
    await call({ ...BODY, marketingConsent: 'yes' });
    expect(sessionCreateMock.mock.calls[1][0].metadata.marketingConsent).toBe('false');
  });
  it('503 and nothing written when the Stripe price differs from the quote', async () => {
    priceRetrieveMock.mockResolvedValue({ unit_amount: 65000, product: 'prod_1' });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await call();
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body)).toEqual({ error: 'Pricing is being updated. Please try again shortly.' });
    expect(spy).toHaveBeenCalled();
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it.each(['123456789', 'call me'])('400 when phone has fewer than 10 digits (%s)', async (phone) => {
    const r = await call({ ...BODY, phone });
    expect(r.statusCode).toBe(400);
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });
  it('valid promoCode lowers the quoted amount', async () => {
    promoListMock.mockResolvedValue({ data: [{ id: 'promo_1', code: 'SAVE50', active: true, coupon: { id: 'co_1', valid: true, amount_off: 5000 } }] });
    const r = await call({ ...BODY, promoCode: 'save50' });
    expect(r.statusCode).toBe(200);
    expect(sessionCreateMock.mock.calls[0][0].metadata).toMatchObject({ q_amountCents: '65000', q_promotionCodeId: 'promo_1', q_promoCode: 'SAVE50' });
  });
  it('invalid promoCode -> 400, nothing written', async () => {
    const r = await call({ ...BODY, promoCode: 'NOPE' });
    expect(r.statusCode).toBe(400);
    expect(JSON.parse(r.body)).toEqual({ error: "That code isn't valid for this order." });
    expect(ddbSendMock).not.toHaveBeenCalled();
  });
  it('discount partner ref becomes a promo on the quote', async () => {
    promoListMock.mockResolvedValue({ data: [partnerRow({ partner: 'true' })] });
    await call({ ...BODY, ref: 'heritage' });
    expect(sessionCreateMock.mock.calls[0][0].metadata).toMatchObject({ q_amountCents: '65000', q_partnerRef: 'HERITAGE', q_promotionCodeId: 'promo_h' });
  });
  it('attribution-only partner: partnerRef on the quote, no discount', async () => {
    promoListMock.mockResolvedValue({ data: [partnerRow({ partner: 'true', clientDiscount: '0' })] });
    await call({ ...BODY, ref: 'HERITAGE' });
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m).toMatchObject({ q_amountCents: '70000', q_partnerRef: 'HERITAGE' });
    expect(m.q_promotionCodeId).toBeUndefined();
  });
  const AMB = { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50' };
  it('ambassador ref: $100 off by coupon, partnerRef kept, no promotion code', async () => {
    promoListMock.mockResolvedValue({ data: [partnerRow(AMB)] });
    await call({ ...BODY, ref: 'ann' });
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m).toMatchObject({ q_listCents: '70000', q_amountCents: '60000', q_offerId: 'ny27-patch-100', q_couponId: 'ny27-patch-100', q_partnerRef: 'ANN', partnerRef: 'ANN' });
    expect(m.q_promotionCodeId).toBeUndefined();
    expect(promoListMock).toHaveBeenCalledTimes(1); // the partner is resolved once
  });
  it('ambassador ref after January 15: credit only, list price', async () => {
    vi.setSystemTime(new Date('2027-01-16T06:00:00Z'));
    promoListMock.mockResolvedValue({ data: [partnerRow(AMB)] });
    await call({ ...BODY, ref: 'ANN' });
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m).toMatchObject({ q_amountCents: '70000', q_partnerRef: 'ANN' });
    expect(m.q_offerId).toBeUndefined();
  });
  it('a typed code beats the ambassador offer; they never stack', async () => {
    promoListMock.mockResolvedValue({ data: [{ id: 'promo_1', code: 'SAVE50', active: true, coupon: { id: 'co_1', valid: true, amount_off: 5000 } }] });
    await call({ ...BODY, promoCode: 'SAVE50', ref: 'ANN' });
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m).toMatchObject({ q_amountCents: '65000', q_promotionCodeId: 'promo_1' });
    expect(m.q_offerId).toBeUndefined();
  });
  it.each([['HERITAGE (no client discount)', { partner: 'true', clientDiscount: '0' }], ['not a partner', { type: 'ambassador' }]])('no offer: %s', async (_n, meta) => {
    promoListMock.mockResolvedValue({ data: [partnerRow(meta)] });
    await call({ ...BODY, ref: 'HERITAGE' });
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m.q_amountCents).toBe('70000');
    expect(m.q_offerId).toBeUndefined();
  });
  it.each([['the partner lookup', 1], ['the partner discount check', 2]])('Stripe error in %s: retryable 503, nothing written, no session', async (_n, failOn) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let n = 0;
    promoListMock.mockImplementation(async () => { if (++n === failOn) throw new Error('stripe down'); return { data: [partnerRow({ partner: 'true' })] }; });
    const r = await call({ ...BODY, ref: 'ANN' });
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body).error).toMatch(/try again/i);
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it.each([['unknown or inactive code', 'NOBODY'], ['malformed ref', '!!']])('%s proceeds at list price with no partner', async (_n, ref) => {
    const r = await call({ ...BODY, ref });
    expect(r.statusCode).toBe(200);
    const m = sessionCreateMock.mock.calls[0][0].metadata;
    expect(m.q_amountCents).toBe('70000');
    expect(m.q_partnerRef).toBeUndefined();
  });
  it('patch orders never read the order history', async () => {
    await call();
    expect(queries()).toHaveLength(0);
  });
  it('a valid walkthrough token forces test mode and /walkthrough URLs, even with the switch off', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    walkMock.mockResolvedValue(true);
    const r = await call({ ...BODY, w: 'tok' });
    expect(r.statusCode).toBe(200);
    expect(getClientMock).toHaveBeenCalledWith({ modeOverride: 'test' });
    const p = sessionCreateMock.mock.calls[0][0];
    expect(p.metadata).toMatchObject({ walkthrough: 'true', isDemo: 'true' });
    expect(p.success_url).toContain('/walkthrough/');
    expect(p.cancel_url).toContain('/walkthrough/');
    expect(p.cancel_url).toContain('&w=tok');
    expect(JSON.stringify(p.metadata)).not.toContain('tok');
  });
});

describe('charge-on-approval (push-patch auto-ship)', () => {
  beforeEach(() => { process.env['CHARGE_ON_APPROVAL_LANES'] = 'push-patch'; });
  const meta = () => sessionCreateMock.mock.calls[0][0].metadata;
  const AMB = { partner: 'true', type: 'ambassador', clientDiscount: '0' };
  const auto = (o: any = {}) => call({ ...BODY, autoShip: true, ...o });
  it('$100 off every order at the 6-week refill price; renewal price in the quote; states it on the card screen', async () => {
    const r = await auto();
    expect(r.statusCode).toBe(200);
    expect(priceRetrieveMock).toHaveBeenCalledWith(checkout.buildOrderQuote({ lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'live', autoShip: true })!.priceId); // the 6-week refill price, not the one-time price
    expect(meta()).toMatchObject({ q_autoShip: 'true', q_intervalDays: '42', q_listCents: '70000', q_amountCents: '60000', q_renewalCents: '60000', q_offerId: 'patch-autoship-100', q_couponId: 'patch-autoship-100' });
    expect(sessionCreateMock.mock.calls[0][0].mode).toBe('setup');
    expect(sessionCreateMock.mock.calls[0][0].custom_text.submit.message).toContain('Auto-ship refills are $600.00 every 6 weeks.');
  });
  it('after January 15 it is still $100 off', async () => {
    vi.setSystemTime(new Date('2027-02-01T00:00:00Z'));
    await auto();
    expect(meta().q_amountCents).toBe('60000');
  });
  it('ambassador link + auto-ship: $100 not $200, ambassador kept for credit', async () => {
    promoListMock.mockResolvedValue({ data: [partnerRow(AMB)] });
    await auto({ ref: 'heritage' });
    expect(meta()).toMatchObject({ q_amountCents: '60000', q_offerId: 'patch-autoship-100', partnerRef: 'HERITAGE', q_partnerRef: 'HERITAGE' });
    expect(meta().q_promotionCodeId).toBeUndefined();
  });
  it('a typed code with auto-ship: 400, nothing written', async () => {
    const r = await auto({ promoCode: 'SAVE295' });
    expect(r.statusCode).toBe(400);
    expect(JSON.parse(r.body).error).toBe("Codes can't be combined with auto-ship.");
    expect(sessionCreateMock).not.toHaveBeenCalled(); expect(puts()).toHaveLength(0);
  });
  it('a non-ambassador partner link with auto-ship: 400, nothing written', async () => {
    promoListMock.mockResolvedValue({ data: [partnerRow({ partner: 'true', clientDiscount: '0' })] });
    const r = await auto({ ref: 'heritage' });
    expect(r.statusCode).toBe(400);
    expect(sessionCreateMock).not.toHaveBeenCalled(); expect(puts()).toHaveLength(0);
  });
  it('one set is unchanged (no renewal price, one-time price)', async () => {
    await call({ ...BODY, autoShip: false });
    expect(meta()).toMatchObject({ q_autoShip: 'false', q_amountCents: '70000' });
    expect(meta().q_renewalCents).toBeUndefined(); expect(meta().q_intervalDays).toBeUndefined();
  });
  it('autoShip must be a boolean', async () => {
    expect((await auto({ autoShip: 'yes' })).statusCode).toBe(400);
  });
  it('switch off (pay-first): auto-ship is refused, never charged up front', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    expect((await auto()).statusCode).toBe(503);
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });
  it('consent v3 is recorded only when the page sends it', async () => {
    await auto({ consentVersion: 'consent-telehealth-push-patch-v3' });
    expect(puts()[0].Item.consentVersion).toBe('consent-telehealth-push-patch-v3');
    ddbSendMock.mockClear();
    await auto({ consentVersion: 'consent-telehealth-push-patch-v2' });
    expect(puts()[0].Item.consentVersion).toBeUndefined();
    ddbSendMock.mockClear(); await auto();
    expect(puts()[0].Item.consentVersion).toBeUndefined();
  });
});

describe('charge-on-approval (glp1)', () => {
  beforeEach(() => { process.env['CHARGE_ON_APPROVAL_LANES'] = 'glp1'; });
  const meta = () => sessionCreateMock.mock.calls[0][0].metadata;
  it('first GLP order: $50 off by coupon, no link needed; typed codes are ignored on this lane', async () => {
    const r = await call({ ...GLP, promoCode: 'SAVE50' });
    expect(r.statusCode).toBe(200);
    expect(sessionCreateMock.mock.calls[0][0].mode).toBe('setup');
    expect(promoListMock).not.toHaveBeenCalled();
    expect(meta()).toMatchObject({ q_listCents: '35000', q_amountCents: '30000', q_offerId: 'ny27-glp-50', q_couponId: 'ny27-glp-50' });
    expect(queries()[0]).toMatchObject({ TableName: 'PatientRecords', ExpressionAttributeValues: { ':c': deriveContactId(EMAIL), ':p': 'encounter#' } });
  });
  it('auto-ship: $50 off every order, even after January 15 and with a prior order; no history read', async () => {
    vi.setSystemTime(new Date('2027-02-01T06:00:00Z'));
    history([{ lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'live' }]);
    const r = await call(GLPA);
    expect(r.statusCode).toBe(200);
    expect(meta()).toMatchObject({ q_listCents: '35000', q_amountCents: '30000', q_renewalCents: '30000', q_offerId: 'glp-autoship-50', q_couponId: 'glp-autoship-50' });
    expect(sessionCreateMock.mock.calls[0][0].custom_text.submit.message).toContain('Auto-ship refills are $300.00 every 4 weeks.');
    expect(queries()).toHaveLength(0);
  });
  it('auto-ship never stacks with the New Year offer and works when the history table is unreadable', async () => {
    ddbSendMock.mockImplementation(async (c: any) => { if (c.constructor.name === 'QueryCommand') throw new Error('denied'); return {}; });
    const r = await call(GLPA);
    expect(r.statusCode).toBe(200);
    expect(meta().q_amountCents).toBe('30000');
    expect(meta().q_offerId).toBe('glp-autoship-50');
  });
  it('one month is unchanged: no renewalCents in the quote', async () => {
    await call(GLP);
    expect(meta().q_renewalCents).toBeUndefined();
    expect(meta().q_offerId).toBe('ny27-glp-50');
  });
  it.each([
    ['paid', { paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'live' }],
    ['awaiting approval (already holds the $50)', { paymentFlow: 'charge-on-approval', chargeStatus: 'awaiting-approval', stripeMode: 'live' }],
    ['older pay-first order', { state: 'script-written' }],
  ])('returning GLP patient pays list price: %s', async (_n, e) => {
    history([{ lane: 'glp1', ...e }]);
    await call(GLP);
    expect(meta().q_amountCents).toBe('35000');
    expect(meta().q_offerId).toBeUndefined();
  });
  it.each([
    ['declined, never charged', { lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'not-charged', stripeMode: 'live' }],
    ['card failed', { lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'failed', stripeMode: 'live' }],
    ['closed unpaid', { lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'closed', stripeMode: 'live' }],
    ['pay-first, declined and refunded', { lane: 'glp1', state: 'declined' }],
    ['test-mode walkthrough', { lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'test' }],
    ['$2 test order', { lane: 'glp1', testOrder: true, state: 'script-written' }],
    ['patch order', { lane: 'push-patch', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'live' }],
  ])('still a first order after: %s', async (_n, e) => {
    history([e]);
    await call(GLP);
    expect(meta().q_amountCents).toBe('30000');
  });
  it('reads every page of the history', async () => {
    ddbSendMock.mockImplementation(async (c: any) => (c.constructor.name !== 'QueryCommand' ? {}
      : c.input.ExclusiveStartKey ? { Items: [{ lane: 'glp1', state: 'script-written' }] } : { Items: [], LastEvaluatedKey: { contactId: 'c', sk: 's' } }));
    await call(GLP);
    expect(meta().q_amountCents).toBe('35000');
  });
  it('history read failure: retryable 503, nothing written, no session', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ddbSendMock.mockRejectedValue(new Error('denied'));
    const r = await call(GLP);
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body).error).toMatch(/try again/i);
    expect(puts()).toHaveLength(0);
    expect(sessionCreateMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('after January 15: list price; history is read once, only for the free book', async () => {
    vi.setSystemTime(new Date('2027-01-16T06:00:00Z'));
    await call(GLP);
    expect(meta().q_amountCents).toBe('35000');
    expect(queries()).toHaveLength(1);
    expect(meta().q_freeBook).toBe('true');
  });
  it('free book: first GLP order in the window is flagged; the list-price offer and the book are independent', async () => {
    await call(GLP);
    expect(meta().q_freeBook).toBe('true');
  });
  it('free book: not flagged for a returning GLP patient', async () => {
    history([{ lane: 'glp1', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'live' }]);
    await call(GLP);
    expect(meta().q_freeBook).toBeUndefined();
  });
  it('free book: auto-ship first order is flagged (one history read)', async () => {
    await call(GLPA);
    expect(meta().q_freeBook).toBe('true');
    expect(queries()).toHaveLength(1);
  });
  it('free book: not flagged from Feb 1 06:00Z, flagged one second earlier; history not read after', async () => {
    vi.setSystemTime(new Date('2027-02-01T05:59:59Z'));
    await call(GLP);
    expect(meta().q_freeBook).toBe('true');
    sessionCreateMock.mockClear(); ddbSendMock.mockClear();
    vi.setSystemTime(new Date('2027-02-01T06:00:00Z'));
    await call(GLP);
    expect(meta().q_freeBook).toBeUndefined();
    expect(queries()).toHaveLength(0);
  });
  it('free book: a history read failure on auto-ship skips the book but still takes the order', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ddbSendMock.mockImplementation(async (c: any) => { if (c.constructor.name === 'QueryCommand') throw new Error('denied'); return {}; });
    const r = await call(GLPA);
    expect(r.statusCode).toBe(200);
    expect(meta().q_freeBook).toBeUndefined();
    spy.mockRestore();
  });
  it.each([
    ['ambassador', { partner: 'true', type: 'ambassador', clientDiscount: '0' }],
    ['HERITAGE', { partner: 'true', clientDiscount: '0' }],
    ['a partner with a patch discount', { partner: 'true' }],
  ])('ref gives credit only, the price stays the GLP offer price: %s', async (_n, m) => {
    promoListMock.mockResolvedValue({ data: [partnerRow(m)] });
    await call({ ...GLP, ref: 'heritage' });
    expect(meta()).toMatchObject({ partnerRef: 'HERITAGE', q_partnerRef: 'HERITAGE', q_amountCents: '30000', q_offerId: 'ny27-glp-50' });
    expect(meta().q_promotionCodeId).toBeUndefined();
    expect(promoListMock).toHaveBeenCalledTimes(1);
  });
  it('Stripe error in the partner lookup: retryable 503, nothing written', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    promoListMock.mockRejectedValue(new Error('stripe down'));
    const r = await call({ ...GLP, ref: 'ANN' });
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body).error).toMatch(/try again/i);
    expect(puts()).toHaveLength(0);
    expect(sessionCreateMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('v4 is recorded only when the page sends v4', async () => {
    await call({ ...GLP, consentVersion: 'consent-telehealth-glp1-v4' });
    expect(puts()[0].Item.consentVersion).toBe('consent-telehealth-glp1-v4');
  });
  it('the signed consent version is saved with the pending form, and only the one the page showed', async () => {
    await call({ ...GLP, consentVersion: 'consent-telehealth-glp1-v3' });
    expect(puts()[0].Item.consentVersion).toBe('consent-telehealth-glp1-v3');
  });
  it.each([undefined, 'consent-telehealth-glp1-v2', 'made-up', 3])('old or unknown page version %s is never recorded as v3 or v4', async (consentVersion) => {
    await call({ ...GLP, consentVersion });
    expect(puts()[0].Item.consentVersion).toBeUndefined();
  });
  it('503 when the Stripe price still differs from the GLP quote', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    priceRetrieveMock.mockResolvedValue({ unit_amount: 37500, product: 'prod_1' });
    expect((await call(GLP)).statusCode).toBe(503);
    expect(sessionCreateMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('400 on a short phone', async () => {
    const r = await call({ ...GLP, contact: { ...GLP.contact, phone: '12345' } });
    expect(r.statusCode).toBe(400);
    expect(ddbSendMock).not.toHaveBeenCalled();
  });
  it('switch off -> pay-first as today', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    await call(GLP);
    expect(sessionCreateMock.mock.calls[0][0].mode).toBe('payment');
  });
});
