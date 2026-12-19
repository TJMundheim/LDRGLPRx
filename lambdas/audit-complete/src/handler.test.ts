import { describe, it, expect, beforeEach, vi } from 'vitest';
import { v5 as uuidv5 } from 'uuid';

const sendMock = vi.fn();

vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...args: any[]) => sendMock(...args) }) },
  UpdateCommand: class UpdateCommand {
    input: any;
    constructor(input: any) { this.input = input; }
  },
  QueryCommand: class QueryCommand {
    input: any;
    constructor(input: any) { this.input = input; }
  },
  GetCommand: class GetCommand {
    input: any;
    constructor(input: any) { this.input = input; }
  },
}));

vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: class DynamoDBClient { constructor(_: any) {} },
}));

const sqsSendMock = vi.fn();
vi.mock('@aws-sdk/client-sqs', () => ({
  SQSClient: class { send = (...a: any[]) => sqsSendMock(...a); },
  SendMessageCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));

const lambdaSendMock = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { send = (...a: any[]) => lambdaSendMock(...a); },
  InvokeCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));

// Cognito is mocked so the UserProfile (Users table) seed path actually runs.
const cognitoSendMock = vi.fn();
vi.mock('@aws-sdk/client-cognito-identity-provider', () => ({
  CognitoIdentityProviderClient: class { send = (...a: any[]) => cognitoSendMock(...a); },
  AdminGetUserCommand: class { input: any; constructor(i: any) { this.input = i; } },
  AdminCreateUserCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));

// Spy on the real helper so tests see both the upsert input and the DDB writes.
vi.mock('@my4mlife/contact-upsert', async (orig) => {
  const actual: any = await orig();
  return { ...actual, upsertContact: vi.fn(actual.upsertContact) };
});

const resolveFamilyMock = vi.fn(async (_raw: unknown): Promise<any> => null);
vi.mock('./family', () => ({ resolveFamily: (raw: unknown) => resolveFamilyMock(raw) }));
const extrasMock = vi.fn(async (_a: any): Promise<void> => {});
vi.mock('./signupExtras', () => ({ recordSignupExtras: (a: any) => extrasMock(a) }));

import { upsertContact } from '@my4mlife/contact-upsert';
import { handler, getRecommendedRx, NAMESPACE } from './handler';

// contactId is ALWAYS server-derived from email (audit #14) — a client-supplied
// contactId is ignored. Tests below that exercise the Contact-write path must
// supply an email and compare against this derived value.
const cidFor = (email: string) => uuidv5(email.trim().toLowerCase(), NAMESPACE);

describe('getRecommendedRx — email consult priority (locked 2026-06-21)', () => {
  const t = (id: string, score: number) => ({ id, label: id, slug: id, score });

  it('recommends regenerative whenever neurocognitive > 0, even if testosterone scores higher', () => {
    const scores = { 'already-diagnosed': 1, 'hormone-balance': 5 };
    const rec = getRecommendedRx(scores, [t('hormone-balance', 5), t('already-diagnosed', 1)]);
    expect(rec?.url).toContain('/rx/regenerative-medicine');
  });

  it('recommends weight/gut over testosterone when their scores are lower', () => {
    const scores = { 'hormone-balance': 5, 'weight-body-fat': 3, 'gut-microbiome': 2 };
    const rec = getRecommendedRx(scores, [t('hormone-balance', 5), t('weight-body-fat', 3), t('gut-microbiome', 2)]);
    expect(rec?.url).toContain('/rx/weight-loss');
  });

  it('picks the higher of weight vs gut', () => {
    expect(getRecommendedRx({ 'weight-body-fat': 2, 'gut-microbiome': 4 }, [])?.url).toContain('/rx/leaky-gut');
    expect(getRecommendedRx({ 'weight-body-fat': 4, 'gut-microbiome': 2 }, [])?.url).toContain('/rx/weight-loss');
  });

  it('recommends the non-zero one when the other is zero', () => {
    expect(getRecommendedRx({ 'weight-body-fat': 3, 'gut-microbiome': 0 }, [])?.url).toContain('/rx/weight-loss');
    expect(getRecommendedRx({ 'weight-body-fat': 0, 'gut-microbiome': 3 }, [])?.url).toContain('/rx/leaky-gut');
  });

  it('recommends the combined consult when weight and gut tie (both > 0)', () => {
    const rec = getRecommendedRx({ 'weight-body-fat': 3, 'gut-microbiome': 3 }, []);
    expect(rec?.label).toBe('Weight + Gut Repair Consult');
    expect(rec?.note).toContain('both');
  });

  it('falls back to testosterone only when weight, gut, and regen are all zero', () => {
    const scores = { 'weight-body-fat': 0, 'gut-microbiome': 0, 'already-diagnosed': 0, 'hormone-balance': 4 };
    const rec = getRecommendedRx(scores, [t('hormone-balance', 4), t('sleep', 5)]);
    expect(rec?.url).toContain('/rx/testosterone-ed');
  });

  it('returns null when nothing actionable scored', () => {
    expect(getRecommendedRx({ 'weight-body-fat': 0, 'gut-microbiome': 0 }, [t('sleep', 5)])).toBeNull();
  });
});

function evt(body: any) {
  return {
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: {},
    requestContext: { http: { method: 'POST' } },
  } as any;
}

beforeEach(() => {
  sendMock.mockReset();
  sendMock.mockResolvedValue({});
  (upsertContact as any).mockClear();
  sqsSendMock.mockReset();
  sqsSendMock.mockResolvedValue({ MessageId: 'm1' });
  lambdaSendMock.mockReset();
  lambdaSendMock.mockResolvedValue({});
  cognitoSendMock.mockReset();
  cognitoSendMock.mockResolvedValue({ UserAttributes: [{ Name: 'sub', Value: 'sub-123' }] });
  delete process.env.NURTURE_QUEUE_URL;
});

describe('audit-complete handler', () => {
  it('rejects missing contactId/email with 400, without firing any downstream invoke', async () => {
    const res: any = await handler(evt({ scores: { gut: 3 }, top3: ['gut'] }));
    expect(res.statusCode).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
    expect(lambdaSendMock).not.toHaveBeenCalled();
  });

  it('ignores a client-supplied contactId with no email and still rejects with 400 (contactId is server-derived from email only)', async () => {
    const res: any = await handler(evt({ contactId: 'client-supplied-id', top3: [] }));
    expect(res.statusCode).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
    expect(lambdaSendMock).not.toHaveBeenCalled();
  });

  it('rejects invalid json with 400', async () => {
    const res: any = await handler(evt('{not json'));
    expect(res.statusCode).toBe(400);
  });

  it('writes the Contact via upsertContact: email-derived key, slugs only, stage protege + protege flag, assessment-complete event', async () => {
    const email = 'Audit-Write-Test@example.com';
    const scores = { gut: 4, weight: 2, hormones: 3 };
    const top3 = [
      { id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 },
      { id: 'sleep', label: 'Sleep', slug: 'sleep', score: 4 },
      { id: 'cognitive', label: 'Cognitive', slug: 'cognitive', score: 3 },
    ];
    const res: any = await handler(evt({ email, firstName: 'Sam', phone: '+15551234567', scores, top3 }));
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ ok: true });

    expect(upsertContact).toHaveBeenCalledTimes(1);
    const input = (upsertContact as any).mock.calls[0][1];
    expect(input).toEqual({
      email: email.toLowerCase(),
      source: 'assessment',
      firstName: 'Sam',
      phone: '+15551234567',
      tags: ['gut', 'sleep', 'cognitive'],
      stage: 'protege',
      protege: true,
      event: { type: 'assessment-complete', at: expect.any(String) },
    });

    const contactCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Contact');
    expect(contactCalls).toHaveLength(2); // upsert + conditional promote; no consent update
    const cmd = contactCalls[0][0];
    expect(cmd.input.UpdateExpression).toContain('if_not_exists(#protegeSince, :protegeSince)');
    expect(cmd.input.Key).toEqual({ contactId: cidFor(email) });
    expect(cmd.input.UpdateExpression).toContain('if_not_exists(#lifecycleStage, :lifecycleStage)');
    expect(cmd.input.ExpressionAttributeValues[':lifecycleStage']).toBe('lead');
  });

  it('keeps answers, scores, top3 objects and consent JSON off the Contact write', async () => {
    const consent = { consentedAt: 'x', aiComms: { agreed: true, version: 'v1', text: 't' }, protegeTerms: { agreed: true, version: 'v1', text: 't' } };
    await handler(evt({
      email: 'phi-free@example.com', firstName: 'Pat',
      scores: { gut: 4 }, top3: [{ id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 }], consent,
    }));
    const contactCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Contact');
    const upsertCmd = contactCalls[0][0];
    const blob = JSON.stringify(upsertCmd.input);
    for (const banned of ['intakeAnswers', 'auditTop3', 'auditCompletedAt', 'consentedAt', 'aiCommsConsent', 'protegeConsent', 'score', '"gut":4']) {
      expect(blob).not.toContain(banned);
    }
    expect(Object.values(upsertCmd.input.ExpressionAttributeNames)).not.toContain('consent');
    expect(upsertCmd.input.ExpressionAttributeValues[':tags']).toEqual(new Set(['gut']));
  });

  it('still stores the answers, top3 and completion time on the Users table', async () => {
    const scores = { gut: 4 };
    const top3 = [{ id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 }];
    await handler(evt({ email: 'users-keeps@example.com', scores, top3 }));
    const users = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users');
    expect(users).toHaveLength(1);
    const v = users[0][0].input.ExpressionAttributeValues;
    expect(JSON.parse(v[':intakeAnswers'])).toEqual(scores);
    expect(JSON.parse(v[':auditTop3'])).toEqual(top3);
    expect(typeof v[':auditCompletedAt']).toBe('string');
  });

  it('stores mindspanScore and mindspanBand on Users only, never on Contact', async () => {
    await handler(evt({ email: 'score@example.com', top3: [], totalScore: 42, band: 'Watch' }));
    const u = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users')[0][0].input;
    expect(u.UpdateExpression).toContain('#mindspanScore = :mindspanScore');
    expect(u.UpdateExpression).toContain('#mindspanBand = :mindspanBand');
    expect(u.ExpressionAttributeValues[':mindspanScore']).toBe(42);
    expect(u.ExpressionAttributeValues[':mindspanBand']).toBe('Watch');
    const c = sendMock.mock.calls.filter((x: any) => x[0].input.TableName === 'Contact');
    expect(JSON.stringify(c.map((x: any) => x[0].input))).not.toMatch(/mindspan|:totalScore/i);
  });

  it('omits placeholder phones and blank names from the upsert input', async () => {
    await handler(evt({ email: 'ph@example.com', phone: '+10000000000', top3: [] }));
    const input = (upsertContact as any).mock.calls[0][1];
    expect(input.firstName).toBeUndefined();
    // The helper drops the placeholder phone before it reaches DynamoDB.
    const cmd = sendMock.mock.calls.find((c: any) => c[0].input.TableName === 'Contact')![0];
    expect(cmd.input.ExpressionAttributeNames['#phone']).toBeUndefined();
  });

  it('uses the request src (body field) as the contact source', async () => {
    await handler(evt({ email: 'src-body@example.com', src: 'Uninsured-Decade', top3: [] }));
    expect((upsertContact as any).mock.calls[0][1].source).toBe('uninsured-decade');
  });

  it('falls back to the ?src= query param, then to "assessment", and rejects junk values', async () => {
    const withQuery = { ...evt({ email: 'src-query@example.com', top3: [] }), queryStringParameters: { src: 'advisor-print' } };
    await handler(withQuery);
    expect((upsertContact as any).mock.calls[0][1].source).toBe('advisor-print');
    await handler(evt({ email: 'src-junk@example.com', src: '<script>alert(1)</script>', top3: [] }));
    expect((upsertContact as any).mock.calls[1][1].source).toBe('assessment');
    await handler(evt({ email: 'src-none@example.com', top3: [] }));
    expect((upsertContact as any).mock.calls[2][1].source).toBe('assessment');
  });

  it('promotes via a conditional update that never demotes (customers/banned stay put) and sets protegeSince once', async () => {
    await handler(evt({ email: 'stage@example.com', top3: [] }));
    const cond = sendMock.mock.calls.filter((c: any) => c[0].input.ConditionExpression);
    expect(cond).toHaveLength(1);
    expect(cond[0][0].input.ExpressionAttributeValues[':target']).toBe('protege');
    expect(Object.values(cond[0][0].input.ExpressionAttributeValues)).not.toContain('customer');
    expect(Object.values(cond[0][0].input.ExpressionAttributeValues)).not.toContain('banned');
  });

  it('writes sex to the UserProfile when the payload carries female', async () => {
    const res: any = await handler(evt({ email: 'sex-female@example.com', scores: {}, top3: [], sex: 'female' }));
    expect(res.statusCode).toBe(200);
    const profileCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users');
    expect(profileCalls).toHaveLength(1);
    const cmd = profileCalls[0][0];
    expect(cmd.input.UpdateExpression).toContain('#sex = :sex');
    expect(cmd.input.ExpressionAttributeNames['#sex']).toBe('sex');
    expect(cmd.input.ExpressionAttributeValues[':sex']).toBe('female');
  });

  it('writes sex to the UserProfile when the payload carries male', async () => {
    await handler(evt({ email: 'sex-male@example.com', scores: {}, top3: [], sex: 'male' }));
    const cmd = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users')[0][0];
    expect(cmd.input.ExpressionAttributeValues[':sex']).toBe('male');
  });

  it('omits sex from the UserProfile write when absent or not female/male', async () => {
    await handler(evt({ email: 'sex-none@example.com', scores: {}, top3: [] }));
    await handler(evt({ email: 'sex-bad@example.com', scores: {}, top3: [], sex: 'Other; DROP' }));
    const profileCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users');
    expect(profileCalls).toHaveLength(2);
    for (const call of profileCalls) {
      expect(call[0].input.UpdateExpression).not.toContain('#sex');
      expect(call[0].input.ExpressionAttributeValues[':sex']).toBeUndefined();
    }
  });

  it('persists the consent record (text + version + timestamp + flags) to the Contact, only if_not_exists', async () => {
    const consent = {
      consentedAt: '2026-06-21T12:00:00.000Z',
      protegeTerms: { agreed: true, version: 'consent-protege-v1', text: 'I agree to the Protégé terms (free account; no purchase required).' },
      aiComms: { agreed: true, version: 'consent-ai-comms-v1', text: 'I consent to receive AI-assisted health communications from My4MLife. I understand I may opt out at any time.' },
    };
    const email = 'consent-test@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 3 }, top3: [], consent }));
    expect(res.statusCode).toBe(200);
    const contactCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Contact');
    expect(contactCalls).toHaveLength(3); // upsert + promote + consent
    const cmd = contactCalls.map((c: any) => c[0]).find((c: any) => c.input.ExpressionAttributeValues[':c'] !== undefined);
    expect(cmd.input.Key).toEqual({ contactId: cidFor(email) });
    const expr: string = cmd.input.UpdateExpression;
    for (const attr of ['#c', '#at', '#ai', '#pr']) expect(expr).toContain(`${attr} = if_not_exists(${attr},`);
    expect(expr.match(/=/g)!.length).toBe(4); // every assignment is if_not_exists
    expect(cmd.input.ExpressionAttributeNames).toEqual({ '#c': 'consent', '#at': 'consentedAt', '#ai': 'aiCommsConsent', '#pr': 'protegeConsent' });
    // Consent timestamp is always server-stamped, never the client's value.
    const storedConsentAt = cmd.input.ExpressionAttributeValues[':at'];
    expect(storedConsentAt).not.toBe(consent.consentedAt);
    expect(new Date(storedConsentAt).toISOString()).toBe(storedConsentAt);
    expect(cmd.input.ExpressionAttributeValues[':ai']).toBe(true);
    expect(cmd.input.ExpressionAttributeValues[':pr']).toBe(true);
    expect(JSON.parse(cmd.input.ExpressionAttributeValues[':c']).aiComms.version).toBe('consent-ai-comms-v1');
  });

  it('skips the consent write entirely when no consent is provided', async () => {
    const res: any = await handler(evt({ email: 'no-consent-test@example.com', scores: { gut: 3 }, top3: [] }));
    expect(res.statusCode).toBe(200);
    const contactCalls = sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Contact');
    expect(contactCalls).toHaveLength(2); // upsert + promote only
    for (const c of contactCalls) {
      const names = Object.values(c[0].input.ExpressionAttributeNames);
      for (const attr of ['consent', 'consentedAt', 'aiCommsConsent', 'protegeConsent']) expect(names).not.toContain(attr);
    }
  });

  it('derives contactId from email and invokes email-sender with correct payload', async () => {
    const top3 = [
      { id: 'gut-microbiome', label: 'Gut health / leaky gut', slug: 'gut', score: 5 },
      { id: 'sleep', label: 'Sleep / sleep optimization', slug: 'sleep', score: 4 },
      { id: 'cognitive', label: 'Cognitive / brain fog', slug: 'cognitive', score: 3 },
    ];
    const res: any = await handler(evt({
      email: 'Test-Debug@my4mlife.com',
      firstName: 'Sam',
      phone: '+15551234567',
      scores: { 'gut-microbiome': 5 },
      top3,
    }));
    expect(res.statusCode).toBe(200);

    // DDB write happened
    const ddbCmd = sendMock.mock.calls.find((c: any) => c[0].input.TableName === 'Contact')![0];
    expect(typeof ddbCmd.input.Key.contactId).toBe('string');
    expect(ddbCmd.input.Key.contactId.length).toBeGreaterThan(10);
    expect((upsertContact as any).mock.calls[0][1].email).toBe('test-debug@my4mlife.com');

    // Email-sender invoked (alongside the unconditional coordinator-brief invoke)
    expect(lambdaSendMock).toHaveBeenCalledTimes(2);
    const invokeCmd = lambdaSendMock.mock.calls.find((c: any) => c[0].input.FunctionName === 'my4mlife-email-sender')![0];
    expect(invokeCmd.input.FunctionName).toBe('my4mlife-email-sender');
    expect(invokeCmd.input.InvocationType).toBe('Event');
    const payload = JSON.parse(Buffer.from(invokeCmd.input.Payload).toString('utf8'));
    expect(payload.kind).toBe('info');
    expect(payload.to).toBe('test-debug@my4mlife.com');
    expect(payload.subject).toContain('Welcome to My4MLife');
    expect(payload.html).toContain('Gut health');
    expect(payload.html).toContain('Your Top 3 Priorities');
    expect(payload.html).toContain('Open the My4MLife App');
    // COORDINATOR_MODE defaults true — no intake on file, so the CTA is the
    // free coordinator call, never a direct link into an /rx solution.
    expect(payload.html).toContain('Book your free care coordinator call');
    expect(payload.html).not.toContain('Leaky Gut Repair Consult');
    expect(payload.html).not.toContain('Testosterone');
    expect(payload.html).not.toContain('protege-signup?');
    // Week 1 stack card: links to the hosted /stack page, never to Amazon.
    expect(payload.html).toContain('Your Week 1 Stack');
    expect(payload.html).toContain('https://my4mlife.com/stack?utm_source=welcome');
    expect(payload.html).toContain('See Your Stack');
    // Meals card: links to the hosted /meals/week-1 page, never to Amazon.
    expect(payload.html).toContain('Your meals for the month');
    expect(payload.html).toContain('https://my4mlife.com/meals/week-1?utm_source=welcome');
    expect(payload.html).toContain('See Your Meals');
    // HARD RULE (Amazon Associates ToS): no Amazon link in any email body.
    expect(payload.html.toLowerCase()).not.toContain('amazon.com');
  });

  it('does not fail the request when email-sender invoke throws', async () => {
    lambdaSendMock.mockImplementation(async (cmd: any) => {
      if (cmd.input.FunctionName === 'my4mlife-email-sender') throw new Error('boom');
      return {};
    });
    const res: any = await handler(evt({
      email: 'x@example.com',
      firstName: 'X',
      top3: [],
    }));
    expect(res.statusCode).toBe(200);
  });

  it('fires coordinator-brief with the assessment-complete payload after a successful score store', async () => {
    const email = 'brief-fires@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 3 }, top3: [] }));
    expect(res.statusCode).toBe(200);

    const invokeCmd = lambdaSendMock.mock.calls.find((c: any) => c[0].input.FunctionName === 'my4mlife-coordinator-brief')?.[0];
    expect(invokeCmd).toBeDefined();
    expect(invokeCmd.input.InvocationType).toBe('Event');
    const payload = JSON.parse(Buffer.from(invokeCmd.input.Payload).toString('utf8'));
    expect(payload).toEqual({ kind: 'assessment-complete', contactId: cidFor(email) });

    // Fired after the Contact score store, not before.
    const ddbCallOrder = sendMock.mock.invocationCallOrder[0];
    const briefCallOrder = lambdaSendMock.mock.invocationCallOrder[
      lambdaSendMock.mock.calls.findIndex((c: any) => c[0].input.FunctionName === 'my4mlife-coordinator-brief')
    ];
    expect(briefCallOrder).toBeGreaterThan(ddbCallOrder);
  });

  it('does not change the HTTP response when the coordinator-brief invoke fails', async () => {
    lambdaSendMock.mockImplementation(async (cmd: any) => {
      if (cmd.input.FunctionName === 'my4mlife-coordinator-brief') throw new Error('coordinator-brief down');
      return {};
    });
    const email = 'brief-fails@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 3 }, top3: [] }));
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ ok: true, contactId: cidFor(email) });
  });

  it('returns CORS headers with allowlisted origin (default fallback)', async () => {
    const res: any = await handler(evt({ contactId: 'x', scores: {}, top3: [] }));
    expect(res.headers['Access-Control-Allow-Origin']).toBe('https://my4mlife.com');
    expect(res.headers['Vary']).toBe('Origin');
  });

  it('enqueues SQS nurture stage-1 with DelaySeconds 900 when NURTURE_QUEUE_URL set', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.us-east-2.amazonaws.com/123/my4mlife-nurture-queue';
    const email = 'nurture-1@example.com';
    const res: any = await handler(evt({ email, scores: {}, top3: [] }));
    expect(res.statusCode).toBe(200);
    expect(sqsSendMock).toHaveBeenCalledTimes(1);
    const cmd = sqsSendMock.mock.calls[0][0];
    expect(cmd.input.QueueUrl).toBe(process.env.NURTURE_QUEUE_URL);
    expect(cmd.input.DelaySeconds).toBe(900);
    expect(JSON.parse(cmd.input.MessageBody)).toEqual({ contactId: cidFor(email), stage: 1 });
  });

  it('skips SQS enqueue gracefully when NURTURE_QUEUE_URL unset', async () => {
    const res: any = await handler(evt({ email: 'nurture-2@example.com', scores: {}, top3: [] }));
    expect(res.statusCode).toBe(200);
    expect(sqsSendMock).not.toHaveBeenCalled();
  });

  it('handles OPTIONS preflight without writing', async () => {
    const res: any = await handler({
      headers: {},
      requestContext: { http: { method: 'OPTIONS' } },
    } as any);
    expect(res.statusCode).toBe(204);
    expect(sendMock).not.toHaveBeenCalled();
  });
});

