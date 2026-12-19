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

import { handler } from './handler';

const SKU = 'push-patch-nad-motsc-ghk';
const call = async (b: any) => (await handler({
  rawPath: '/api/push-patch-intake', body: JSON.stringify(b), headers: {},
  requestContext: { http: { method: 'POST', path: '/api/push-patch-intake', sourceIp: '1.1.1.1' } },
} as any)) as any;
const quote = (extra: any = {}) => call({ quote: true, skuId: SKU, ...extra });
const row = (o: any = {}) => ({ id: 'promo_1', code: 'SAVE295', active: true, coupon: { id: 'co_1', valid: true, amount_off: 29500 }, ...o });
const AMB = { partner: 'true', type: 'ambassador', clientDiscount: '0' };
const HEALTH = {
  screening: { version: 'pp-screen-v2', answers: { seizures: false, pacemaker: false, pregnant: false, suitableArea: true, woundOrScar: false } },
  dob: '1984-03-09', sex: 'female', medications: [], allergies: [], conditions: [], consentName: 'Jane Q Doe', privacyAck: true,
};
const PREP = { email: 'jane@example.com', firstName: 'Jane', lastName: 'Doe', phone: '+15551234567' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-20T18:00:00Z'));
  process.env['STRIPE_MODE'] = 'live'; process.env['CHARGE_ON_APPROVAL_LANES'] = 'push-patch';
  ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
  sessionCreateMock.mockReset(); promoListMock.mockReset(); promoListMock.mockResolvedValue({ data: [] });
  priceRetrieveMock.mockReset(); priceRetrieveMock.mockResolvedValue({ unit_amount: 79500, product: 'prod_1' });
  getClientMock.mockReset(); walkMock.mockReset(); walkMock.mockResolvedValue(false);
});
afterEach(() => { vi.useRealTimers(); delete process.env['CHARGE_ON_APPROVAL_LANES']; });

