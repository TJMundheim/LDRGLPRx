import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ddbSendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSendMock(...a) }) },
  GetCommand: class GetCommand { input: any; constructor(input: any) { this.input = input; } },
  PutCommand: class PutCommand { input: any; constructor(input: any) { this.input = input; } },
  UpdateCommand: class UpdateCommand { input: any; constructor(input: any) { this.input = input; } },
  DeleteCommand: class DeleteCommand { input: any; constructor(input: any) { this.input = input; } },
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
    buildOrderQuote: (i: any) => (i.lane === 'glp1'
      ? { lane: 'glp1', skuId: i.skuId, mode: i.mode, priceId: 'price_glp', listCents: 37500, amountCents: 37500, autoShip: !!i.autoShip }
      : real.buildOrderQuote(i)),
    buildApprovalSessionParams: (q: any, i: any) => (q.lane === 'glp1' ? { mode: 'setup', metadata: { lane: 'glp1', phone: i.phone } } : real.buildApprovalSessionParams(q, i)),
    buildLaneSessionParams: (i: any) => ({ mode: 'payment', metadata: { lane: 'glp1', skuIds: i.skuId } }),
  };
});

import * as checkout from '@my4mlife/push-patch-checkout';
import { deriveContactId } from '@my4mlife/contact-id';
import { handler } from './handler';

const EMAIL = 'jane@example.com';
const BODY: any = {
  email: 'Jane@Example.com', firstName: 'Jane', lastName: 'Doe', skuId: 'push-patch-nad-ghk',
  screening: { version: 'pp-screen-v2', answers: { seizures: false, pacemaker: false, pregnant: false, suitableArea: true, woundOrScar: false } },
  dob: '1984-03-09', sex: 'female', phone: '+15551234567', medications: [], allergies: [], conditions: [],
  consentName: 'Jane Q Doe', privacyAck: true,
};
const KO = ['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder'];
const GLP: any = {
  lane: 'glp1', skuId: 'glp1-tirzep', autoShip: true,
  screening: { version: 'glp1-screen-v1', answers: Object.fromEntries(KO.map((k) => [k, false])) },
  health: { dob: '1980-05-02', sex: 'female', heightFt: 5, heightIn: 6, weightLb: 200, conditions: [], safetyHistory: [], priorGlp1: 'never', interactingMeds: [], otherMeds: 'none', allergies: 'none' },
  signature: { typedName: 'Jane Q Doe' }, contact: { firstName: 'Jane', lastName: 'Doe', email: EMAIL, phone: '+15551234567' },
};
const call = async (b: any = BODY) => (await handler({
  rawPath: '/api/push-patch-pre-intake', body: JSON.stringify(b), headers: {},
  requestContext: { http: { method: 'POST', path: '/api/push-patch-pre-intake', sourceIp: '1.1.1.1' } },
} as any)) as any;
const puts = () => ddbSendMock.mock.calls.map((c) => c[0].input).filter((i) => i.Item);
const partnerRow = (meta: any) => ({ id: 'promo_h', code: 'HERITAGE', active: true, metadata: meta, coupon: { id: 'co_h', valid: true, amount_off: 5000 } });

beforeEach(() => {
  process.env['STRIPE_MODE'] = 'live';
  delete process.env['CHARGE_ON_APPROVAL_LANES'];
  ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
  sessionCreateMock.mockReset(); sessionCreateMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/setup/x' });
  promoListMock.mockReset(); promoListMock.mockResolvedValue({ data: [] });
  priceRetrieveMock.mockReset(); priceRetrieveMock.mockImplementation(async (id: string) => ({ unit_amount: id === 'price_glp' ? 37500 : 70000, product: 'prod_1' }));
  getClientMock.mockReset(); walkMock.mockReset(); walkMock.mockResolvedValue(false);
});
afterEach(() => { delete process.env['CHARGE_ON_APPROVAL_LANES']; });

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

describe('charge-on-approval (glp1)', () => {
  beforeEach(() => { process.env['CHARGE_ON_APPROVAL_LANES'] = 'glp1'; });
  it('setup session, no promo or partner lookup', async () => {
    const r = await call({ ...GLP, promoCode: 'SAVE50', ref: 'HERITAGE' });
    expect(r.statusCode).toBe(200);
    expect(sessionCreateMock.mock.calls[0][0].mode).toBe('setup');
    expect(promoListMock).not.toHaveBeenCalled();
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
