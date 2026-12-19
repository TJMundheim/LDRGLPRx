import { describe, it, expect, beforeEach, vi } from 'vitest';

const send = vi.hoisted(() => vi.fn());
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send }) },
  QueryCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
import { deriveContactId } from '@my4mlife/contact-id';
import { activeOrderWarnings } from './active-orders';

const NOW = new Date('2026-12-20T18:00:00Z');
const EMAIL = 'jane@example.com', CID = deriveContactId(EMAIL);
const auth = (o: any = {}) => ({ status: 'active', mode: 'auto', refillsUsed: 1, refillsAuthorized: 8, expiresAt: '2027-09-02T00:00:00.000Z', authorizedAt: '2026-09-02T15:00:00.000Z', product: 'glp1-sema', sku: 'glp1-sema', ...o });
const glp = (o: any = {}) => ({ sk: 'encounter#g1-cs_live_old', lane: 'glp1', sku: 'glp1-sema', sessionId: 'cs_live_old', state: 'script-written', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'live', createdAt: '2026-09-01T15:00:00.000Z', refillAuth: auth(), ...o });
const patch = (o: any = {}) => ({ ...glp(), sk: 'encounter#pp-cs_live_pp', lane: 'push-patch', sku: 'push-patch-nad-motsc-ghk', refillAuth: auth({ product: undefined, sku: 'push-patch-nad-motsc-ghk' }), ...o });
const find = (Items: any[], o: any = {}) => { send.mockImplementation(async (c: any) => ({ Items: c.input.ExpressionAttributeValues[':c'] === (o.at ?? CID) ? Items : [] })); return activeOrderWarnings({ contactId: CID, emails: [EMAIL], encounterId: 'g1-cs_live_new', sku: 'glp1-tirzep', mode: 'live', now: NOW, ...o }); };

beforeEach(() => { send.mockReset(); });

describe('a patient who already has a GLP', () => {
  it('auto-ship on: names the product, the plan and the date', async () => {
    expect(await find([glp()])).toEqual(['ALREADY HAS AN ACTIVE GLP: GLP-1 · Sema (semaglutide), auto-ship on, since Sep 2, 2026. Approving this adds a second GLP unless the first is stopped.']);
  });
  it.each([
    ['refills left', { refillAuth: auth({ mode: 'on-demand' }) }, 'refills left, since Sep 2, 2026'],
    ['paused', { refillAuth: auth({ status: 'paused' }) }, 'auto-ship paused, since Sep 2, 2026'],
    ['waiting for review', { refillAuth: undefined, state: 'sent-to-provider', chargeStatus: 'awaiting-approval' }, 'another order waiting for review, since Sep 1, 2026'],
    ['paid up front, waiting for review', { refillAuth: undefined, state: 'sent-to-provider', paymentFlow: undefined, chargeStatus: undefined, stripeMode: undefined }, 'another order waiting for review, since Sep 1, 2026'],
    ['approved, card not through yet', { refillAuth: undefined, chargeStatus: 'failed' }, 'approved, payment not finished, since Sep 1, 2026'],
    ['no refills, box sent lately', { refillAuth: undefined, createdAt: '2026-12-10T15:00:00.000Z' }, 'a box ordered in the last 4 weeks, since Dec 10, 2026'],
    ['refills used up, box sent lately', { refillAuth: auth({ status: 'exhausted', refillsUsed: 8, lastShippedAt: '2026-12-01T15:00:00.000Z' }) }, 'a box ordered in the last 4 weeks, since Sep 2, 2026'],
    ['an authorization added to another kind of visit', { lane: undefined, sku: undefined, paymentFlow: undefined, state: 'fulfilled', refillAuth: auth() }, 'auto-ship on, since Sep 2, 2026'],
  ])('%s', async (_n, o, want) => {
    expect((await find([glp(o)])).join()).toContain(`ALREADY HAS AN ACTIVE GLP: GLP-1 · Sema (semaglutide), ${want}.`);
  });
  it('a stack counts, by its own name, and two active GLPs give two lines', async () => {
    const r = await find([glp(), glp({ sk: 'encounter#g1-b', sku: 'glp1-reta-super', refillAuth: auth({ product: 'glp1-reta-super' }) })]);
    expect(r).toHaveLength(2);
    expect(r[1]).toContain('ACTIVE GLP: Super Stack with GLP-3 · Reta, auto-ship on');
  });
});

