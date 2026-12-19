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
const lambdaSendMock = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class LambdaClient { constructor(_: any) {} send = (...a: any[]) => lambdaSendMock(...a); },
  InvokeCommand: class InvokeCommand { input: any; constructor(input: any) { this.input = input; } },
}));
const ssmSendMock = vi.fn();
vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: class SSMClient { constructor(_: any) {} send = (...a: any[]) => ssmSendMock(...a); },
  GetParameterCommand: class GetParameterCommand { input: any; constructor(input: any) { this.input = input; } },
}));
const sessionRetrieveMock = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: vi.fn(async () => ({ checkout: { sessions: { retrieve: sessionRetrieveMock } } })),
}));
const upsertContactMock = vi.fn();
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: (...a: any[]) => upsertContactMock(...a) }));

import { deriveContactId } from '@my4mlife/contact-id';
import { CONSENT_NPP_V1 } from '@my4mlife/patient-record';
import { handler } from './handler';
import { savedCardSession } from './http';

const NOW = '2026-10-16T15:00:00.000Z';
const SIGNED_AT = '2026-10-16T14:50:00.000Z';
const PROVIDER = 'provider@example.com';
const SESSION_ID = 'cs_test_fin';
const INTAKE_ID = 'int-1';
const SKU = 'push-patch-nad-ghk';
const EMAIL = 'jane@example.com';
const CONTACT = deriveContactId(EMAIL);
const PENDING_SK = `pending-intake#${INTAKE_ID}`;
const ENC_SK = `encounter#pp-${SESSION_ID}`;

const SESSION_PAID = {
  id: SESSION_ID, payment_status: 'paid', payment_intent: 'pi_1', amount_total: 14900, currency: 'usd',
  metadata: {
    skuIds: SKU, contactId: CONTACT, intakeId: INTAKE_ID,
    screen_v: 'pp-screen-v2', screen_at: '2026-10-16T14:00:00.000Z', screen_denied: 'seizures,pacemaker,pregnant',
    screen_placement: 'woundOrScar:no', screen_area: 'yes',
  },
  customer_details: { email: 'Jane@Example.com', name: 'Card Holder', phone: '+15559990000' },
  shipping_details: { name: 'Jane Doe', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } },
};
const QUOTE_META = { q_lane: 'push-patch', q_skuId: SKU, q_mode: 'test', q_priceId: 'price_1', q_listCents: '70000', q_amountCents: '45000', q_autoShip: 'false' };
const SETUP: any = {
  id: SESSION_ID, mode: 'setup', status: 'complete', livemode: false, payment_status: 'no_payment_required', customer: 'cus_1',
  setup_intent: { status: 'succeeded', payment_method: 'pm_1' },
  metadata: { kind: 'approval-order', paymentFlow: 'charge-on-approval', skuIds: SKU, contactId: CONTACT, intakeId: INTAKE_ID, phone: '+15557776666', walkthrough: 'true', ...QUOTE_META },
  customer_details: { email: 'Jane@Example.com', name: 'Card Holder' },
  shipping_details: { name: 'Jane Doe', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } },
};
const PENDING = {
  contactId: CONTACT, sk: PENDING_SK, intakeId: INTAKE_ID, email: EMAIL, firstName: 'Jane', lastName: 'Doe', skuId: SKU,
  dob: '1984-03-09', sex: 'female', phone: '+15551234567', medications: ['metformin'], allergies: [], conditions: ['hypothyroidism'],
  consentName: 'Jane Q Doe', signedAt: SIGNED_AT, ip: '203.0.113.7', userAgent: 'TestBrowser/1.0',
  ttl: Math.floor(Date.parse(NOW) / 1000) + 86400,
};

