// Book-reader signup (rel=reader): work track, no org, no family tag, no company wording.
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

import { resolveSignupTrack } from './signupTrack';
import { buildWorkWelcomeHtml } from './workWelcome';

beforeEach(() => {
  sendMock.mockReset(); sendMock.mockResolvedValue({});
  lambdaSendMock.mockReset(); lambdaSendMock.mockResolvedValue({});
  cognitoSendMock.mockReset(); cognitoSendMock.mockResolvedValue({ UserAttributes: [{ Name: 'sub', Value: 'sub-old' }] });
  resolveFamilyMock.mockReset(); resolveFamilyMock.mockResolvedValue(null);
});

describe('book reader', () => {
  it('resolveSignupTrack: rel=reader is work track, no org, no family, audience reader', async () => {
    expect(await resolveSignupTrack({ rel: 'reader', org: 'test-co' })).toEqual({ org: null, workTrack: true, family: null, audience: 'reader' });
  });
  it('new account: work track, no org/family fields, welcome has no company wording', async () => {
    newAccount();
    await handler(evt(body({ rel: 'reader', org: 'test-co' })));
    const u = users().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(JSON.stringify(u)).not.toMatch(/orgCode|peoId|test-co|family/);
    const h = welcomeHtml();
    expect(h).toContain('You have the book');
    expect(h).not.toMatch(/compan|employer|Your company|invited you/i);
  });
  it('existing member who follows a reader link stays as is (no org, no family)', async () => {
    await handler(evt(body({ rel: 'reader' })));
    expect(JSON.stringify(users().at(-1))).not.toMatch(/orgCode|familyTag/);
  });
  it('welcome email: no company wording, still carries the book link and app', () => {
    const h = buildWorkWelcomeHtml({ firstName: 'Pat', company: 'Your company', top3: [], breakdown: [], totalScore: 50, band: 'x', src: '', nextStep: false, bookUrl: 'https://b.example/b.pdf', audience: 'reader' });
    expect(h).not.toMatch(/compan|employer|job/i);
    expect(h).toContain('https://b.example/b.pdf');
    expect(h).toContain('app.my4mlife.com');
  });
});
