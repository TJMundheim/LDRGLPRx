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

describe('handler', () => {
  it('sends alert and one thank-you, writing the Referrals row first', async () => {
    await handler(P);
    expect(lambdaSend.mock.calls[0][0].input.FunctionName).toBe('my4mlife-email-sender');
    expect(lambdaSend.mock.calls[0][0].input.InvocationType).toBe('RequestResponse');
    expect(alertMail().kind).toBe('info');
    expect(alertMail().subject).toBe('New GLP-1 order: Jane D. — referred by Sam Lee');
    expect(alertMail().html).toContain('sent');
    expect(thanksMail()).toMatchObject({ kind: 'info', from: 'drtj', subject: 'Thank you for sending Jane our way' });
    const put = ddbSend.mock.calls[0][0].input;
    expect(put.TableName).toBe('Referrals');
    expect(put.Item).toMatchObject({ pk: 'sam@y.com', sk: 'jane@x.com', referredByName: 'Sam Lee', buyerFirst: 'Jane', lane: 'glp1', sessionId: 'cs_1' });
    expect(put.ConditionExpression).toBe('attribute_not_exists(pk)');
    expect(ddbSend.mock.invocationCallOrder[0]).toBeLessThan(lambdaSend.mock.invocationCallOrder[0]);
    expect(ddbSend.mock.calls[1][0].input.ExpressionAttributeValues).toBeDefined(); // thankedAt update
  });
  it('alert only when no referrer email; no Referrals write', async () => {
    await handler({ ...P, heard: { how: 'facebook' } });
    expect(ddbSend).not.toHaveBeenCalled();
    expect(sends()).toHaveLength(1);
  });
  it('skips when referrer email equals buyer email', async () => {
    await handler({ ...P, heard: { email: 'jane@x.com' } });
    expect(ddbSend).not.toHaveBeenCalled();
    expect(thanksMail()).toBeUndefined();
  });
  it('switched off: row written with thanked=false, no thank-you, alert says so', async () => {
    process.env.THANKS_ENABLED = 'false';
    await handler(P);
    expect(ddbSend.mock.calls[0][0].input.Item).toMatchObject({ thanked: false, reason: 'thanks-off' });
    expect(thanksMail()).toBeUndefined();
    expect(alertMail().text).toContain('Thank-you not sent: switched off');
  });
  it('duplicate referral: no second thank-you', async () => {
    ddbSend.mockRejectedValueOnce(cond());
    await handler(P);
    expect(thanksMail()).toBeUndefined();
    expect(alertMail().text).toMatch(/already thanked/);
  });
  it('thank-you send failure is logged, not thrown, and noted in the alert', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    lambdaSend.mockImplementation(async (c: any) => (JSON.parse(Buffer.from(c.input.Payload).toString()).to === 'sam@y.com' ? { FunctionError: 'Unhandled' } : {}));
    await expect(handler(P)).resolves.toBeUndefined();
    expect(alertMail().text).toMatch(/failed/);
    err.mockRestore();
  });
  it('dynamo failure on referral row does not throw and skips thank-you', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    ddbSend.mockRejectedValue(Object.assign(new Error('x'), { name: 'Boom' }));
    await expect(handler(P)).resolves.toBeUndefined();
    expect(thanksMail()).toBeUndefined();
    err.mockRestore();
  });
  it('alert send failure throws', async () => {
    lambdaSend.mockResolvedValue({ FunctionError: 'Unhandled' });
    await expect(handler({ ...P, heard: {} })).rejects.toThrow();
  });
  it('honours ALERT_TO', async () => {
    process.env.ALERT_TO = 'other@my4mlife.com';
    await handler({ ...P, heard: {} });
    expect(sends()[0].to).toBe('other@my4mlife.com');
  });
});