// COORDINATOR_MODE (TJ punch list item 3) — the welcome email's CTA is
// intake-aware while the care coordinator is the only path into treatment.
describe('audit-complete handler — COORDINATOR_MODE CTA (TJ punch list 3)', () => {
  function getEmailHtml(): string {
    const invokeCmd = lambdaSendMock.mock.calls.find((c: any) => c[0].input.FunctionName === 'my4mlife-email-sender')![0];
    return JSON.parse(Buffer.from(invokeCmd.input.Payload).toString('utf8')).html;
  }

  it('shows the intake-confirmation CTA (no button) when a care-coordinator intake exists', async () => {
    sendMock.mockImplementation(async (cmd: any) => {
      if (cmd.input.TableName === 'PatientRecords' && cmd.input.KeyConditionExpression) {
        return { Items: [{ contactId: 'x', sk: 'encounter#1', category: 'care-coordinator', createdAt: '2026-09-01T00:00:00.000Z' }] };
      }
      if (cmd.input.TableName === 'PatientRecords') {
        return { Item: { screeningAnswers: { bestTime: 'weekday mornings' } } };
      }
      return {};
    });
    const email = 'intake-on-file@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 5 }, top3: [] }));
    expect(res.statusCode).toBe(200);
    const html = getEmailHtml();
    expect(html).toContain('Your intake is in');
    expect(html).toContain('weekday mornings');
    expect(html).not.toContain('questionnaire');
    expect(html).not.toContain('Book your free care coordinator call');
    expect(html).not.toContain('Leaky Gut Repair Consult');
  });

  it('shows the single "book a call" CTA when no care-coordinator intake exists', async () => {
    sendMock.mockImplementation(async (cmd: any) => {
      if (cmd.input.TableName === 'PatientRecords') return { Items: [] };
      return {};
    });
    const email = 'no-intake@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 5 }, top3: [] }));
    expect(res.statusCode).toBe(200);
    const html = getEmailHtml();
    expect(html).toContain('Book your free care coordinator call');
    expect(html).toContain('/consult');
    expect(html).not.toContain('Your intake is in');
    expect(html).not.toContain('questionnaire');
  });

  it('still sends the email with the no-intake CTA when the PatientRecords query throws', async () => {
    sendMock.mockImplementation(async (cmd: any) => {
      if (cmd.input.TableName === 'PatientRecords') throw new Error('PatientRecords unreachable');
      return {};
    });
    const email = 'patientrecords-down@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 5 }, top3: [] }));
    expect(res.statusCode).toBe(200);
    const html = getEmailHtml();
    expect(html).toContain('Book your free care coordinator call');
  });

  it('retains the old direct-to-consult CTA when COORDINATOR_MODE=false', async () => {
    vi.resetModules();
    process.env.COORDINATOR_MODE = 'false';
    sendMock.mockReset();
    sendMock.mockResolvedValue({});
    lambdaSendMock.mockReset();
    lambdaSendMock.mockResolvedValue({});
    try {
      const { handler: handlerFalseMode } = await import('./handler.js');
      const email = 'coordinator-mode-off@example.com';
      const res: any = await handlerFalseMode(evt({ email, scores: { 'gut-microbiome': 5 }, top3: [] }));
      expect(res.statusCode).toBe(200);
      const invokeCmd = lambdaSendMock.mock.calls.find((c: any) => c[0].input.FunctionName === 'my4mlife-email-sender')![0];
      const html = JSON.parse(Buffer.from(invokeCmd.input.Payload).toString('utf8')).html;
      expect(html).toContain('Leaky Gut Repair Consult');
      expect(html).toContain('Schedule with a Care Coordinator');
      expect(html).not.toContain('Book your free care coordinator call');
      expect(html).not.toContain('Your intake is in');
      // PatientRecords must never be queried in the old mode.
      expect(sendMock.mock.calls.some((c: any) => c[0].input.TableName === 'PatientRecords')).toBe(false);
    } finally {
      delete process.env.COORDINATOR_MODE;
      vi.resetModules();
    }
  });
});