let pending: any;
let encounter: any;
const ev = (o: any = { mode: 'finalize', sessionId: SESSION_ID, intakeId: INTAKE_ID }) => o as any;
const finalize = async (e?: any) => (await handler(ev(e))) as any;
const run = finalize;
const inputs = () => ddbSendMock.mock.calls.map((c) => c[0].input);
const pendingDeletes = () => ddbSendMock.mock.calls.filter((c) => c[0].constructor.name === 'DeleteCommand' && c[0].input.Key.sk === PENDING_SK);
const skOf = (i: any) => i.Key?.sk ?? i.Item?.sk;
const fn = (c: any[]) => c[0].input.FunctionName as string;
const payload = (c: any[]) => JSON.parse(Buffer.from(c[0].input.Payload).toString('utf8'));
const packets = () => lambdaSendMock.mock.calls.filter((c) => fn(c).includes('export-clinical-packet'));
const emails = () => lambdaSendMock.mock.calls.filter((c) => fn(c).includes('email-sender'));
const providerEmails = () => emails().filter((c) => payload(c).to === PROVIDER);
const copyEmails = () => emails().filter((c) => payload(c).to === EMAIL);
const conditional = () => Object.assign(new Error('c'), { name: 'ConditionalCheckFailedException' });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  pending = PENDING; encounter = undefined;
  ddbSendMock.mockReset();
  ddbSendMock.mockImplementation(async (cmd: any) => {
    const i = cmd.input;
    if (cmd.constructor.name === 'GetCommand') {
      if (i.Key.sk === PENDING_SK) return { Item: pending };
      if (i.Key.sk === ENC_SK) return { Item: encounter };
    }
    return {};
  });
  upsertContactMock.mockReset(); upsertContactMock.mockResolvedValue(undefined);
  sessionRetrieveMock.mockReset(); sessionRetrieveMock.mockResolvedValue(SETUP);
  ssmSendMock.mockReset();
  ssmSendMock.mockImplementation(async (cmd: any) => ({ Parameter: { Value: cmd.input.Name.endsWith('provider/email') ? PROVIDER : cmd.input.Name.endsWith('provider/test-email') ? 'tj@example.com' : 'secret' } }));
  lambdaSendMock.mockReset();
  lambdaSendMock.mockImplementation(async (cmd: any) =>
    cmd.input.FunctionName.includes('export-clinical-packet') ? { Payload: Buffer.from(JSON.stringify({ ok: true, summaryUrl: 'https://s3/p' })) } : {});
});
afterEach(() => vi.useRealTimers());


const encPut = () => inputs().find((i) => i.Item && skOf(i) === ENC_SK);

describe('savedCardSession', () => {
  it('returns session, sku, quote, customer and payment method for a valid setup session and expands setup_intent', async () => {
    const r = await savedCardSession(SESSION_ID, 'test');
    expect(sessionRetrieveMock).toHaveBeenCalledWith(SESSION_ID, { expand: ['setup_intent'] });
    expect(r).toMatchObject({ sku: SKU, customerId: 'cus_1', paymentMethodId: 'pm_1', quote: { amountCents: 45000, mode: 'test' } });
  });
  it.each([
    ['payment mode', { mode: 'payment' }], ['incomplete', { status: 'open' }],
    ['wrong kind', { metadata: { ...SETUP.metadata, kind: 'x' } }],
    ['no quote', { metadata: { ...SETUP.metadata, q_lane: undefined } }],
    ['setup intent not succeeded', { setup_intent: { status: 'requires_action', payment_method: 'pm_1' } }],
    ['no payment method', { setup_intent: { status: 'succeeded', payment_method: null } }],
  ])('null for %s', async (_n, patch) => {
    sessionRetrieveMock.mockResolvedValue({ ...SETUP, ...patch });
    expect(await savedCardSession(SESSION_ID, 'test')).toBeNull();
  });
});

