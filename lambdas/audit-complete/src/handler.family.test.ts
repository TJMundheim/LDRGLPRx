// Family/partner tagging through the real handler seed path (P31). Separate file: handler.test.ts is not edited.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => {
  class Cmd { input: any; constructor(i: any) { this.input = i; } }
  return { DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => sendMock(...a) }) }, UpdateCommand: Cmd, QueryCommand: Cmd, GetCommand: Cmd };
});
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
vi.mock('@aws-sdk/client-sqs', () => ({ SQSClient: class { send = async () => ({}); }, SendMessageCommand: class { constructor(public input: any) {} } }));
const lambdaSendMock = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({ LambdaClient: class { send = (...a: any[]) => lambdaSendMock(...a); }, InvokeCommand: class { constructor(public input: any) {} } }));
const cognitoSendMock = vi.fn();
vi.mock('@aws-sdk/client-cognito-identity-provider', () => ({
  CognitoIdentityProviderClient: class { send = (...a: any[]) => cognitoSendMock(...a); },
  AdminGetUserCommand: class { constructor(public input: any) {} },
  AdminCreateUserCommand: class { constructor(public input: any) {} },
}));
const resolveFamilyMock = vi.fn(async (_raw: unknown): Promise<any> => null);
vi.mock('./family', () => ({ resolveFamily: (raw: unknown) => resolveFamilyMock(raw) }));
vi.mock('./signupExtras', () => ({ recordSignupExtras: async () => {} }));

import { handler } from './handler';

const evt = (body: any) => ({ body: JSON.stringify(body), headers: {}, requestContext: { http: { method: 'POST' } } }) as any;
const users = () => sendMock.mock.calls.map((c: any) => c[0].input).filter((i: any) => i.TableName === 'Users');
const welcomeHtml = () => lambdaSendMock.mock.calls.map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString())).find((p: any) => p.kind === 'info')?.html ?? '';
const newAccount = () => cognitoSendMock.mockImplementation(async (cmd: any) => {
  if ('TemporaryPassword' in (cmd?.input ?? {})) return { User: { Attributes: [{ Name: 'sub', Value: 'sub-new' }] } };
  throw Object.assign(new Error('nope'), { name: 'UserNotFoundException' });
});
const body = (o: any) => ({ email: `f-${Math.random().toString(36).slice(2)}@example.com`, scores: {}, top3: [], ...o });

beforeEach(() => {
  sendMock.mockReset(); sendMock.mockResolvedValue({});
  lambdaSendMock.mockReset(); lambdaSendMock.mockResolvedValue({});
  cognitoSendMock.mockReset(); cognitoSendMock.mockResolvedValue({ UserAttributes: [{ Name: 'sub', Value: 'sub-old' }] });
  resolveFamilyMock.mockReset(); resolveFamilyMock.mockResolvedValue(null);
});

describe('family tag on the Users profile', () => {
  it('spouse invite, new account: work track, familyTag + familyKind, no org fields, family welcome', async () => {
    newAccount(); resolveFamilyMock.mockResolvedValue({ code: 'abcd1234', kind: 'spouse' });
    await handler(evt(body({ fam: 'abcd1234', org: 'test-co' })));
    const u = users().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(u.ExpressionAttributeValues[':familyTag']).toBe('abcd1234');
    expect(u.ExpressionAttributeValues[':familyKind']).toBe('spouse');
    expect(JSON.stringify(u)).not.toMatch(/orgCode|peoId|test-co/);
    expect(welcomeHtml()).toContain('Your family member invited you');
  });
  it('parent invite, new account: standard track, familyKind parent', async () => {
    newAccount(); resolveFamilyMock.mockResolvedValue({ code: 'abcd1234', kind: 'parent' });
    await handler(evt(body({ fam: 'abcd1234' })));
    const u = users().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('standard');
    expect(u.ExpressionAttributeValues[':familyKind']).toBe('parent');
  });
  it('rel partner, new account: work track, spouse tag, partner welcome', async () => {
    newAccount();
    await handler(evt(body({ rel: 'partner', org: 'test-co' })));
    const u = users().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(u.ExpressionAttributeValues[':familyKind']).toBe('spouse');
    expect(JSON.stringify(u)).not.toMatch(/orgCode|peoId/);
    expect(welcomeHtml()).toContain('Your partner invited you');
  });
  it('existing untagged member who follows a family link is tagged and switched to work', async () => {
    resolveFamilyMock.mockResolvedValue({ code: 'abcd1234', kind: 'spouse' });
    await handler(evt(body({ fam: 'abcd1234' })));
    expect(users().at(-1).ExpressionAttributeValues[':familyTag']).toBe('abcd1234');
    expect(users().at(-1).ExpressionAttributeValues[':programTrack']).toBe('work');
  });
  it('existing company member who follows a family link keeps the company and is not family-tagged', async () => {
    sendMock.mockImplementation(async (cmd: any) => (cmd.input.ProjectionExpression ? { Item: { orgCode: 'old-co' } } : {}));
    resolveFamilyMock.mockResolvedValue({ code: 'abcd1234', kind: 'spouse' });
    await handler(evt(body({ fam: 'abcd1234' })));
    expect(JSON.stringify(users().at(-1))).not.toMatch(/familyTag|familyKind/);
  });
  it('no fam/rel: no family fields at all', async () => {
    newAccount();
    await handler(evt(body({ org: 'test-co' })));
    expect(JSON.stringify(users().at(-1))).not.toMatch(/family/);
  });
  it('existing family-tagged account that opens a company link is NOT tagged to the company', async () => {
    sendMock.mockImplementation(async (cmd: any) => (cmd.input.ProjectionExpression ? { Item: { familyTag: 'abcd1234' } } : {}));
    await handler(evt(body({ org: 'test-co' })));
    expect(JSON.stringify(users().at(-1))).not.toMatch(/orgCode|peoId|test-co/);
  });
  it('existing non-family account that opens a company link is still tagged', async () => {
    sendMock.mockImplementation(async (cmd: any) => (cmd.input.ProjectionExpression ? { Item: {} } : {}));
    await handler(evt(body({ org: 'test-co' })));
    expect(users().at(-1).ExpressionAttributeValues[':orgCode']).toBe('test-co');
  });
});
