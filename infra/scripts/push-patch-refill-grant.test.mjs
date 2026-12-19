// node --test infra/scripts/push-patch-refill-grant.test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from './push-patch-refill-lib.mjs';
import { runGrant } from './push-patch-refill-grant.mjs';

const SHIP = { name: 'Jane Client', line1: '1 A St', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' };
const SP = { amountCents: 30000, onceId: 'price_o', recurringId: 'price_r' };
const OLD = { refillsAuthorized: 2, refillsUsed: 2, sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, expiresAt: '2027-12-01T00:00:00.000Z', authorizedBy: 'Dr A', authorizedAt: '2026-12-01T00:00:00.000Z', status: 'exhausted',
  mode: 'auto', subscriptionId: 'sub_1', partnerRef: 'AMB1', specialPrice: SP, shipTo: SHIP, shipToUpdatedAt: '2026-12-02T00:00:00.000Z', lastShippedAt: '2026-12-03T00:00:00.000Z', remindersSent: 1, reReviewSentAt: '2026-12-04T00:00:00.000Z' };
const GLP = { lane: 'glp1', sku: 'glp1-reta', state: 'script-written', sessionId: 'cs_live_1', refillAuth: OLD };

async function grant(args = [], { enc = GLP, apply = true, sub = { status: 'active' }, session = {}, conflict } = {}) {
  const writes = [], lines = [], log = mock.method(console, 'log', (...a) => lines.push(a.join(' ')));
  const o = parseArgs(['grant', '--contact', 'c1', '--encounter', 'enc-1', '--refills', '6', '--authorized-by', 'Dr A', ...(enc.lane === 'glp1' ? ['--product', enc.sku] : []), ...args, ...(apply ? ['--apply'] : [])]);
  let mode;
  try {
    await runGrant({ o, die: (m) => { throw new Error(m); },
      getStripe: async (m) => { mode = m; return { checkout: { sessions: { retrieve: async () => session } }, subscriptions: { retrieve: async () => sub }, promotionCodes: { retrieve: async () => ({ code: 'AMB1', metadata: { partner: 'true' } }) } }; },
      ddb: { send: async (c) => { if (c.constructor.name === 'GetCommand') return { Item: enc }; if (conflict) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); writes.push(c.input); return {}; } } });
  } finally { log.mock.restore(); }
  const out = lines.join('\n');
  assert.doesNotMatch(out, /Jane|1 A St|78701/); // never the patient's name or address
  return { writes, out, mode, auth: writes[0]?.ExpressionAttributeValues[':a'] };
}