describe('finalize: charge-on-approval flow', () => {
  it('stores approval fields on the encounter, ok, and uses v2 consent key', async () => {
    expect(await finalize({ mode: 'finalize', sessionId: SESSION_ID, intakeId: INTAKE_ID, stripeMode: 'test' })).toEqual({ result: 'ok' });
    expect(encPut().Item).toMatchObject({
      paymentFlow: 'charge-on-approval', chargeStatus: 'awaiting-approval', stripeMode: 'test', stripeCustomerId: 'cus_1',
      paymentMethodId: 'pm_1', walkthrough: true, quote: { amountCents: 45000, priceId: 'price_1' }, amountCents: 45000,
      shipTo: { line1: '1 Main St', state: 'TX' },
    });
    const keys = inputs().flatMap((i) => Object.values(i.ExpressionAttributeNames ?? {}));
    expect(keys).toContain('consent-telehealth-push-patch-v2');
    expect(keys).not.toContain('consent-telehealth-push-patch-v1');
  });
  it('phone comes from session metadata', async () => {
    await run();
    const values = inputs().flatMap((i) => Object.values(i.ExpressionAttributeValues ?? {}));
    expect(values).toContain('+15557776666');
  });
  it('no walkthrough flag unless metadata says so', async () => {
    sessionRetrieveMock.mockResolvedValue({ ...SETUP, metadata: { ...SETUP.metadata, walkthrough: undefined } });
    await run();
    expect(encPut().Item.walkthrough).toBeUndefined();
  });
  it('reads shipping from collected_information when shipping_details is absent', async () => {
    const { shipping_details, ...rest } = SETUP;
    sessionRetrieveMock.mockResolvedValue({ ...rest, collected_information: { shipping_details } });
    expect(await run()).toEqual({ result: 'ok' });
    expect(encPut().Item.shipTo.city).toBe('Austin');
  });
  it('test mode: physician email goes to the test address with a [TEST] subject', async () => {
    await run();
    const e = emails().find((c) => payload(c).subject.includes('Provider review'))!;
    expect(payload(e).to).toBe('tj@example.com');
    expect(payload(e).subject.startsWith('[TEST] ')).toBe(true);
  });
  it('physician email carries the Auto-ship line only for an auto-ship quote', async () => {
    sessionRetrieveMock.mockResolvedValue({ ...SETUP, metadata: { ...SETUP.metadata, q_autoShip: 'true' } });
    await run();
    const p = payload(emails().find((c) => payload(c).subject.includes('Provider review'))!);
    expect(p.text).toContain('Auto-ship: yes. A new set is charged and shipped every 6 weeks; the refills you authorize are the number of later sets.');
    expect(p.html).toContain('Auto-ship: yes.');
  });
  it('physician email has no Auto-ship line for one set', async () => {
    await run();
    const p = payload(emails().find((c) => payload(c).subject.includes('Provider review'))!);
    expect(p.text).not.toContain('Auto-ship'); expect(p.html).not.toContain('Auto-ship');
  });
  it('live mode: physician email unchanged', async () => {
    sessionRetrieveMock.mockResolvedValue({ ...SETUP, livemode: true, metadata: { ...SETUP.metadata, q_mode: 'live' } });
    await run();
    expect(providerEmails()).toHaveLength(1);
    expect(payload(providerEmails()[0]).subject.startsWith('[TEST]')).toBe(false);
  });
  it('replay is already; unknown session throws', async () => {
    encounter = { sk: ENC_SK };
    expect(await run()).toEqual({ result: 'already' });
    sessionRetrieveMock.mockResolvedValue({ ...SETUP, mode: 'payment' });
    await expect(run()).rejects.toThrow('payment not found');
  });
  it('legacy paid session still takes the paid path with legacy consent key and no approval fields', async () => {
    sessionRetrieveMock.mockResolvedValue(SESSION_PAID);
    expect(await run()).toEqual({ result: 'ok' });
    expect(encPut().Item.paymentFlow).toBeUndefined();
    expect(inputs().flatMap((i) => Object.values(i.ExpressionAttributeNames ?? {}))).toContain('consent-telehealth-push-patch-v1');
  });
});

describe('finalize: GLP-1 test mode email', () => {
  it('glp1 review also goes to the test address with [TEST] prefix', async () => {
    const { sendGlp1Review } = await import('./provider-email-glp1');
    await sendGlp1Review({ contactId: CONTACT, encounterId: 'e', patientName: 'Jane Doe', sku: 'x', autoShip: false, denied: [], packetUrl: 'u', consentLine: 'c', testMode: true,
      health: { sex: 'female', heightFt: 5, heightIn: 4, weightLb: 200, conditions: [], safetyHistory: [], priorGlp1: 'no', interactingMeds: [], otherMeds: 'none', allergies: 'none' } as any });
    const e = emails()[0];
    expect(payload(e).to).toBe('tj@example.com');
    expect(payload(e).subject.startsWith('[TEST] ')).toBe(true);
  });
});
