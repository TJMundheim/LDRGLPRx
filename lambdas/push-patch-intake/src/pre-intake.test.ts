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
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: vi.fn(async () => ({ checkout: { sessions: { create: sessionCreateMock } }, promotionCodes: { list: promoListMock } })),
}));
const upsertContactMock = vi.fn();
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: (...a: any[]) => upsertContactMock(...a) }));
const testPriceMock = vi.fn();
let noPrice = false;
vi.mock('@my4mlife/push-patch-checkout', async (orig) => {
  const real = await orig<typeof import('@my4mlife/push-patch-checkout')>();
  return {
    ...real,
    resolveTestPrice: (...a: any[]) => testPriceMock(...a),
    buildPushPatchSessionParams: (i: any) => (noPrice ? null : real.buildPushPatchSessionParams(i)),
  };
});

import { deriveContactId } from '@my4mlife/contact-id';
import { handler } from './handler';

const NOW = '2026-10-16T15:00:00.000Z';
const EMAIL = 'jane@example.com';
const CONTACT = deriveContactId(EMAIL);
const BODY = {
  email: 'Jane@Example.com', firstName: 'Jane', lastName: 'Doe', skuId: 'push-patch-nad-ghk',
  screening: { version: 'pp-screen-v2', answers: { seizures: false, pacemaker: false, pregnant: false, suitableArea: true, woundOrScar: false } },
  dob: '1984-03-09', sex: 'female', phone: '+15551234567', medications: ['metformin'], allergies: [], conditions: ['hypothyroidism'],
  consentName: 'Jane Q Doe', privacyAck: true,
};
const evt = (body: unknown, method = 'POST') => ({
  rawPath: '/api/push-patch-pre-intake',
  body: typeof body === 'string' ? body : JSON.stringify(body),
  headers: { 'user-agent': 'TestBrowser/1.0' },
  requestContext: { http: { method, path: '/api/push-patch-pre-intake', sourceIp: '203.0.113.7' } },
}) as any;
const call = async (b: unknown = BODY) => (await handler(evt(b))) as any;
const puts = () => ddbSendMock.mock.calls.map((c) => c[0].input).filter((i) => i.Item);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  process.env['STRIPE_MODE'] = 'live';
  ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
  upsertContactMock.mockReset(); upsertContactMock.mockResolvedValue(undefined);
  sessionCreateMock.mockReset(); sessionCreateMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x', id: 'cs_1' });
  testPriceMock.mockReset(); testPriceMock.mockResolvedValue(null);
  promoListMock.mockReset(); promoListMock.mockResolvedValue({ data: [] });
  noPrice = false;
});
afterEach(() => vi.useRealTimers());