describe('nothing to warn about', () => {
  it.each([
    ['no orders', []], ['this same order', [glp({ sk: 'encounter#g1-cs_live_new', state: 'sent-to-provider' })]],
    ['declined', [glp({ state: 'declined', chargeStatus: 'not-charged', refillAuth: undefined })]], ['closed after failed cards', [glp({ chargeStatus: 'closed', refillAuth: undefined })]],
    ['refunded', [glp({ refundStatus: 'refunded' })]], ['cancelled', [glp({ refillAuth: auth({ status: 'cancelled' }) })]],
    ['expired', [glp({ refillAuth: auth({ expiresAt: '2026-12-01T00:00:00.000Z' }) })]], ['refills used up long ago', [glp({ refillAuth: auth({ refillsUsed: 8, lastShippedAt: '2026-11-01T15:00:00.000Z' }) })]],
    ['a $2 test order', [glp({ testOrder: true })]], ['a Stripe test order', [glp({ stripeMode: 'test' })]], ['an older Stripe test order', [glp({ stripeMode: undefined, paymentFlow: undefined, sessionId: 'cs_test_x' })]],
    ['a shipped refill (its first order speaks for it)', [glp({ sk: 'encounter#rx-rf-1', refillOf: 'g1-x', refillAuth: undefined, paymentFlow: undefined, state: 'pharmacy-order-pending', createdAt: '2026-12-18T15:00:00.000Z' })]],
    ['a Push Patch, on a plain GLP', [patch()]], ['another prescription', [glp({ lane: 'gut', sku: 'gut-brain-rx', refillAuth: auth({ product: 'gut-brain-rx', sku: 'gut-brain-rx' }) })]],
  ])('%s', async (_n, items) => { expect(await find(items)).toEqual([]); });
  it('a Push Patch on a tesamorelin stack', async () => { expect(await find([patch()], { sku: 'glp1-sema-tesa' })).toEqual([]); });
  it('a live order when this one is a Stripe test', async () => { expect(await find([glp()], { mode: 'test' })).toEqual([]); });
});

it('a paid refill that could not ship and went to review counts', async () => {
  expect((await find([glp({ sk: 'encounter#rx-rf-1', refillOf: 'g1-x', refillBlockedReason: 'expired', refillAuth: undefined, paymentFlow: undefined, chargeStatus: undefined, state: 'sent-to-provider' })])).join()).toContain('waiting for review');
});

describe('a super stack also looks for a Push Patch', () => {
  it.each([[{}, 'auto-ship on, since Sep 2, 2026'], [{ refillAuth: undefined, state: 'sent-to-provider', chargeStatus: 'awaiting-approval' }, 'another order waiting for review, since Sep 1, 2026'], [{ refillAuth: undefined, createdAt: '2026-11-15T15:00:00.000Z' }, 'a box ordered in the last 6 weeks, since Nov 15, 2026']])('%j', async (o, want) => {
    expect(await find([patch(o)], { sku: 'glp1-sema-super' })).toEqual([`ALREADY HAS AN ACTIVE PUSH PATCH: Push Patch (Metabolic), ${want}. Approving this adds more patches unless the first is stopped.`]);
  });
  it('both', async () => { expect(await find([patch(), glp()], { sku: 'glp1-sema-super' })).toHaveLength(2); });
});

describe('the lookup itself', () => {
  it('a failed read says so, names no one and throws nothing', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockRejectedValue(Object.assign(new Error('jane@example.com secret'), { name: 'ThrottlingException' }));
    const a = { contactId: CID, emails: [EMAIL], encounterId: 'g1-n', sku: 'glp1-sema', mode: 'live' as const, now: NOW };
    expect(await activeOrderWarnings(a)).toEqual(['WARNING: could not check for an existing GLP order. Check this patient’s other orders before approving.']);
    expect(await activeOrderWarnings({ ...a, sku: 'glp1-sema-super' })).toEqual(['WARNING: could not check for an existing GLP order or Push Patch. Check this patient’s other orders before approving.']);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/jane|secret/); log.mockRestore();
  });
  it('a row it cannot read is a failed check, not a pass', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await find([glp({ createdAt: 'x', refillAuth: auth({ authorizedAt: undefined }) })])).join()).toMatch(/ACTIVE GLP: .* auto-ship on\. Approving|could not check/);
    log.mockRestore();
  });
  it('reads every page, consistently, and never asks for health data or an address', async () => {
    send.mockResolvedValueOnce({ Items: [], LastEvaluatedKey: { k: 1 } }).mockResolvedValueOnce({ Items: [glp()] });
    expect(await activeOrderWarnings({ contactId: CID, emails: [EMAIL], encounterId: 'g1-n', sku: 'glp1-sema', mode: 'live', now: NOW })).toHaveLength(1);
    const [a, b] = send.mock.calls.map((c) => c[0].input);
    expect(b.ExclusiveStartKey).toEqual({ k: 1 });
    expect(a).toMatchObject({ ConsistentRead: true, TableName: 'PatientRecords' });
    const names = Object.values(a.ExpressionAttributeNames);
    for (const no of ['shipTo', 'dose', 'quote', 'paymentMethodId', 'health']) expect(names).not.toContain(no);
    for (const n of Object.keys(a.ExpressionAttributeNames)) expect(a.ProjectionExpression).toContain(n); // DynamoDB rejects an unused name
  });
  it('an order kept under another id is found through the email, in any case; the same id is read once', async () => {
    expect(await find([glp()], { contactId: 'app-user-1', emails: [' Jane@Example.com ', undefined] })).toHaveLength(1);
    expect(send).toHaveBeenCalledTimes(2);
    send.mockClear();
    await find([], { emails: [EMAIL, 'JANE@example.com', null] });
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('one id that fails does not hide what the other one found', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockImplementation(async (c: any) => { if (c.input.ExpressionAttributeValues[':c'] === 'app-user-1') throw new Error('x'); return { Items: [glp()] }; });
    const r = await activeOrderWarnings({ contactId: 'app-user-1', emails: [EMAIL], encounterId: 'g1-n', sku: 'glp1-sema', mode: 'live', now: NOW });
    expect(r).toHaveLength(2); expect(r[1]).toContain('could not check'); log.mockRestore();
  });
});
