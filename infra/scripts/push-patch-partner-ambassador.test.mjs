// node --test infra/scripts/push-patch-partner*.test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { runAmbassador, runAmbassadorTesa, runCreditRefills, ambassadorLinks } from './push-patch-partner-ambassador.mjs';

const META = { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email: 'amb@x.test', business: 'Amb Name' };
const die = (m) => { throw new Error(m); };
const capture = async (fn) => {
  const log = mock.method(console, 'log', () => {});
  try { await fn(); return log.mock.calls.map((c) => c.arguments.join(' ')).join('\n'); } finally { log.mock.restore(); }
};
const flags = (f) => ({ flagVal: (n) => f[n] });

const ambCtx = (apply, { existing = [], argv = ['ambassador', 'amb1'], f = { '--name': 'Amb Name', '--email': 'amb@x.test' } } = {}) => {
  const made = [];
  return { made, tag: '[t]', apply, argv, die, ...flags(f), findCoupon: async (k) => ({ id: `c_${k}` }),
    stripe: { promotionCodes: { list: async () => ({ data: existing }), create: async (p) => { made.push(p); return { id: 'promo_1', active: true, ...p }; } } } };
};

test('ambassador: exact contract metadata, can never discount, both links; dry run creates nothing', async () => {
  const dry = ambCtx(false), out = await capture(() => runAmbassador(dry));
  assert.deepEqual(dry.made, []);
  assert.match(out, /\/go\/glp-1\?ref=AMB1\n/); assert.match(out, /\/go\/push-patch\?ref=AMB1&a=1/);
  const live = ambCtx(true); await capture(() => runAmbassador(live));
  assert.deepEqual(live.made, [{ coupon: 'c_push-patch-partner-50', code: 'AMB1', restrictions: { minimum_amount: 99999999, minimum_amount_currency: 'usd' }, metadata: META }]);
  assert.deepEqual(ambassadorLinks('X1'), { glp: 'https://www.my4mlife.com/go/glp-1?ref=X1', patch: 'https://www.my4mlife.com/go/push-patch?ref=X1&a=1' });
});
test('ambassador: refuses an existing code, a bad code and missing details', async () => {
  await assert.rejects(runAmbassador(ambCtx(true, { existing: [{ id: 'p' }] })), /already exists/);
  await assert.rejects(runAmbassador(ambCtx(true, { argv: ['ambassador', 'a b'] })), /Usage/);
  await assert.rejects(runAmbassador(ambCtx(true, { argv: ['ambassador', '--name'] })), /Usage/);
  await assert.rejects(runAmbassador(ambCtx(true, { f: { '--name': 'A' } })), /Usage/);
});

const AUTH = { refillsAuthorized: 8, refillsUsed: 2, sku: 'glp1-reta', status: 'active', mode: 'on-demand' };
const ORDER = { contactId: 'c1', encounterId: 'g1-1', mode: 'live', email: 'jane@client.test' };
const crCtx = (apply, { order = ORDER, auth = AUTH, codes = [{ code: 'AMB1', active: true, metadata: META }], sub, conflict } = {}) => {
  const writes = [], subs = [];
  return { writes, subs, tag: '[t]', apply, mode: 'live', argv: ['credit-refills', 'amb1'], die, ...flags({ '--order': 'in_live_abcdef' }),
    ddb: { send: async (c) => {
      if (c.constructor.name === 'UpdateCommand') { if (conflict) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); writes.push(c.input); return {}; }
      return { Item: c.input.TableName === 'Orders' ? order : auth && { refillAuth: auth } };
    } },
    stripe: { promotionCodes: { list: async () => ({ data: codes }) }, subscriptions: { retrieve: async (id) => ({ id, status: 'active', metadata: {}, ...sub }), update: async (id, p) => { subs.push([id, p]); } } } };
};

