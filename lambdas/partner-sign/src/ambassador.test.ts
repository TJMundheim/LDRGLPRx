// Ambassador codes (metadata.type 'ambassador') sign AA-2026-12; everyone else keeps the partner agreement.
// `ambassador-agreement-md` resolves to the REAL document here (see vitest.config.ts).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ddbSend = vi.fn(), lambdaSend = vi.fn(), promoList = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSend(...a) }) },
  GetCommand: class { constructor(public input: any) {} },
  PutCommand: class { constructor(public input: any) {} },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { send = (...a: any[]) => lambdaSend(...a); },
  InvokeCommand: class { constructor(public input: any) {} },
}));
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: async () => ({ promotionCodes: { list: promoList } }) }));
process.env.PARTNER_SIGN_SECRET = 'test-secret';

import { handler } from './handler';
import { makeToken } from './token';
import { sha256, toHtml, fillAgreement } from './agreement';
import { agreementFor } from './documents';

const NOW = new Date('2026-12-20T15:00:00Z'), EMAIL = 'ann@example.com';
const META = { partner: 'true', type: 'ambassador', business: 'Ann S.', email: EMAIL, clientDiscount: '0', commission: '100', commissionGlp1: '50' };
const t = makeToken('test-secret', 'ANN', EMAIL, NOW.getTime() / 1000 + 3600);
const call = (body?: Record<string, string>) => handler({
  queryStringParameters: { t }, requestContext: { http: { method: body ? 'POST' : 'GET' } },
  body: body && new URLSearchParams(body).toString(),
});
const SIGN = { legalName: 'Ann Smith', typedSignature: 'ann smith', agree: 'on' };
const meta = (o: object = {}) => promoList.mockResolvedValue({ data: [{ code: 'ANN', metadata: { ...META, ...o } }] });
const saved = () => ddbSend.mock.calls.map((c) => c[0].input.Item).filter(Boolean);
const mails = () => lambdaSend.mock.calls.map((c) => JSON.parse(Buffer.from(c[0].input.Payload).toString()));

let signed: any;
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(NOW); signed = undefined; meta();
  ddbSend.mockReset().mockImplementation(async (c: any) => (c.input.Item ? {} : { Item: signed }));
  lambdaSend.mockReset().mockResolvedValue({});
});
afterEach(() => vi.useRealTimers());

describe('ambassador signing', () => {
  it('shows AA-2026-12 with both links and both amounts, and asks only for a name', async () => {
    const { statusCode, body } = await call();
    expect(statusCode).toBe(200);
    for (const s of ['AA-2026-12', 'Sign your ambassador agreement', '<h1>Ambassador agreement</h1>', '$50', '$100',
      'https://www.my4mlife.com/go/glp-1?ref=ANN', 'https://www.my4mlife.com/go/push-patch?ref=ANN&amp;a=1']) expect(body).toContain(s);
    expect(body).not.toMatch(/\{\{|PA-2026-11|partner agreement|name="title"|name="business"/i);
  });
  it('stores the version and the hash of the exact document that was signed and emailed', async () => {
    const r = await call({ ...SIGN, title: 'Doctor', business: 'Other LLC' });
    expect(r.body).toContain("You're signed");
    const [item] = saved();
    expect(item).toMatchObject({ code: 'ANN', version: 'AA-2026-12', legalName: 'Ann Smith', title: 'Ambassador', business: 'Ann S.', email: EMAIL });
    const doc = agreementFor({ code: 'ANN', type: 'ambassador', business: 'Ann S.', email: EMAIL, clientDiscount: '0', commission: '100', commissionGlp1: '50' })!;
    const text = fillAgreement(doc.md, doc.vars({ name: 'Ann Smith', title: 'Ambassador', business: 'Ann S.', at: NOW.toISOString() }));
    expect(item.docSha256).toBe(sha256(text));
    expect(mails()[0].html).toContain(toHtml(text));
  });
  it('says ambassador, never partner, in both emails', async () => {
    await call(SIGN);
    const [copy, notice] = mails();
    expect(copy).toMatchObject({ to: EMAIL, subject: 'Your signed My4MLife ambassador agreement' });
    expect(notice.subject).toBe('[Ambassador agreement signed] Ann Smith (ANN)');
    expect(JSON.stringify([copy.subject, copy.text, notice])).not.toMatch(/partner/i);
  });
  it('never asks for a title or business when the form has an error', async () => {
    const r = await call({ ...SIGN, agree: '' });
    expect(r.statusCode).toBe(400);
    expect(r.body).not.toMatch(/name="title"|name="business"/);
    expect(saved()).toHaveLength(0);
  });
  it.each([{ commissionGlp1: '' }, { commissionGlp1: '0' }, { commission: 'x' }])('signs nothing while the pay is not set up: %j', async (o) => {
    meta(o);
    const r = await call(SIGN);
    expect(r.statusCode).toBe(409);
    expect(r.body).toContain('not ready');
    expect(saved()).toHaveLength(0);
  });
  it('still shows an old signed record', async () => {
    signed = { code: 'ANN', version: 'PA-2026-11', signedAt: '2026-11-01T20:00:00.000Z' };
    expect((await call()).body).toContain('Signed on November 1, 2026');
  });
  it.each([undefined, 'clinic', 'Ambassador '])('serves the partner agreement for type %s', async (type) => {
    meta({ type, commission: '200' });
    const { body } = await call();
    expect(body).toContain('PA-2026-11');
    expect(body).toContain('name="title"');
    expect(body).not.toContain('AA-2026-12');
  });
});
