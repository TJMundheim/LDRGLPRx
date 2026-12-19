// Which fields a tracking stamp writes: a stack's patch set has its own, so the GLP half is never marked shipped.
import { describe, it, expect, vi, beforeEach } from 'vitest';
const { ddb } = vi.hoisted(() => ({ ddb: vi.fn() }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({ DynamoDBDocumentClient: { from: () => ({ send: ddb }) }, GetCommand: class { constructor(public input: any) {} }, UpdateCommand: class { constructor(public input: any) {} } }));
import { stamp, unstamp } from './store';
beforeEach(() => { ddb.mockReset().mockResolvedValue({}); });
const run = async (sk: string) => { await stamp('c', sk, '1Z', 'UPS', 'now'); await unstamp('c', sk, '1Z'); return ddb.mock.calls.map((c) => c[0].input); };

it('plain Push Patch: same write as before', async () => {
  const [a, b] = await run('encounter#pp-1');
  expect(a).toMatchObject({ UpdateExpression: 'SET trackingNumber = :t, carrier = :c, shippedAt = :a, updatedAt = :a', ConditionExpression: 'attribute_not_exists(trackingNumber) AND #st = :s', ExpressionAttributeValues: { ':t': '1Z', ':c': 'UPS', ':a': 'now', ':s': 'script-written' } });
  expect(b.UpdateExpression).toBe('REMOVE trackingNumber, carrier, shippedAt');
});
describe.each(['encounter#g1-1', 'encounter#rx-rf-in_1'])('%s', (sk) => {
  it('patch fields only, and only when a patch order went out', async () => {
    const [a, b] = await run(sk);
    expect(a).toMatchObject({ Key: { contactId: 'c', sk }, UpdateExpression: 'SET patchTrackingNumber = :t, patchCarrier = :k, patchShippedAt = :now, updatedAt = :now', ConditionExpression: 'attribute_not_exists(patchTrackingNumber) AND attribute_exists(patchOrderAt)', ExpressionAttributeValues: { ':t': '1Z', ':k': 'UPS', ':now': 'now' } });
    expect(a).not.toHaveProperty('ExpressionAttributeNames');
    expect(b.UpdateExpression).toBe('REMOVE patchTrackingNumber, patchCarrier, patchShippedAt');
  });
});