// Talk/event mode: src=talk-<event> is the drawing's entry record (Contact.sources).
describe('audit-complete handler — talk event src + welcome email', () => {
  const welcome = () => {
    const c = lambdaSendMock.mock.calls.find((x: any) => x[0].input.FunctionName === 'my4mlife-email-sender')![0];
    return JSON.parse(Buffer.from(c.input.Payload).toString('utf8'));
  };
  const contactUpsert = () => sendMock.mock.calls.map((c: any) => c[0].input)
    .find((i: any) => i.TableName === 'Contact' && String(i.UpdateExpression).includes('ADD'));

  beforeEach(() => { process.env.ZOOM_TIME = '7:00 PM CT'; });

  it('adds the lowercased talk tag to Contact.sources (string-set ADD) for a new contact, and firstSource set-once', async () => {
    await handler(evt({ email: 'new-talk@example.com', src: 'Talk-Rotary-Dec', top3: [] }));
    const u = contactUpsert();
    expect(u.UpdateExpression).toMatch(/ADD [^]*#sources :sources/);
    expect([...u.ExpressionAttributeValues[':sources']]).toEqual(['talk-rotary-dec']);
    expect(u.UpdateExpression).toContain('#firstSource = if_not_exists(#firstSource, :firstSource)');
  });

  it('a repeat completer at a new event gets the new tag ADDed (additive, no condition, firstSource not overwritten)', async () => {
    await handler(evt({ email: 'repeat@example.com', src: 'talk-rotary-dec', top3: [] }));
    await handler(evt({ email: 'repeat@example.com', src: 'talk-lions-jan', top3: [] }));
    const ups = sendMock.mock.calls.map((c: any) => c[0].input)
      .filter((i: any) => i.TableName === 'Contact' && String(i.UpdateExpression).includes('ADD'));
    expect(ups).toHaveLength(2);
    expect([...ups[1].ExpressionAttributeValues[':sources']]).toEqual(['talk-lions-jan']);
    expect(ups[1].ConditionExpression).toBeUndefined();
    expect(ups[1].UpdateExpression).toContain('if_not_exists(#firstSource');
    expect(ups[1].UpdateExpression).not.toMatch(/#firstSource = :firstSource/);
  });

  it('reads src from ?src= too', async () => {
    await handler({ ...evt({ email: 'q-talk@example.com', top3: [] }), queryStringParameters: { src: 'talk-rotary-dec' } });
    expect([...contactUpsert().ExpressionAttributeValues[':sources']]).toEqual(['talk-rotary-dec']);
    expect(welcome().html).toContain("You're entered in tonight's signed-book drawing");
  });

  it('event email carries the event block near the top, before the Top 3 card, with the tag on the consult link', async () => {
    await handler(evt({ email: 'ev@example.com', firstName: 'Sam', src: 'talk-rotary-dec', top3: [] }));
    const { html } = welcome();
    expect(html).toContain("You're entered in tonight's signed-book drawing. Winners are drawn at the end of the talk.");
    expect(html).toContain('Join us Mondays at 7:00 PM CT on Zoom with Dr. TJ. Every session is recorded and the recording is emailed to you.');
    expect(html).toContain('We never call unless you ask.');
    expect(html).toContain('https://www.my4mlife.com/consult?src=talk-rotary-dec');
    expect(html.indexOf('signed-book drawing')).toBeLessThan(html.indexOf('Your Top 3 Priorities'));
    expect(html.indexOf('Welcome, Sam')).toBeLessThan(html.indexOf('signed-book drawing'));
  });

  it('ZOOM_TIME=TBD yields the graceful phrase', async () => {
    process.env.ZOOM_TIME = 'TBD';
    await handler(evt({ email: 'tbd@example.com', src: 'talk-x', top3: [] }));
    const { html } = welcome();
    expect(html).toContain('Join us Monday evenings on Zoom with Dr. TJ.');
    expect(html).not.toContain('TBD');
  });

  it('breakdown: 20 answered keeps the "All 20 Questions" card; skipped items get an honest note', async () => {
    const item = (i: number) => ({ id: `q${i}`, label: `Q${i}`, pillar: 'mind', score: 1 });
    await handler(evt({ email: 'all@example.com', top3: [], breakdown: Array.from({ length: 20 }, (_, i) => item(i)), totalScore: 20 }));
    let { html } = welcome();
    expect(html).toContain('All 20 Questions, By Pillar');
    expect(html).not.toContain('Prefer not to say');
    lambdaSendMock.mockClear();
    await handler(evt({ email: 'skip@example.com', top3: [], breakdown: Array.from({ length: 18 }, (_, i) => item(i)), totalScore: 20 }));
    ({ html } = welcome());
    expect(html).toContain('Your Answers, By Pillar');
    expect(html).toContain('on 2 questions; they are left out, and your total is scaled to the 100-point range.');
    expect(html).toContain('Total: 20 / 100');
  });

  it('non-event emails are unchanged: no drawing/Zoom/event consult link', async () => {
    for (const src of [undefined, 'uninsured-decade', 'assessment']) {
      lambdaSendMock.mockClear();
      await handler(evt({ email: 'plain@example.com', src, top3: [] }));
      const { html } = welcome();
      expect(html).not.toContain('signed-book drawing');
      expect(html).not.toContain('on Zoom with Dr. TJ. Every session');
      expect(html).not.toContain('consult?src=');
    }
  });
});

describe('audit-complete handler — org tag (My4MLife at Work)', () => {
  const top3 = [{ id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 }];
  const contactCalls = () => sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Contact').map((c: any) => c[0].input);
  const usersCalls = () => sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users' && c[0].input.UpdateExpression).map((c: any) => c[0].input);

  it('known org: tags the Contact org:<code> and SETs orgCode + peoId on Contact and Users', async () => {
    const email = 'org-known@example.com';
    const res: any = await handler(evt({ email, scores: { gut: 4 }, top3, org: 'test-co' }));
    expect(res.statusCode).toBe(200);
    expect((upsertContact as any).mock.calls[0][1].tags).toEqual(['gut', 'org:test-co']);

    const orgWrite = contactCalls().find((i: any) => Object.values(i.ExpressionAttributeNames ?? {}).includes('orgCode'));
    expect(orgWrite).toBeDefined();
    expect(orgWrite.Key).toEqual({ contactId: cidFor(email) });
    expect(orgWrite.UpdateExpression).toMatch(/^SET /);
    expect(orgWrite.UpdateExpression).toContain('#oc = :oc');
    expect(orgWrite.ExpressionAttributeValues).toMatchObject({ ':oc': 'test-co', ':peo': 'test-peo', ':wg': 'Test Company' });
    expect(JSON.stringify(orgWrite)).not.toMatch(/score|intakeAnswers|auditTop3/);

    const u = usersCalls();
    expect(u).toHaveLength(1);
    expect(Object.values(u[0].ExpressionAttributeNames)).toEqual(expect.arrayContaining(['orgCode', 'peoId']));
    expect(u[0].ExpressionAttributeValues[':orgCode']).toBe('test-co');
    expect(u[0].ExpressionAttributeValues[':peoId']).toBe('test-peo');
  });

  it('org code is case-insensitive', async () => {
    await handler(evt({ email: 'org-case@example.com', scores: {}, top3, org: 'TEST-CO' }));
    expect((upsertContact as any).mock.calls[0][1].tags).toContain('org:test-co');
  });

  it.each(['nope-co', '', 'x', 'bad code!', 'a'.repeat(40), 42, null, { a: 1 }])('ignores unknown/invalid org %j silently', async (org) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res: any = await handler(evt({ email: 'org-bad@example.com', scores: { gut: 4 }, top3, org }));
    expect(res.statusCode).toBe(200);
    expect((upsertContact as any).mock.calls[0][1].tags).toEqual(['gut']);
    expect(contactCalls()).toHaveLength(2);
    // the WorkOrg registry READ is expected; no other call may carry an org tag
    expect(JSON.stringify(sendMock.mock.calls.map((c: any) => c[0].input).filter((i: any) => i?.TableName !== 'WorkOrg'))).not.toMatch(/orgCode|peoId|org:/);
    expect(JSON.stringify([...warn.mock.calls, ...log.mock.calls])).not.toContain('nope-co');
    warn.mockRestore(); log.mockRestore();
  });

  it('no org: exact DynamoDB inputs are unchanged (no extra writes, no org attributes)', async () => {
    await handler(evt({ email: 'org-none@example.com', scores: { gut: 4 }, top3 }));
    expect(contactCalls()).toHaveLength(2);
    expect((upsertContact as any).mock.calls[0][1]).toEqual({
      email: 'org-none@example.com', source: 'assessment', tags: ['gut'], stage: 'protege', protege: true,
      event: { type: 'assessment-complete', at: expect.any(String) },
    });
    const u = usersCalls()[0];
    expect(u.UpdateExpression).not.toMatch(/org|peo/i);
    expect(Object.keys(u.ExpressionAttributeValues).sort()).toEqual(
      [':auditCompletedAt', ':auditTop3', ':createdAt', ':firstName', ':intakeAnswers', ':owner', ':primaryEmail', ':programTrack', ':updatedAt'].sort());
  });

  it('org is a tag only: valid, unknown and absent org give identical account/profile/email/queue behavior', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q';
    const run = async (org: unknown) => {
      sendMock.mockClear(); cognitoSendMock.mockClear(); lambdaSendMock.mockClear(); sqsSendMock.mockClear();
      const body: any = { email: 'parity@example.com', firstName: 'Pat', scores: { gut: 4 }, top3 };
      if (org !== undefined) body.org = org;
      const res: any = await handler(evt(body));
      const strip = (o: any) => JSON.parse(JSON.stringify(o, (k, v) => (['updatedAt', 'createdAt', 'auditCompletedAt', 'at', 'now'].includes(k) || (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) ? 'T' : v)));
      const users = usersCalls()[0];
      return {
        status: res.statusCode,
        cognito: cognitoSendMock.mock.calls.length,
        email: lambdaSendMock.mock.calls.filter((c: any) => c[0].input.FunctionName !== 'coordinator-brief').length,
        sqs: sqsSendMock.mock.calls.length,
        usersAttrs: Object.values(users.ExpressionAttributeNames).filter((n) => n !== 'orgCode' && n !== 'peoId' && n !== 'workStartedAt'),
        tags: (upsertContact as any).mock.calls.at(-1)[1].tags.filter((t: string) => !t.startsWith('org:')),
        strip,
      };
    };
    const { strip: _a, ...none } = await run(undefined);
    const { strip: _b, ...unknown } = await run('nope-co');
    const { strip: _c, ...valid } = await run('test-co');
    expect(unknown).toEqual(none);
    // Work track (TJ 2026-12-04): employees skip the consumer nurture queue; everything else is identical.
    expect(valid).toEqual({ ...none, sqs: 0 });
    expect(none.status).toBe(200);
    expect(none.cognito).toBeGreaterThan(0);
    expect(none.sqs).toBe(1);
  });

  // First signup: AdminGetUser says not found, AdminCreateUser returns the new sub.
  const asNewAccount = () => cognitoSendMock.mockImplementation(async (cmd: any) => {
    if ('TemporaryPassword' in (cmd?.input ?? {})) return { User: { Attributes: [{ Name: 'sub', Value: 'sub-new' }] } };
    throw Object.assign(new Error('nope'), { name: 'UserNotFoundException' });
  });

  it('programTrack: written once via if_not_exists; work for a known org, standard otherwise', async () => {
    asNewAccount();
    await handler(evt({ email: 'pt-work@example.com', scores: {}, top3, org: 'test-co' }));
    let u = usersCalls().at(-1);
    expect(u.UpdateExpression).toContain('#programTrack = :programTrack');
    expect(u.ExpressionAttributeNames['#programTrack']).toBe('programTrack');
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    sendMock.mockClear();
    for (const org of [undefined, 'nope-co']) {
      sendMock.mockClear();
      await handler(evt({ email: 'pt-std@example.com', scores: {}, top3, ...(org ? { org } : {}) }));
      u = usersCalls().at(-1);
      expect(u.UpdateExpression).toContain('#programTrack = if_not_exists(#programTrack, :programTrack)');
      expect(u.ExpressionAttributeValues[':programTrack']).toBe('standard');
    }
  });

  it('programTrack: an existing account joining through a company switches to work and the tag is written', async () => {
    await handler(evt({ email: 'pt-existing@example.com', scores: {}, top3, org: 'test-co' }));
    const u = usersCalls().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(u.ExpressionAttributeValues[':orgCode']).toBe('test-co');
  });

  it('nurture: work signup sends no SQS message; standard signup still does', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q';
    await handler(evt({ email: 'nu-work@example.com', scores: {}, top3, org: 'test-co' }));
    expect(sqsSendMock).not.toHaveBeenCalled();
    await handler(evt({ email: 'nu-std@example.com', scores: {}, top3 }));
    expect(sqsSendMock).toHaveBeenCalledTimes(1);
  });

  const emailCall = () => lambdaSendMock.mock.calls
    .map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString()))
    .find((p: any) => p.kind === 'info');

  it('email: work signup gets the work welcome; standard keeps the consumer subject', async () => {
    await handler(evt({ email: 'em-work@example.com', firstName: 'Pat', scores: { 'gut-microbiome': 4 }, top3, org: 'test-co' }));
    let p = emailCall();
    expect(p.subject).toBe('Welcome to My4MLife at Work: your results and your first step');
    expect(p.html).toContain('Test Company is offering My4MLife at Work to you, free.');
    expect(p.html).toContain('care coordinator');
    expect(p.html).toContain('Download the Book');
    lambdaSendMock.mockClear();
    await handler(evt({ email: 'em-std@example.com', firstName: 'Pat', scores: {}, top3 }));
    p = emailCall();
    expect(p.subject).toBe('Welcome to My4MLife — your results, book, logbook, and app are ready');
    expect(p.html).toContain("You're officially a My4MLife Protégé");
  });

  // Users-table UpdateCommand returns the resulting profile (ReturnValues ALL_NEW).
  const withProfile = (attrs: any) => sendMock.mockImplementation(async (cmd: any) =>
    cmd.input.TableName === 'Users' ? { Attributes: attrs } : {});

  it('track-driven: seed asks for ALL_NEW', async () => {
    await handler(evt({ email: 'rv@example.com', scores: {}, top3 }));
    expect(usersCalls().at(-1).ReturnValues).toBe('ALL_NEW');
  });

  it('track-driven: a work member retaking with no org gets the work email and no SQS', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q';
    withProfile({ programTrack: 'work', orgCode: 'test-co' });
    await handler(evt({ email: 'retake-work@example.com', firstName: 'Pat', scores: {}, top3 }));
    const p = emailCall();
    expect(p.subject).toBe('Welcome to My4MLife at Work: your results and your first step');
    expect(p.html).toContain('Test Company is offering My4MLife at Work to you, free.');
    expect(sqsSendMock).not.toHaveBeenCalled();
  });

  it('retake: work member 30 days in gets the retest email; same-day gets the welcome', async () => {
    withProfile({ programTrack: 'work', orgCode: 'test-co', workStartedAt: new Date(Date.now() - 30 * 86400e3).toISOString() });
    await handler(evt({ email: 'rt1@example.com', firstName: 'Pat', scores: {}, top3 }));
    let p = emailCall();
    expect(p.subject).toBe('Your MindSpan retest: your new results');
    expect(p.html).toContain('Your new results, Pat.');
    expect(p.html).not.toContain('first step this week');
    lambdaSendMock.mockClear();
    withProfile({ programTrack: 'work', orgCode: 'test-co', workStartedAt: new Date(Date.now() - 3600e3).toISOString() });
    await handler(evt({ email: 'rt2@example.com', firstName: 'Pat', scores: {}, top3 }));
    p = emailCall();
    expect(p.subject).toBe('Welcome to My4MLife at Work: your results and your first step');
  });

  it('track-driven: an existing standard member joining via a company gets the standard email and SQS', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q';
    withProfile({ programTrack: 'standard', orgCode: 'test-co' });
    await handler(evt({ email: 'std-org@example.com', firstName: 'Pat', scores: {}, top3, org: 'test-co' }));
    expect(emailCall().subject).toBe('Welcome to My4MLife — your results, book, logbook, and app are ready');
    expect(sqsSendMock).toHaveBeenCalledTimes(1);
  });

  it('track-driven: new account with an org behaves as before (work email, no SQS)', async () => {
    process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q';
    withProfile({ programTrack: 'work', orgCode: 'test-co' });
    await handler(evt({ email: 'new-org@example.com', firstName: 'Pat', scores: {}, top3, org: 'test-co' }));
    expect(emailCall().subject).toContain('at Work');
    expect(sqsSendMock).not.toHaveBeenCalled();
  });

  it('track-driven: company falls back to the current org, then "Your company"', async () => {
    withProfile({ programTrack: 'work', orgCode: 'gone-co' });
    await handler(evt({ email: 'fb1@example.com', scores: {}, top3, org: 'test-co' }));
    expect(emailCall().html).toContain('Test Company is offering');
    lambdaSendMock.mockClear();
    await handler(evt({ email: 'fb2@example.com', scores: {}, top3 }));
    expect(emailCall().html).toContain('Your company is offering');
  });

  it('scores and answers never land on Contact even with an org', async () => {
    await handler(evt({ email: 'org-phi@example.com', scores: { gut: 4 }, top3, org: 'test-co', totalScore: 77, band: 'high' }));
    for (const i of contactCalls()) {
      const blob = JSON.stringify(i);
      for (const banned of ['intakeAnswers', 'auditTop3', '"gut":4', 'totalScore', 'band', '"high"']) expect(blob).not.toContain(banned);
    }
  });
});