test('credit-refills: dry run writes nothing and shows no identity', async () => {
  const c = crCtx(false), out = await capture(() => runCreditRefills(c));
  assert.deepEqual([c.writes, c.subs], [[], []]);
  assert.match(out, /\$50 per future paid refill/); assert.match(out, /WOULD set refillAuth\.partnerRef/);
  assert.doesNotMatch(out, /jane|client\.test|amb@/i);
});
test('credit-refills on-demand: one conditional update of partnerRef only; Orders and counters untouched', async () => {
  const c = crCtx(true); await capture(() => runCreditRefills(c));
  assert.equal(c.writes.length, 1); assert.deepEqual(c.subs, []);
  const w = c.writes[0];
  assert.equal(w.TableName, 'PatientRecords');
  assert.deepEqual(w.Key, { contactId: 'c1', sk: 'encounter#g1-1' });
  assert.equal(w.UpdateExpression, 'SET refillAuth.partnerRef = :c, updatedAt = :now');
  assert.match(w.ConditionExpression, /attribute_exists\(refillAuth\) AND \(attribute_not_exists\(refillAuth\.partnerRef\) OR refillAuth\.partnerRef = :c\)/);
  assert.equal(w.ExpressionAttributeValues[':c'], 'AMB1');
});
test('credit-refills auto-ship: also sets the subscription metadata; a rerun finishes a half-done run', async () => {
  const c = crCtx(true, { auth: { ...AUTH, mode: 'auto', subscriptionId: 'sub_1' } }); await capture(() => runCreditRefills(c));
  assert.equal(c.writes.length, 1); assert.deepEqual(c.subs, [['sub_1', { metadata: { partnerRef: 'AMB1' } }]]);
  const half = crCtx(true, { auth: { ...AUTH, partnerRef: 'AMB1', subscriptionId: 'sub_1' } }); await capture(() => runCreditRefills(half));
  assert.equal(half.writes.length, 0); assert.equal(half.subs.length, 1);
  const done = crCtx(true, { auth: { ...AUTH, partnerRef: 'AMB1' } });
  assert.match(await capture(() => runCreditRefills(done)), /nothing to do/);
});
test('credit-refills refusals write nothing', async () => {
  const cases = [
    [{ codes: [] }, /not an active partner code/], [{ codes: [{ active: true, metadata: {} }] }, /not an active partner code/],
    [{ order: null }, /order not found/], [{ order: { ...ORDER, mode: 'test' } }, /use --mode test/], [{ order: { ...ORDER, encounterId: undefined } }, /no encounterId/],
    [{ auth: null }, /no refill authorization/], [{ auth: { ...AUTH, partnerRef: 'HERITAGE' } }, /already credited to HERITAGE/],
    [{ auth: { ...AUTH, subscriptionId: 'sub_1' }, sub: { metadata: { partnerRef: 'HERITAGE' } } }, /subscription is already credited to HERITAGE/],
    [{ order: { ...ORDER, email: 'AMB@x.test' } }, /would earn \$0/], [{ conflict: true }, /changed while this ran/],
  ];
  for (const [o, re] of cases) {
    const c = crCtx(true, o);
    await capture(() => assert.rejects(runCreditRefills(c), re));
    assert.deepEqual([c.writes, c.subs], [[], []], String(re));
  }
});

const TESA = { ...META, commissionTesa: '25' };
test('credit-refills on a stack says what each kind of box pays', async () => {
  const go = (sku, metadata = TESA) => capture(() => runCreditRefills(crCtx(false, { auth: { ...AUTH, sku, product: sku }, codes: [{ code: 'AMB1', active: true, metadata }] })));
  assert.match(await go('glp1-sema-tesa'), /: \$75 per future paid refill\./);
  assert.match(await go('glp1-sema-super'), /: \$75 per future paid refill, \$175 when the box has a patch set\./);
  const c = crCtx(true, { auth: { ...AUTH, sku: 'glp1-sema-super' }, codes: [{ code: 'AMB1', active: true, metadata: { partner: 'true', commission: '200' } }] });
  await capture(() => assert.rejects(runCreditRefills(c), /would earn \$0/)); assert.deepEqual(c.writes, []);
});

const tesaCtx = (apply, { codes = [{ id: 'promo_1', code: 'AMB1', active: true, metadata: META }], usd = '25', argv = ['ambassador-tesa', 'amb1'] } = {}) => {
  const updates = [];
  return { updates, tag: '[t]', apply, argv, die, ...flags({ '--usd': usd }), stripe: { promotionCodes: { list: async () => ({ data: codes }), update: async (id, p) => { updates.push([id, p]); return { id }; } } } };
};
test('ambassador-tesa: dry run by default, --apply sets only commissionTesa, a rerun does nothing', async () => {
  const dry = tesaCtx(false); assert.match(await capture(() => runAmbassadorTesa(dry)), /WOULD set commissionTesa 0 -> 25 on AMB1/); assert.deepEqual(dry.updates, []);
  const live = tesaCtx(true), out = await capture(() => runAmbassadorTesa(live));
  assert.deepEqual(live.updates, [['promo_1', { metadata: { commissionTesa: '25' } }]]); assert.match(out, /\$75 per tesamorelin stack box, \$175 per super stack box with a patch set/); assert.doesNotMatch(out, /amb@|Amb Name/);
  const again = tesaCtx(true, { codes: [{ id: 'promo_1', code: 'AMB1', active: true, metadata: TESA }] }); assert.match(await capture(() => runAmbassadorTesa(again)), /nothing to do/); assert.deepEqual(again.updates, []);
});
test('ambassador-tesa: refuses anything that is not an active ambassador code, and bad amounts', async () => {
  for (const codes of [[], [{ id: 'h', active: true, metadata: { partner: 'true', commission: '200' } }], [{ id: 'p', active: true, metadata: {} }], [{ id: 'o', active: false, metadata: META }]]) {
    const c = tesaCtx(true, { codes }); await assert.rejects(runAmbassadorTesa(c), /not an active ambassador code/); assert.deepEqual(c.updates, []);
  }
  for (const usd of [undefined, '', '-5', '2.5', '--apply', '500']) { const c = tesaCtx(true, { usd: usd ?? null }); await assert.rejects(runAmbassadorTesa(c), /Usage/); assert.deepEqual(c.updates, []); }
  await assert.rejects(runAmbassadorTesa(tesaCtx(true, { argv: ['ambassador-tesa', '--usd'] })), /Usage/);
});
test('new ambassador codes do not get commissionTesa (the signed agreement does not cover it yet)', async () => {
  const live = ambCtx(true); await capture(() => runAmbassador(live)); assert.equal('commissionTesa' in live.made[0].metadata, false);
});
