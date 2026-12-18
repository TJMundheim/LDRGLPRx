// node --test infra/scripts/push-patch-refill-price.test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { runRefillPrice, specialParams } from './push-patch-refill-price.mjs';

const list = (items) => ({ [Symbol.asyncIterator]: async function* () { yield* items; } });
const AUTH = { refillsAuthorized: 8, refillsUsed: 1, sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, status: 'active', mode: 'on-demand' };
const ORDER = { contactId: 'c1', encounterId: 'g1-1', mode: 'live', email: 'jane@client.test' };
const made = (kind, o = {}) => ({ id: `price_old_${kind}`, active: true, recurring: null, ...specialParams('glp1-reta', kind, 30000, 28, 'prod_1'), ...o });
const ctx = (apply, { usd = '300', order = ORDER, auth = AUTH, existing = [], listCents = 39500, conflict } = {}) => {
  const writes = [], created = [];
  return { writes, created, tag: '[t]', apply, mode: 'live', die: (m) => { throw new Error(m); }, flagVal: (n) => ({ '--order': 'in_live_abcdef', '--usd': usd })[n],
    ddb: { send: async (c) => {
      if (c.constructor.name === 'UpdateCommand') { if (conflict) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); writes.push(c.input); return {}; }
      return { Item: c.input.TableName === 'Orders' ? order : auth && { refillAuth: auth } };
    } },
    stripe: { prices: {
      list: (q) => (q.lookup_keys ? Promise.resolve({ data: listCents ? [{ id: 'price_list', product: 'prod_1', unit_amount: listCents }] : [] }) : list(existing)),
      create: async (p, o) => { created.push([p, o]); return { id: `price_new_${p.recurring ? 'recurring' : 'once'}`, ...p }; } } } };
};
const run = async (c) => { const log = mock.method(console, 'log', () => {}); try { await runRefillPrice(c); return log.mock.calls.map((x) => x.arguments.join(' ')).join('\n'); } finally { log.mock.restore(); } };

test('price params: same product, no lookup key, renewals every 28 days, no patient data', () => {
  assert.deepEqual(specialParams('glp1-reta', 'recurring', 30000, 28, 'prod_1'), { product: 'prod_1', currency: 'usd', unit_amount: 30000, metadata: { kind: 'refill-special', product: 'glp1-reta' }, recurring: { interval: 'day', interval_count: 28 } });
  assert.equal('recurring' in specialParams('glp1-reta', 'once', 30000, 28, 'prod_1'), false);
});
test('dry run: no Stripe or database writes, no identity shown', async () => {
  const c = ctx(false), out = await run(c);
  assert.deepEqual([c.writes, c.created], [[], []]);
  assert.match(out, /\$300\.00/); assert.match(out, /WOULD/); assert.doesNotMatch(out, /jane|client\.test/);
});
test('apply: creates both prices, then one conditional write of specialPrice only', async () => {
  const c = ctx(true); await run(c);
  assert.equal(c.created.length, 2); assert.ok(c.created.every(([p, o]) => o.idempotencyKey && !p.lookup_key));
  assert.equal(c.writes.length, 1);
  const w = c.writes[0];
  assert.deepEqual(w.Key, { contactId: 'c1', sk: 'encounter#g1-1' });
  assert.equal(w.UpdateExpression, 'SET refillAuth.specialPrice = :sp, updatedAt = :now');
  assert.match(w.ConditionExpression, /^attribute_exists\(refillAuth\) AND /);
  assert.deepEqual(w.ExpressionAttributeValues[':sp'], { amountCents: 30000, onceId: 'price_new_once', recurringId: 'price_new_recurring' });
});
test('reuses matching prices; ignores the catalog price, other amounts and other intervals', async () => {
  const c = ctx(true, { existing: [made('once', { id: 'a', metadata: {} }), made('once', { id: 'b', unit_amount: 29900 }), made('recurring', { id: 'c', recurring: { interval: 'day', interval_count: 30 } }), made('once'), made('recurring')] });
  await run(c);
  assert.deepEqual(c.created, []);
  assert.deepEqual(c.writes[0].ExpressionAttributeValues[':sp'], { amountCents: 30000, onceId: 'price_old_once', recurringId: 'price_old_recurring' });
});
test('already set: nothing to do', async () => {
  const c = ctx(true, { existing: [made('once'), made('recurring')], auth: { ...AUTH, specialPrice: { amountCents: 30000, onceId: 'price_old_once', recurringId: 'price_old_recurring' } } });
  assert.match(await run(c), /nothing to do/); assert.deepEqual(c.writes, []);
});
test('refusals write nothing', async () => {
  for (const [o, re] of [[{ usd: '0' }, /Usage/], [{ usd: '3x' }, /Usage/], [{ usd: '395' }, /not below the list price/], [{ order: null }, /order not found/], [{ auth: null }, /no refill authorization/],
    [{ auth: { ...AUTH, fulfillment: undefined, product: undefined } }, /only for pharmacy refills/], [{ auth: { ...AUTH, mode: 'auto', subscriptionId: 'sub_1' } }, /already on auto-ship/], [{ listCents: 0 }, /no live list price/]]) {
    const c = ctx(true, o);
    await assert.rejects(run(c), re); assert.deepEqual([c.writes, c.created], [[], []]);
  }
  const c = ctx(true, { conflict: true }); await assert.rejects(run(c), /changed while this ran/);
});
