import { describe, it, expect, beforeEach, vi } from 'vitest';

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
const retrieveMock = vi.fn();
const getClientMock = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: (...a: any[]) => { getClientMock(...a); return Promise.resolve({ checkout: { sessions: { retrieve: retrieveMock } } }); },
}));
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: vi.fn() }));
const finalizeMock = vi.fn();
vi.mock('./finalize', () => ({ finalize: (...a: any[]) => finalizeMock(...a) }));

import { handler } from './handler';

const SETUP = {
  id: 'cs_test_setup1', mode: 'setup', status: 'complete', customer: 'cus_1',
  setup_intent: { status: 'succeeded', payment_method: 'pm_1' },
  metadata: {
    kind: 'approval-order', skuIds: 'push-patch-nad-ghk', contactId: 'c1', intakeId: 'i1',
    q_lane: 'push-patch', q_skuId: 'push-patch-nad-ghk', q_mode: 'test', q_priceId: 'price_1', q_listCents: '70000', q_amountCents: '70000', q_autoShip: 'false',
  },
  customer_details: { email: 'jane@example.com' },
};
const get = (id: string) => handler({ queryStringParameters: { session_id: id }, headers: {}, requestContext: { http: { method: 'GET' } } } as any) as Promise<any>;

beforeEach(() => {
  ddbSendMock.mockReset(); retrieveMock.mockReset(); getClientMock.mockReset(); finalizeMock.mockReset();
  retrieveMock.mockResolvedValue(SETUP);
});

describe('finalize event', () => {
  it('passes stripeMode through', async () => {
    finalizeMock.mockResolvedValue('ok');
    await handler({ mode: 'finalize', sessionId: 's', intakeId: 'i', stripeMode: 'test' } as any);
    expect(finalizeMock).toHaveBeenCalledWith('s', 'i', 'test');
  });
  it('stripeMode is optional', async () => {
    finalizeMock.mockResolvedValue('ok');
    await handler({ mode: 'finalize', sessionId: 's', intakeId: 'i' } as any);
    expect(finalizeMock).toHaveBeenCalledWith('s', 'i', undefined);
  });
});

describe('GET status for a setup-mode approval session', () => {
  it('encounter exists -> complete + cardSaved, using the test client from the cs_test_ prefix', async () => {
    ddbSendMock.mockResolvedValue({ Item: { sk: 'x' } });
    const res = await get('cs_test_setup1');
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ status: 'complete', cardSaved: true });
    expect(getClientMock).toHaveBeenCalledWith({ modeOverride: 'test' });
  });
  it('pending intake only -> processing + cardSaved', async () => {
    ddbSendMock.mockImplementation(async (c: any) => (String(c.input.Key?.sk).startsWith('pending-intake#') ? { Item: { sk: 'p' } } : {}));
    expect(JSON.parse((await get('cs_test_setup1')).body)).toEqual({ status: 'processing', cardSaved: true });
  });
  it('neither -> processing + cardSaved (never needs-form for a card-save order)', async () => {
    ddbSendMock.mockResolvedValue({});
    expect(JSON.parse((await get('cs_test_setup1')).body)).toEqual({ status: 'processing', cardSaved: true });
  });
  it('retrieves the Stripe session exactly once', async () => {
    ddbSendMock.mockResolvedValue({});
    await get('cs_test_setup1');
    expect(retrieveMock).toHaveBeenCalledTimes(1);
    retrieveMock.mockClear();
    retrieveMock.mockResolvedValue({ id: 'cs_test_p', mode: 'payment', payment_status: 'paid', metadata: { skuIds: 'push-patch-nad-ghk' }, customer_details: { email: 'a@b.co' } });
    expect((await get('cs_test_p')).statusCode).toBe(200);
    expect(retrieveMock).toHaveBeenCalledTimes(1);
  });
  it('cs_live_ prefix uses the live client', async () => {
    ddbSendMock.mockResolvedValue({});
    retrieveMock.mockResolvedValue({ ...SETUP, id: 'cs_live_1', payment_status: 'unpaid' });
    await get('cs_live_1');
    expect(getClientMock).toHaveBeenCalledWith({ modeOverride: 'live' });
  });
  it('an unpaid non-setup session is still 402', async () => {
    retrieveMock.mockResolvedValue({ id: 'cs_test_x', payment_status: 'unpaid', metadata: {} });
    expect((await get('cs_test_x')).statusCode).toBe(402);
  });
});
