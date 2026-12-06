import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('../../work-challenge-board/src/data', () => ({
  getUser: vi.fn(async (id: string) => (id === 'fam' ? { id } : id === 'famorg' ? { id, orgCode: 'test-co', peoId: 'test-peo', familyTag: 'abc12345' } : { id, orgCode: 'test-co', peoId: 'test-peo' })),
  metricRows: vi.fn(async () => []),
}));
const mem = new Map<string, { teams: Record<string, { name: string; joinCode: string }>; members: Record<string, string> }>();
vi.mock('./store', () => ({
  loadOrg: vi.fn(async (o: string) => {
    const m = mem.get(o) ?? { teams: {}, members: {} };
    return { teams: Object.entries(m.teams).map(([teamId, t]) => ({ teamId, ...t })), members: Object.entries(m.members).map(([userId, teamId]) => ({ userId, teamId })) };
  }),
  putTeam: vi.fn(async (o: string, id: string, t: { name: string; joinCode: string }, u: string) => {
    const m = mem.get(o) ?? { teams: {}, members: {} }; m.teams[id] = t; m.members[u] = id; mem.set(o, m);
  }),
  putMember: vi.fn(async (o: string, id: string, u: string) => { mem.get(o)!.members[u] = id; }),
  delMember: vi.fn(async (o: string, id: string, u: string) => { delete mem.get(o)!.members[u]; }),
}));
import { handler } from './handler';

const ev = (sub: string | undefined, method: string, body?: unknown) => ({
  requestContext: { authorizer: { jwt: { claims: sub ? { sub } : {} } }, http: { method } },
  rawPath: method === 'GET' ? '/api/work/team-board' : '/api/work/team',
  body: body ? JSON.stringify(body) : undefined,
}) as never;
const run = async (e: never) => { const r = await handler(e) as { statusCode: number; headers?: Record<string, string>; body: string }; return { ...r, json: JSON.parse(r.body) }; };

describe('handler', () => {
  beforeEach(() => mem.clear());
  it('401 without a JWT', async () => {
    expect((await run(ev(undefined, 'POST', { action: 'create' }))).statusCode).toBe(401);
  });
  it('family member gets 403 on POST and an empty board on GET', async () => {
    expect((await run(ev('fam', 'POST', { action: 'create', name: 'X' }))).statusCode).toBe(403);
    expect((await run(ev('fam', 'GET'))).json).toEqual({ teams: [], mine: null });
  });
  it('legacy family-tagged account that also carries an orgCode is still a family member (403)', async () => {
    expect((await run(ev('famorg', 'POST', { action: 'create', name: 'X' }))).statusCode).toBe(403);
    expect((await run(ev('famorg', 'GET'))).json).toEqual({ teams: [], mine: null });
  });
  it('create returns a join code; creator is one team only', async () => {
    const r = await run(ev('u1', 'POST', { action: 'create', name: 'Alpha', evil: 1 }));
    expect(r.statusCode).toBe(200);
    expect(r.json.joinCode).toMatch(/^[A-Z0-9]{6}$/);
    expect((await run(ev('u1', 'POST', { action: 'create', name: 'Again' }))).statusCode).toBe(409);
  });
  it('join by code works once per member, leave frees the member', async () => {
    const { json } = await run(ev('u1', 'POST', { action: 'create', name: 'Alpha' }));
    expect((await run(ev('u2', 'POST', { action: 'join', code: 'NOPE00' }))).statusCode).toBe(404);
    expect((await run(ev('u2', 'POST', { action: 'join', code: json.joinCode }))).statusCode).toBe(200);
    expect((await run(ev('u2', 'POST', { action: 'join', code: json.joinCode }))).statusCode).toBe(409);
    expect((await run(ev('u2', 'POST', { action: 'leave' }))).statusCode).toBe(200);
    expect((await run(ev('u2', 'POST', { action: 'join', code: json.joinCode }))).statusCode).toBe(200);
  });
  it('GET returns the member board, cached private 60s, no user ids', async () => {
    await run(ev('u1', 'POST', { action: 'create', name: 'Alpha' }));
    const r = await run(ev('u1', 'GET'));
    expect(r.headers?.['cache-control']).toBe('private, max-age=60');
    expect(r.json.mine).toMatchObject({ name: 'Alpha', status: 'warming-up' });
    expect(r.body).not.toContain('u1');
  });
});