describe('quote mode', () => {
  it('amount_off code: list, amount, discount and the typed code', async () => {
    promoListMock.mockResolvedValue({ data: [row()] });
    const r = await quote({ promoCode: 'SAVE295' });
    expect(r.statusCode).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ skuId: SKU, listCents: 79500, amountCents: 50000, discountCents: 29500, code: 'SAVE295' });
  });
  it('lower case and spaces are accepted', async () => {
    promoListMock.mockResolvedValue({ data: [row()] });
    const r = await quote({ promoCode: '  save295 ' });
    expect(JSON.parse(r.body)).toMatchObject({ amountCents: 50000, code: 'SAVE295' });
    expect(promoListMock.mock.calls[0][0].code).toBe('SAVE295');
  });
  it('percent code', async () => {
    promoListMock.mockResolvedValue({ data: [row({ code: 'TEN', coupon: { id: 'co_2', valid: true, percent_off: 10 } })] });
    expect(JSON.parse((await quote({ promoCode: 'TEN' })).body)).toMatchObject({ amountCents: 71550, discountCents: 7950 });
  });
  it('no code gives list price and no code key', async () => {
    const b = JSON.parse((await quote()).body);
    expect(b).toEqual({ skuId: SKU, listCents: 79500, amountCents: 79500, discountCents: 0 });
  });
  it('invalid code -> 400', async () => {
    const r = await quote({ promoCode: 'NOPE' });
    expect(r.statusCode).toBe(400);
    expect(JSON.parse(r.body)).toEqual({ error: "That code isn't valid for this order." });
  });
  it('ambassador ref in the offer window: $100 off, no code echoed, ref not echoed', async () => {
    promoListMock.mockResolvedValue({ data: [row({ id: 'promo_a', code: 'ANN', metadata: AMB })] });
    const r = await quote({ ref: 'ann' });
    expect(JSON.parse(r.body)).toEqual({ skuId: SKU, listCents: 79500, amountCents: 69500, discountCents: 10000 });
    expect(r.body).not.toMatch(/ANN/i);
  });
  it('auto-ship: $100 off, renewal price returned, same on any date', async () => {
    const b = JSON.parse((await quote({ autoShip: true })).body);
    expect(b).toEqual({ skuId: SKU, listCents: 79500, amountCents: 69500, discountCents: 10000, renewalCents: 69500 });
    vi.setSystemTime(new Date('2027-03-01T00:00:00Z'));
    expect(JSON.parse((await quote({ autoShip: true })).body).amountCents).toBe(69500);
  });
  it('auto-ship + ambassador ref is still $100 (not $200), ref not echoed', async () => {
    promoListMock.mockResolvedValue({ data: [row({ id: 'promo_a', code: 'ANN', metadata: AMB })] });
    const r = await quote({ autoShip: true, ref: 'ann' });
    expect(JSON.parse(r.body).amountCents).toBe(69500);
    expect(r.body).not.toMatch(/ANN/i);
  });
  it('auto-ship + typed code: 400; auto-ship + non-ambassador partner: 400', async () => {
    const a = await quote({ autoShip: true, promoCode: 'SAVE295' });
    expect([a.statusCode, JSON.parse(a.body).error]).toEqual([400, "Codes can't be combined with auto-ship."]);
    promoListMock.mockResolvedValue({ data: [row({ id: 'promo_h', code: 'HERITAGE', metadata: { partner: 'true', clientDiscount: '0' } })] });
    expect((await quote({ autoShip: true, ref: 'heritage' })).statusCode).toBe(400);
  });
  it('without autoShip nothing changes: no renewalCents', async () => {
    expect(JSON.parse((await quote()).body)).not.toHaveProperty('renewalCents');
  });
  it('unknown ref gives list price', async () => {
    expect(JSON.parse((await quote({ ref: 'ZZZ' })).body)).toMatchObject({ amountCents: 79500, discountCents: 0 });
  });
  it('typed code wins over ref and does not stack', async () => {
    promoListMock.mockImplementation(async ({ code }: any) => ({ data: [code === 'ANN' ? row({ id: 'promo_a', code: 'ANN', metadata: AMB }) : row()] }));
    const b = JSON.parse((await quote({ promoCode: 'SAVE295', ref: 'ANN' })).body);
    expect(b).toMatchObject({ amountCents: 50000, discountCents: 29500, code: 'SAVE295' });
  });
  it('GLP and unknown/missing skus -> 400 unknown product', async () => {
    for (const skuId of ['glp1-sema', 'nope', undefined]) {
      const r = await call({ quote: true, skuId });
      expect(r.statusCode).toBe(400);
      expect(JSON.parse(r.body)).toEqual({ error: 'unknown product' });
    }
  });
  it('bad w -> 410', async () => {
    const r = await quote({ w: 'bad' });
    expect(r.statusCode).toBe(410);
    expect(JSON.parse(r.body).error).toMatch(/expired/);
  });
  it('flow not charge-on-approval -> 503', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    expect((await quote()).statusCode).toBe(503);
  });
  it('Stripe error on partner lookup -> 503', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    promoListMock.mockRejectedValue(new Error('boom'));
    const r = await quote({ ref: 'ANN' });
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body).error).toMatch(/could not confirm your link/);
    spy.mockRestore();
  });
  it('price mismatch -> 503', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    priceRetrieveMock.mockResolvedValue({ unit_amount: 1, product: 'prod_1' });
    const r = await quote();
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body)).toEqual({ error: 'Pricing is being updated. Please try again shortly.' });
    spy.mockRestore();
  });
  it('writes nothing, creates no session, logs no code or ref', async () => {
    const logs = [vi.spyOn(console, 'log'), vi.spyOn(console, 'info'), vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')].map((s) => s.mockImplementation(() => {}));
    promoListMock.mockResolvedValue({ data: [row()] });
    await quote({ promoCode: 'SAVE295', ref: 'ANN' });
    await quote({ promoCode: 'NOPE' });
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
    expect(JSON.stringify(logs.map((s) => s.mock.calls))).not.toMatch(/SAVE295|ANN|NOPE/);
    logs.forEach((s) => s.mockRestore());
  });
  it('quote and a real order agree on amountCents for the same input', async () => {
    promoListMock.mockResolvedValue({ data: [row()] });
    const q = JSON.parse((await quote({ promoCode: 'SAVE295' })).body);
    sessionCreateMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/setup/x' });
    const r = await handler({ rawPath: '/api/push-patch-pre-intake', body: JSON.stringify({ ...PREP, ...HEALTH, skuId: SKU, promoCode: 'SAVE295' }), headers: {},
      requestContext: { http: { method: 'POST', path: '/api/push-patch-pre-intake', sourceIp: '1.1.1.1' } } } as any) as any;
    expect(r.statusCode).toBe(200);
    expect(sessionCreateMock.mock.calls[0][0].metadata).toMatchObject({ q_amountCents: String(q.amountCents), q_listCents: String(q.listCents) });
  });
  it('a body without quote:true reaches the old path', async () => {
    const r = await call({ skuId: SKU });
    expect(r.statusCode).toBe(400); // validateBody: sessionId required
    expect(JSON.parse(r.body).error).not.toBe('unknown product');
  });
});