test('more GLP refills: fresh count and date, everything the patient already had is kept and printed', async () => {
  const { auth, out, writes } = await grant();
  assert.deepEqual([auth.refillsAuthorized, auth.refillsUsed, auth.status, auth.sku, auth.product, auth.intervalDays], [6, 0, 'active', 'glp1-reta', 'glp1-reta', 28]);
  assert.deepEqual([auth.specialPrice, auth.partnerRef, auth.mode, auth.subscriptionId, auth.shipTo, auth.shipToUpdatedAt, auth.lastShippedAt, auth.remindersSent], [SP, 'AMB1', 'auto', 'sub_1', SHIP, OLD.shipToUpdatedAt, OLD.lastShippedAt, 1]);
  assert.equal('reReviewSentAt' in auth, false); // so the next re-review email can go out again
  assert.match(out, /KEPT .*special refill price \$300\.00.*partner AMB1.*auto-ship sub_1.*shipping address/s);
  assert.match(writes[0].ConditionExpression, /#state IN \(:sw, :fu\) AND attribute_not_exists\(refundStatus\) AND refillAuth = :old/); assert.deepEqual(writes[0].ExpressionAttributeValues[':old'], OLD);
});
test('dry run writes nothing but prints what would be kept', async () => {
  const { writes, out } = await grant([], { apply: false });
  assert.deepEqual(writes, []); assert.match(out, /KEPT/); assert.match(out, /DRY RUN/);
});
test('explicit overrides: --drop and --partner-ref', async () => {
  const { auth, out } = await grant(['--drop', 'special-price,auto-ship,ship-to', '--partner-ref', 'amb2']);
  for (const k of ['specialPrice', 'subscriptionId', 'shipTo', 'shipToUpdatedAt']) assert.equal(k in auth, false, k);
  assert.deepEqual([auth.mode, auth.partnerRef], ['on-demand', 'AMB2']); assert.match(out, /DROPPED .*special refill price/);
  assert.equal('partnerRef' in (await grant(['--drop', 'partner'])).auth, false);
  await assert.rejects(grant(['--drop', 'price']), /--drop/); await assert.rejects(grant(['--drop', 'partner', '--partner-ref', 'AMB2']), /--partner-ref/);
});
test('an ended auto-ship is never carried over silently; one that is ending is pointed out', async () => {
  await assert.rejects(grant([], { sub: { status: 'canceled' } }), /--drop auto-ship/);
  assert.equal((await grant(['--drop', 'auto-ship'], { sub: { status: 'canceled' } })).auth.mode, 'on-demand');
  assert.match((await grant([], { sub: { status: 'active', cancel_at_period_end: true } })).out, /set to end/);
});
test('first grant on a GLP order: partner from the quote, else from the original session (typed code included)', async () => {
  const bare = { ...GLP, refillAuth: undefined };
  const q = await grant([], { enc: { ...bare, quote: { partnerRef: 'AMB1' } } });
  assert.equal(q.auth.partnerRef, 'AMB1'); assert.equal(q.auth.mode, 'on-demand'); assert.match(q.writes[0].ConditionExpression, /attribute_not_exists\(refillAuth\)/); assert.equal(':old' in q.writes[0].ExpressionAttributeValues, false);
  const typed = await grant([], { enc: bare, session: { metadata: { q_promotionCodeId: 'promo_1' } } });
  assert.equal(typed.auth.partnerRef, 'AMB1'); assert.equal(typed.mode, 'live');
  await assert.rejects(grant(['--mode', 'test'], { enc: bare }), /original session is live/);
});
test('patch grants keep their rules and use the typed code fallback', async () => {
  const patch = { lane: 'push-patch', sku: 'push-patch-glow', state: 'script-written', shipTo: SHIP, sessionId: 'cs_test_1' };
  const { auth, writes } = await grant([], { enc: patch, session: { metadata: { q_promotionCodeId: 'promo_1' } } });
  assert.deepEqual([auth.partnerRef, auth.intervalWeeks, auth.refillsAuthorized], ['AMB1', 6, 6]); assert.match(writes[0].ConditionExpression, /#state = :sw AND/);
  await assert.rejects(grant([], { enc: { ...patch, sessionId: undefined } }), /no sessionId/);
});
test('the special price belongs to one product and is not carried to another', async () => {
  const { auth, out } = await grant([], { enc: { ...GLP, refillAuth: { ...OLD, product: 'glp1-sema', sku: 'glp1-sema', mode: 'on-demand', subscriptionId: undefined } } });
  assert.equal('specialPrice' in auth, false); assert.match(out, /DROPPED .*special refill price/);
});
test('refusals: not approved, or changed while running', async () => {
  await assert.rejects(grant([], { enc: { ...GLP, state: 'sent-to-provider' } }), /Refusing/);
  await assert.rejects(grant([], { conflict: true }), /nothing was written/);
});
test('a GLP stack keeps counting boxes when refills are granted again; a first grant and other products carry no base', async () => {
  const stack = (o) => ({ ...GLP, sku: 'glp1-reta-super', refillAuth: { ...OLD, sku: 'glp1-reta-super', product: 'glp1-reta-super', specialPrice: undefined, ...o } });
  const a = await grant([], { enc: stack({ refillsUsed: 2 }) });
  assert.deepEqual([a.auth.boxBase, a.auth.refillsUsed], [2, 0]); assert.match(a.out, /next box is 4/);
  assert.equal((await grant([], { enc: stack({ boxBase: 2, refillsUsed: 3 }) })).auth.boxBase, 5);
  assert.equal((await grant([], { enc: stack({ boxBase: 2, refillsUsed: 0 }) })).auth.boxBase, 2);
  assert.equal('boxBase' in (await grant([], { enc: stack({ refillsUsed: 0 }) })).auth, false);
  assert.equal('boxBase' in (await grant([], { enc: { ...GLP, sku: 'glp1-reta-super', refillAuth: undefined } })).auth, false);
  assert.equal('boxBase' in (await grant()).auth, false); // plain GLP
});