describe('audit-complete handler — P7/P8 seams and family/partner signups (amendment 3)', () => {
  const top3 = [{ id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 }];
  const usersCalls = () => sendMock.mock.calls.filter((c: any) => c[0].input.TableName === 'Users' && c[0].input.UpdateExpression).map((c: any) => c[0].input);
  const asNewAccount = () => cognitoSendMock.mockImplementation(async (cmd: any) => {
    if ('TemporaryPassword' in (cmd?.input ?? {})) return { User: { Attributes: [{ Name: 'sub', Value: 'sub-new' }] } };
    throw Object.assign(new Error('nope'), { name: 'UserNotFoundException' });
  });
  beforeEach(() => { resolveFamilyMock.mockClear(); extrasMock.mockClear(); resolveFamilyMock.mockResolvedValue(null); });

  it('no fam/rel: resolveFamily never called; Users expression is exactly the old one', async () => {
    await handler(evt({ email: 'seam-none@example.com', phone: '+15125550123', scores: {}, top3 }));
    expect(resolveFamilyMock).not.toHaveBeenCalled();
    expect(usersCalls()[0].UpdateExpression).toBe('SET #owner = if_not_exists(#owner, :owner), #primaryEmail = if_not_exists(#primaryEmail, :primaryEmail), #firstName = if_not_exists(#firstName, :firstName), #phone = if_not_exists(#phone, :phone), #createdAt = if_not_exists(#createdAt, :createdAt), #programTrack = if_not_exists(#programTrack, :programTrack), #updatedAt = :updatedAt, #auditTop3 = :auditTop3, #auditCompletedAt = :auditCompletedAt, #intakeAnswers = :intakeAnswers');
  });

  it('calls recordSignupExtras once after the seed with the assessment payload', async () => {
    asNewAccount();
    await handler(evt({ email: 'seam-x@example.com', scores: { gut: 4 }, top3, totalScore: 61, band: 'Steady' }));
    expect(extrasMock).toHaveBeenCalledTimes(1);
    expect(extrasMock).toHaveBeenCalledWith({ sub: 'sub-new', takenAt: expect.any(String), score: 61, band: 'Steady', top3, factorScores: { gut: 4 } });
  });

  it('a failure inside recordSignupExtras never fails the signup', async () => {
    extrasMock.mockRejectedValueOnce(new Error('boom'));
    const res: any = await handler(evt({ email: 'seam-fail@example.com', scores: {}, top3 }));
    expect(res.statusCode).toBe(200);
  });

  it('fam: resolveFamily runs before the seed; valid invite = work track, no orgCode/peoId, wins over org', async () => {
    asNewAccount();
    resolveFamilyMock.mockResolvedValueOnce({ code: 'abcd1234', kind: 'spouse' });
    await handler(evt({ email: 'seam-fam@example.com', scores: {}, top3, fam: 'abcd1234', org: 'test-co' }));
    expect(resolveFamilyMock).toHaveBeenCalledWith('abcd1234');
    expect(resolveFamilyMock.mock.invocationCallOrder[0]).toBeLessThan(sendMock.mock.invocationCallOrder[0]);
    const u = usersCalls().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(JSON.stringify(u)).not.toMatch(/orgCode|peoId|test-co|test-peo/);
    expect((upsertContact as any).mock.calls.at(-1)[1].tags).toEqual(['gut']);
  });

  it('fam that does not resolve: standard track and the org is still not applied', async () => {
    asNewAccount();
    await handler(evt({ email: 'seam-fam-bad@example.com', scores: {}, top3, fam: 'zzzzzzzz', org: 'test-co' }));
    const u = usersCalls().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('standard');
    expect(JSON.stringify(u)).not.toMatch(/orgCode|peoId/);
  });

  it("rel:'partner' on a new account = work track, org ignored, no orgCode/peoId anywhere", async () => {
    asNewAccount();
    await handler(evt({ email: 'seam-rel@example.com', scores: {}, top3, rel: 'partner', org: 'test-co' }));
    const u = usersCalls().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(JSON.stringify(sendMock.mock.calls.map((c: any) => c[0].input))).not.toMatch(/orgCode|peoId|org:/);
    expect(resolveFamilyMock).not.toHaveBeenCalled();
  });

  it.each(['Partner', 'spouse', '', 1, true, null])('rel %j is ignored: normal org behavior', async (rel) => {
    asNewAccount();
    await handler(evt({ email: 'seam-rel-bad@example.com', scores: {}, top3, rel, org: 'test-co' }));
    const u = usersCalls().at(-1);
    expect(u.ExpressionAttributeValues[':orgCode']).toBe('test-co');
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
  });

  it('rel:partner on an existing account switches it to work', async () => {
    await handler(evt({ email: 'seam-rel-old@example.com', scores: {}, top3, rel: 'partner' }));
    expect(usersCalls().at(-1).ExpressionAttributeValues[':programTrack']).toBe('work');
  });
});