describe('POST /api/push-patch-pre-intake: 400/403/503', () => {
  it.each(['email', 'firstName', 'lastName', 'skuId', 'screening', 'dob', 'sex', 'phone', 'medications', 'allergies', 'conditions', 'consentName', 'privacyAck'])(
    '400 when %s is missing, before any write or Stripe call', async (k) => {
      const b: any = { ...BODY }; delete b[k];
      const r = await call(b);
      expect(r.statusCode).toBe(400);
      expect(ddbSendMock).not.toHaveBeenCalled();
      expect(sessionCreateMock).not.toHaveBeenCalled();
    });

  it('400 on invalid JSON and missing body', async () => {
    expect((await call('{bad')).statusCode).toBe(400);
    expect(((await handler({ headers: {}, requestContext: { http: { method: 'POST' } } } as any)) as any).statusCode).toBe(400);
  });

  it('403 on a screening knockout, nothing written', async () => {
    const r = await call({ ...BODY, screening: { ...BODY.screening, answers: { ...BODY.screening.answers, pacemaker: true } } });
    expect(r.statusCode).toBe(403);
    expect(ddbSendMock).not.toHaveBeenCalled();
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });

  it('400 when screening answers are incomplete', async () => {
    expect((await call({ ...BODY, screening: { version: 'pp-screen-v2', answers: {} } })).statusCode).toBe(400);
  });

  it('503 when the blend has no price for the mode, nothing written', async () => {
    noPrice = true;
    const r = await call();
    expect(r.statusCode).toBe(503);
    expect(ddbSendMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/push-patch-pre-intake: success', () => {
  it('returns 200 { url } from the Stripe session', async () => {
    const r = await call();
    expect(r.statusCode).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ url: 'https://checkout.stripe.com/c/pay/x' });
  });

  it('stores the pending item under the derived contactId with a 30-day ttl and the signing context', async () => {
    await call();
    const item = puts().find((i) => String(i.Item.sk).startsWith('pending-intake#')).Item;
    expect(item).toMatchObject({
      contactId: CONTACT, email: EMAIL, firstName: 'Jane', lastName: 'Doe', skuId: 'push-patch-nad-ghk',
      dob: '1984-03-09', sex: 'female', phone: '+15551234567', medications: ['metformin'], conditions: ['hypothyroidism'],
      consentName: 'Jane Q Doe', signedAt: NOW, ip: '203.0.113.7', userAgent: 'TestBrowser/1.0',
    });
    expect(item.ttl).toBe(Math.floor(Date.parse(NOW) / 1000) + 30 * 86400);
    expect(item.sk).toBe(`pending-intake#${item.intakeId}`);
  });

  it('creates the Stripe session with email prefilled and metadata intakeId + contactId + screen_*', async () => {
    await call();
    const item = puts()[0].Item;
    const p = sessionCreateMock.mock.calls[0][0];
    expect(p.customer_email).toBe(EMAIL);
    expect(p.metadata).toMatchObject({ intakeId: item.intakeId, contactId: CONTACT, skuIds: 'push-patch-nad-ghk', screen_v: 'pp-screen-v2', screen_area: 'yes' });
    expect(p.phone_number_collection).toBeUndefined();
  });

  it('writes the pending item before creating the Stripe session', async () => {
    const order: string[] = [];
    ddbSendMock.mockImplementation(async () => { order.push('put'); return {}; });
    sessionCreateMock.mockImplementation(async () => { order.push('stripe'); return { url: 'u' }; });
    await call();
    expect(order.indexOf('put')).toBeLessThan(order.indexOf('stripe'));
  });

  it('uses the $2 test price when the token resolves', async () => {
    testPriceMock.mockResolvedValue({ currency: 'usd', unit_amount: 200, product_data: { name: 'x' } });
    await call({ ...BODY, testToken: 'tok' });
    expect(testPriceMock).toHaveBeenCalledWith('push-patch-nad-ghk', 'tok');
    const p = sessionCreateMock.mock.calls[0][0];
    expect(p.line_items[0].price_data.unit_amount).toBe(200);
    expect(p.metadata.test_price).toBe('true');
  });

  it('upserts the Contact (push-patch-form, lead) with email/name/real phone only', async () => {
    await call();
    expect(upsertContactMock).toHaveBeenCalledTimes(1);
    const input = upsertContactMock.mock.calls[0][1];
    expect(input).toMatchObject({ email: EMAIL, firstName: 'Jane', lastName: 'Doe', phone: '+15551234567', source: 'push-patch-form', stage: 'lead' });
    expect(JSON.stringify(input)).not.toMatch(/1984|female|metformin|hypothyroidism|203\.0|pp-screen/);
  });

  it('omits a placeholder phone from the Contact', async () => {
    await call({ ...BODY, phone: '+10000000000' });
    expect(upsertContactMock.mock.calls[0][1]).not.toHaveProperty('phone');
  });

  it('a Contact upsert failure does not fail the request', async () => {
    upsertContactMock.mockRejectedValue(new Error('down'));
    expect((await call()).statusCode).toBe(200);
  });
});

describe('POST /api/push-patch-pre-intake: partner ref', () => {
  const partner = (over: any = {}) => ({ data: [{ id: 'promo_p1', code: 'GLOWSPA', active: true, metadata: { partner: 'true' }, ...over }] });
  const params = () => sessionCreateMock.mock.calls[0][0];

  it('applies a partner code from ref (trimmed, uppercased) as discounts, with partnerRef metadata', async () => {
    promoListMock.mockResolvedValue(partner());
    expect((await call({ ...BODY, ref: ' glowspa ' })).statusCode).toBe(200);
    expect(promoListMock).toHaveBeenCalledWith({ code: 'GLOWSPA', active: true, limit: 1 });
    expect(params().discounts).toEqual([{ promotion_code: 'promo_p1' }]);
    expect(params()).not.toHaveProperty('allow_promotion_codes');
    expect(params().metadata.partnerRef).toBe('GLOWSPA');
  });

  it('a clientDiscount 0 partner (HERITAGE) yields partnerRef only: no discounts, no code box even with promo codes on', async () => {
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      promoListMock.mockResolvedValue(partner({ code: 'HERITAGE', metadata: { partner: 'true', clientDiscount: '0', commission: '200' } }));
      expect((await call({ ...BODY, ref: 'heritage' })).statusCode).toBe(200);
      expect(params()).not.toHaveProperty('discounts');
      expect(params()).not.toHaveProperty('allow_promotion_codes');
      expect(params().metadata.partnerRef).toBe('HERITAGE');
    } finally { delete process.env['STRIPE_PROMO_CODES']; }
  });

  it.each(['50', '100', undefined])('a partner with clientDiscount %s still applies its promotion code', async (cd) => {
    promoListMock.mockResolvedValue(partner(cd === undefined ? {} : { metadata: { partner: 'true', clientDiscount: cd } }));
    await call({ ...BODY, ref: 'GLOWSPA' });
    expect(params().discounts).toEqual([{ promotion_code: 'promo_p1' }]);
    expect(params().metadata.partnerRef).toBe('GLOWSPA');
  });

  it('ignores a non-partner code (OCT2026) even if it exists', async () => {
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      promoListMock.mockResolvedValue(partner({ code: 'OCT2026', metadata: {} }));
      await call({ ...BODY, ref: 'OCT2026' });
      expect(params()).not.toHaveProperty('discounts');
      expect(params().allow_promotion_codes).toBe(true);
      expect(params().metadata).not.toHaveProperty('partnerRef');
    } finally { delete process.env['STRIPE_PROMO_CODES']; }
  });

  it('no match, bad format, non-string: no lookup or no discount, still 200', async () => {
    expect((await call({ ...BODY, ref: 'NOPE' })).statusCode).toBe(200);
    expect(params()).not.toHaveProperty('discounts');
    promoListMock.mockClear();
    for (const ref of ['a', 'has space', 'x'.repeat(31), 'bad!code', 42, {}, '']) {
      expect((await call({ ...BODY, ref })).statusCode).toBe(200);
    }
    expect(promoListMock).not.toHaveBeenCalled();
  });

  it('a lookup error is a retryable 503: nothing saved, no checkout at the wrong price', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    promoListMock.mockRejectedValue(new Error('stripe down'));
    const r = await call({ ...BODY, ref: 'GLOWSPA' });
    expect(r.statusCode).toBe(503);
    expect(JSON.parse(r.body).error).toMatch(/try again/i);
    expect(sessionCreateMock).not.toHaveBeenCalled();
    expect(ddbSendMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('does not store ref in the pending intake item', async () => {
    promoListMock.mockResolvedValue(partner());
    await call({ ...BODY, ref: 'GLOWSPA' });
    expect(JSON.stringify(puts())).not.toMatch(/GLOWSPA/);
  });
});

describe('POST /api/push-patch-pre-intake: first-touch src', () => {
  const SRC = { v: 1, at: NOW, landing: '/go/push-patch', ref: 'l.facebook.com', utm_source: 'fb', click: 'fb', fbclid: 'SECRET' };
  const params = () => sessionCreateMock.mock.calls[0][0];
  it('merges src_* into session metadata without clobbering and passes firstTouch to the contact', async () => {
    const r = await call({ ...BODY, src: SRC });
    expect(r.statusCode).toBe(200);
    expect(params().metadata).toMatchObject({
      intakeId: expect.any(String), contactId: CONTACT, skuIds: 'push-patch-nad-ghk', screen_v: 'pp-screen-v2',
      src_ref: 'l.facebook.com', src_landing: '/go/push-patch', src_utm: 'fb', src_click: 'fb', src_at: NOW,
    });
    const arg = upsertContactMock.mock.calls[0][1];
    expect(arg.firstTouch).toMatchObject({ ref: 'l.facebook.com', click: 'fb' });
    expect(JSON.stringify(arg.firstTouch)).not.toContain('SECRET');
    expect(JSON.stringify(puts())).not.toContain('SECRET');
  });
  it('keeps partner discounts and partnerRef alongside src_*', async () => {
    promoListMock.mockResolvedValue({ data: [{ id: 'promo_p1', code: 'GLOWSPA', active: true, metadata: { partner: 'true' } }] });
    await call({ ...BODY, ref: 'glowspa', src: SRC });
    expect(params().discounts).toEqual([{ promotion_code: 'promo_p1' }]);
    expect(params().metadata).toMatchObject({ partnerRef: 'GLOWSPA', src_ref: 'l.facebook.com' });
  });
  it('malformed src is ignored and the order proceeds', async () => {
    const r = await call({ ...BODY, src: { ref: 'https://evil.com/?a=1', landing: 'x' } });
    expect(r.statusCode).toBe(200);
    expect(params().metadata.src_ref).toBeUndefined();
    expect(upsertContactMock.mock.calls[0][1].firstTouch).toBeUndefined();
  });
  it('no src: no src_* metadata', async () => {
    await call();
    expect(Object.keys(params().metadata).filter((k) => k.startsWith('src_'))).toEqual([]);
  });
});

describe('POST /api/push-patch-pre-intake: heard', () => {
  const params = () => sessionCreateMock.mock.calls[0][0];
  it('puts heard_how/referred_by in session metadata, keeps existing keys, and gives the contact heardFrom', async () => {
    const r = await call({ ...BODY, heard: { how: 'friend', who: ' Sam  Lee ' } });
    expect(r.statusCode).toBe(200);
    expect(params().metadata).toMatchObject({ contactId: CONTACT, skuIds: 'push-patch-nad-ghk', heard_how: 'friend', referred_by: 'Sam Lee' });
    expect(upsertContactMock.mock.calls[0][1].heardFrom).toEqual({ how: 'friend', who: 'Sam Lee' });
    expect(JSON.stringify(puts())).not.toContain('Sam Lee');
  });
  it('junk heard is ignored and the order proceeds', async () => {
    const r = await call({ ...BODY, heard: { how: 'tv', who: '<>' } });
    expect(r.statusCode).toBe(200);
    expect(params().metadata.heard_how).toBeUndefined();
    expect(params().metadata.referred_by).toBeUndefined();
    expect(upsertContactMock.mock.calls[0][1].heardFrom).toBeUndefined();
  });
  it('no heard: no keys', async () => {
    await call();
    expect(params().metadata).not.toHaveProperty('heard_how');
    expect(params().metadata).not.toHaveProperty('referred_by');
  });
});

describe('POST /api/push-patch-pre-intake: failures', () => {
  it('500 when the pending put fails, with no Stripe session', async () => {
    ddbSendMock.mockRejectedValue(new Error('ddb down'));
    const r = await call();
    expect(r.statusCode).toBe(500);
    expect(sessionCreateMock).not.toHaveBeenCalled();
  });

  it('500 when Stripe fails, and the error text carries no PHI', async () => {
    sessionCreateMock.mockRejectedValue(new Error('stripe down'));
    const r = await call();
    expect(r.statusCode).toBe(500);
    expect(r.body).not.toMatch(/Jane|1984|metformin/);
  });
});
