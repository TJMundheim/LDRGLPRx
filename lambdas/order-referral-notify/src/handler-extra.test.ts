import { describe, it, expect, vi, beforeEach } from 'vitest';

const lambdaSend = vi.fn();
const ddbSend = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { constructor(_: any) {} send = (...a: any[]) => lambdaSend(...a); },
  InvokeCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSend(...a) }) },
  PutCommand: class { input: any; constructor(input: any) { this.input = input; } },
  UpdateCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
import { handler } from './handler';

const P: any = {
  sessionId: 'cs_1', lane: 'glp1', product: 'GLP-3 · Reta', buyerFirst: 'Jane', buyerLastInitial: 'D', buyerEmail: 'Jane@x.com',
  heard: { how: 'friend', who: 'Sam Lee', email: 'sam@y.com' }, src: {}, at: '2026-12-14T18:30:00Z',
};
const sends = () => lambdaSend.mock.calls.map((c) => JSON.parse(Buffer.from(c[0].input.Payload).toString()));
const alertMail = () => sends().find((s) => s.to === 'drtj@my4mlife.com');
const thanksMail = () => sends().find((s) => s.to === 'sam@y.com');
const cond = () => Object.assign(new Error('c'), { name: 'ConditionalCheckFailedException' });

beforeEach(() => {
  lambdaSend.mockReset(); lambdaSend.mockResolvedValue({});
  ddbSend.mockReset(); ddbSend.mockResolvedValue({});
  process.env.THANKS_ENABLED = 'true';
  delete process.env.ALERT_TO;
});

describe('test-mode orders', () => {
  it('cs_test_ session: no Referrals write, no thank-you, alert tagged [TEST]', async () => {
    await handler({ ...P, sessionId: 'cs_test_abc' });
    expect(ddbSend).not.toHaveBeenCalled();
    expect(thanksMail()).toBeUndefined();
    expect(alertMail().subject.startsWith('[TEST] New GLP-1 order')).toBe(true);
    expect(alertMail().text).toContain('skipped (test order)');
  });
  it('a failed thankedAt update still reports the thank-you as sent', async () => {
    ddbSend.mockResolvedValueOnce({}).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'Throttling' }));
    await handler(P);
    expect(thanksMail()).toBeDefined();
    expect(alertMail().text).toContain('Thank-you: sent to the referrer');
  });
});