describe('audit-complete handler — existing accounts switch to At Work via company or spouse/partner links', () => {
  const top3 = [{ id: 'gut-microbiome', label: 'Gut', slug: 'gut', score: 5 }];
  const updates = () => sendMock.mock.calls.filter((c: any) => c[0].input.UpdateExpression).map((c: any) => c[0].input);
  const emailCall = () => lambdaSendMock.mock.calls.map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString())).find((p: any) => p.kind === 'info');
  // Existing account (Cognito default = found). `cur` = its stored tags; Update returns the resulting profile.
  const existing = (cur: any) => sendMock.mockImplementation(async (cmd: any) => {
    const i = cmd.input;
    if (i.TableName !== 'Users') return {};
    if (!i.UpdateExpression) return { Item: cur };
    const v = i.ExpressionAttributeValues;
    const plain = i.UpdateExpression.includes('#programTrack = :programTrack');
    return { Attributes: { programTrack: plain ? v[':programTrack'] : (cur.programTrack ?? 'standard'), orgCode: v[':orgCode'] ?? cur.orgCode } };
  });
  beforeEach(() => { resolveFamilyMock.mockReset(); resolveFamilyMock.mockResolvedValue(null); process.env.NURTURE_QUEUE_URL = 'https://sqs.example/q'; });

  it('existing standard member + company link: track work, orgCode set, At Work email, no SQS', async () => {
    existing({ programTrack: 'standard' });
    await handler(evt({ email: 'sw-org@example.com', firstName: 'Pat', scores: {}, top3, org: 'test-co' }));
    const u = updates().at(-1);
    expect(u.UpdateExpression).toContain('#programTrack = :programTrack');
    expect(u.UpdateExpression).not.toContain('if_not_exists(#programTrack');
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(u.ExpressionAttributeValues[':orgCode']).toBe('test-co');
    expect(u.UpdateExpression).toContain('#workStartedAt = if_not_exists(#workStartedAt, :now)');
    expect(emailCall().subject).toContain('at Work');
    expect(sqsSendMock).not.toHaveBeenCalled();
  });

  it('existing standard member + rel=partner: work, familyTag partner, family privacy line, no SQS', async () => {
    existing({ programTrack: 'standard' });
    await handler(evt({ email: 'sw-rel@example.com', firstName: 'Pat', scores: {}, top3, rel: 'partner' }));
    const u = updates().at(-1);
    expect(u.ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(u.ExpressionAttributeValues[':familyTag']).toBe('partner');
    expect(emailCall().html).toContain('Your results are yours alone. No company ever sees them.');
    expect(sqsSendMock).not.toHaveBeenCalled();
  });

  it('existing company member + rel=partner: keeps the company, no familyTag', async () => {
    existing({ programTrack: 'work', orgCode: 'old-co' });
    await handler(evt({ email: 'sw-keep@example.com', scores: {}, top3, rel: 'partner' }));
    expect(updates().at(-1).ExpressionAttributeValues[':familyTag']).toBeUndefined();
    expect(JSON.stringify(updates().at(-1))).not.toContain('"#orgCode"');
  });

  it('existing family-tagged member + company link: no company tag', async () => {
    existing({ programTrack: 'work', familyTag: 'partner' });
    await handler(evt({ email: 'sw-fam@example.com', scores: {}, top3, org: 'test-co' }));
    expect(updates().at(-1).ExpressionAttributeValues[':orgCode']).toBeUndefined();
    expect(updates().at(-1).ExpressionAttributeValues[':familyTag']).toBeUndefined();
  });

  it('existing standard member + parent invite: stays standard (family tag only), consumer nurture', async () => {
    existing({ programTrack: 'standard' });
    resolveFamilyMock.mockResolvedValue({ code: 'parent-1234', kind: 'parent' });
    await handler(evt({ email: 'sw-parent@example.com', scores: {}, top3, fam: 'parent-1234' }));
    const u = updates().at(-1);
    expect(u.UpdateExpression).toContain('if_not_exists(#programTrack');
    expect(u.ExpressionAttributeValues[':familyKind']).toBe('parent');
    expect(u.UpdateExpression).not.toContain('workStartedAt');
    expect(sqsSendMock).toHaveBeenCalledTimes(1);
  });

  it('existing standard member with no code: unchanged (if_not_exists, no GetItem)', async () => {
    existing({ programTrack: 'standard' });
    await handler(evt({ email: 'sw-none@example.com', scores: {}, top3 }));
    expect(updates().at(-1).UpdateExpression).toContain('if_not_exists(#programTrack');
    expect(sendMock.mock.calls.some((c: any) => c[0].input.ProjectionExpression)).toBe(false);
  });

  it('brand-new account + company link: work, no GetItem', async () => {
    cognitoSendMock.mockImplementation(async (cmd: any) => {
      if ('TemporaryPassword' in (cmd?.input ?? {})) return { User: { Attributes: [{ Name: 'sub', Value: 'sub-new' }] } };
      throw Object.assign(new Error('nope'), { name: 'UserNotFoundException' });
    });
    await handler(evt({ email: 'sw-new@example.com', scores: {}, top3, org: 'test-co' }));
    expect(updates().at(-1).ExpressionAttributeValues[':programTrack']).toBe('work');
    expect(updates().at(-1).UpdateExpression).toContain('workStartedAt');
    expect(sendMock.mock.calls.some((c: any) => c[0].input.ProjectionExpression)).toBe(false);
  });
  it('phone is optional: empty phone is not seeded (no #phone, no :phone)', async () => {
    existing({ programTrack: 'standard' });
    await handler(evt({ email: 'nophone@example.com', firstName: 'Pat', phone: '', scores: {}, top3 }));
    const u = updates().at(-1);
    expect(u.UpdateExpression).not.toContain('#phone');
    expect(u.ExpressionAttributeNames['#phone']).toBeUndefined();
    expect(u.ExpressionAttributeValues[':phone']).toBeUndefined();
  });

  it('phone given: seeded with if_not_exists as before', async () => {
    existing({ programTrack: 'standard' });
    await handler(evt({ email: 'yesphone@example.com', firstName: 'Pat', phone: '+15125550123', scores: {}, top3 }));
    const u = updates().at(-1);
    expect(u.UpdateExpression).toContain('#phone = if_not_exists(#phone, :phone)');
    expect(u.ExpressionAttributeNames['#phone']).toBe('phone');
    expect(u.ExpressionAttributeValues[':phone']).toBe('+15125550123');
  });
});
