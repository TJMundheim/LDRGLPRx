import { describe, it, expect, beforeEach, vi } from 'vitest';

type Row = { code: string; inviterId: string; kind: string };
let rows: Row[] = [];
const sendMock = vi.fn(async (cmd: any) => {
  const i = cmd.input;
  if (cmd.kind === 'query') return { Items: rows.filter((r) => r.inviterId === i.ExpressionAttributeValues[':s']) };
  if (cmd.kind === 'put') {
    if (rows.some((r) => r.code === i.Item.code)) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
    rows.push(i.Item);
  }
  return {};
});
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (c: any) => sendMock(c) }) },
  QueryCommand: class { kind = 'query'; constructor(public input: any) {} },
  PutCommand: class { kind = 'put'; constructor(public input: any) {} },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));

import { handler } from './handler';

const evt = (sub: string | undefined, kind?: string) => ({
  requestContext: { authorizer: { jwt: { claims: sub ? { sub } : {} } } },
  queryStringParameters: kind ? { kind } : {},
}) as any;
const call = async (sub: string | undefined, kind?: string) => {
  const r: any = await handler(evt(sub, kind));
  return { status: r.statusCode, body: JSON.parse(r.body) };
};

beforeEach(() => { rows = []; sendMock.mockClear(); });

describe('GET /api/work/family-link', () => {
  it('401 without a JWT sub', async () => {
    expect((await call(undefined, 'spouse')).status).toBe(401);
  });
  it('400 for a missing or bad kind', async () => {
    for (const k of [undefined, 'cousin', 'SPOUSE', '']) expect((await call('u1', k)).status).toBe(400);
  });
  it('returns the join url with only the code: no org, company or email', async () => {
    const { status, body } = await call('u1', 'spouse');
    expect(status).toBe(200);
    expect(body.url).toMatch(/^https:\/\/www\.my4mlife\.com\/work\/join\?fam=[a-z0-9]{8,12}$/);
    expect(body.url).not.toMatch(/org=|@|company/);
    expect(rows).toEqual([{ code: expect.any(String), inviterId: 'u1', kind: 'spouse', createdAt: expect.any(String) }]);
  });
  it('same member and kind always gets the same code; kinds and members differ', async () => {
    const a = (await call('u1', 'spouse')).body.url;
    expect((await call('u1', 'spouse')).body.url).toBe(a);
    expect((await call('u1', 'parent')).body.url).not.toBe(a);
    expect((await call('u2', 'spouse')).body.url).not.toBe(a);
    expect(rows).toHaveLength(3);
  });
  it('at most 3 codes per member', async () => {
    rows = ['a1', 'a2', 'a3'].map((c) => ({ code: c + 'aaaaaaaa', inviterId: 'u1', kind: 'other' }));
    expect((await call('u1', 'spouse')).status).toBe(409);
    expect(rows).toHaveLength(3);
  });
  it('never logs the user id or code on failure', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    sendMock.mockRejectedValueOnce(new Error('boom u1'));
    expect((await call('u1', 'spouse')).status).toBe(500);
    expect(JSON.stringify(err.mock.calls)).not.toContain('u1');
    err.mockRestore();
  });
});
