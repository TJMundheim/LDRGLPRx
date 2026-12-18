// node --test infra/scripts/push-patch-partner*.test.mjs   (payouts --pay: isolation, clawbacks, differences, manual transfers)
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { runPay } from './push-patch-partner-connect.mjs';
import { parseClawbackFlags } from './push-patch-partner-plan.mjs';

const list = (items) => ({ [Symbol.asyncIterator]: async function* () { yield* items; } });
const sec = (iso) => Date.parse(iso) / 1000;
const person = (code, o = {}) => ({ id: `promo_${code}`, code, active: true, metadata: { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email: `${code}@x.test`, business: 'Amb Name', connectAccountId: `acct_${code}`, ...o } });
const row = (code, orderId, createdAt = '2026-11-10T15:00:00.000Z', o = {}) => ({ orderId, createdAt, paymentStatus: 'paid', skuId: 'glp1-reta', amountUSD: 395, email: 'jane@client.test', partnerCode: code, partnerRef: code, partnerCommissionUSD: 50, ...o });
const OCT = '2026-10-10T15:00:00.000Z';
const tr = (code, month, created, o = {}) => ({ id: `tr_${month}`, amount: 5000, amount_reversed: 0, created: sec(created), destination: `acct_${code}`, metadata: { code, month }, ...o });

// refunds: { orderId: ISO date of a full refund }. transfers: rows already in Stripe.
function world({ partners = [person('AMB1')], orders = [row('AMB1', 'in_nov111')], transfers = [], refunds = {}, accounts = {}, reject = {} } = {}) {
  const made = [], lines = [], exits = [];
  const stripe = {
    promotionCodes: { list: () => list(partners) },
    accounts: { retrieve: async (id) => accounts[id] ?? { payouts_enabled: true, capabilities: { transfers: 'active' } } },
    transfers: { list: ({ destination }) => list([...transfers].reverse().filter((t) => t.destination === destination)),
      create: async (p, o) => { if (reject[p.destination]) throw new Error(reject[p.destination]); made.push([p, o]); const t = { id: `tr_new${made.length}`, ...p, created: sec('2026-12-05T15:00:00Z') }; transfers.push(t); return t; } },
    invoices: { retrieve: async (id) => ({ charge: { id: `ch_${id}`, created: sec(orders.find((o) => o.orderId === id).createdAt), amount_refunded: 0, refunded: !!refunds[id] } }) },
    refunds: { list: ({ charge }) => list([{ created: sec(refunds[charge.slice(3)]) }]) }, disputes: { list: () => list([]) },
  };
  const pay = async (month, args = [], apply = true) => {
    const log = mock.method(console, 'log', (...a) => lines.push(a.join(' '))), argv = ['payouts', '--pay', '--month', month, ...args];
    lines.length = 0; exits.length = 0;
    try { await runPay({ stripe, mode: 'live', tag: '[t]', apply, argv, ddb: { send: async () => ({ Items: orders }) }, usd: (c) => `$${(c / 100).toFixed(2)}`, die: (m) => { throw new Error(m); },
      flagVal: (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined), setExit: (c) => exits.push(c) }); } finally { log.mock.restore(); }
    const out = lines.join('\n');
    assert.doesNotMatch(out, /jane|client\.test|x\.test|Amb Name|glp1-reta/i);
    return { out, exit: exits[0] ?? 0 };
  };
  return { made, pay };
}
const CLAW = { orders: [row('AMB1', 'in_oct111', OCT), row('AMB1', 'in_nov111'), row('AMB1', 'in_nov222')], refunds: { in_oct111: '2026-11-04T15:00:00Z' } };
const clawed = () => world({ ...CLAW, transfers: [tr('AMB1', '2026-10', '2026-11-02T15:00:00Z')] });

test('one rejected transfer does not stop the next partner; the failure is listed and the exit code is 1', async () => {
  const w = world({ partners: [person('AMB1'), person('AMB2')], orders: [row('AMB1', 'in_a'), row('AMB2', 'in_b')], reject: { acct_AMB1: 'Insufficient funds' } });
  const r = await w.pay('2026-11');
  assert.deepEqual(w.made.map(([p]) => p.destination), ['acct_AMB2']);
  assert.match(r.out, /NEEDS ATTENTION[\s\S]*AMB1: .*Insufficient funds/); assert.equal(r.exit, 1);
});

test('unfinished Connect onboarding is reported as not ready and never attempted', async () => {
  for (const acct of [{ payouts_enabled: false, capabilities: { transfers: 'active' } }, { payouts_enabled: true, capabilities: { transfers: 'inactive' } }, { payouts_enabled: false }]) {
    const w = world({ accounts: { acct_AMB1: acct } }), r = await w.pay('2026-11');
    assert.deepEqual(w.made, []); assert.match(r.out, /Not ready .*AMB1 \(\$50\.00 owed/); assert.equal(r.exit, 0);
  }
});

test('an open clawback blocks the payout until it is subtracted or waived', async () => {
  const w = clawed(), r = await w.pay('2026-11');
  assert.deepEqual(w.made, []); assert.equal(r.exit, 1);
  assert.match(r.out, /order \.\.\.oct111 {2}\$50\.00 {2}paid in 2026-10/); assert.match(r.out, /--subtract AMB1=50/); assert.match(r.out, /--waive AMB1/);
});

test('--subtract pays the rest, records it on the transfer, and the same clawback is never taken twice', async () => {
  const w = clawed(), r = await w.pay('2026-11', ['--subtract', 'amb1=50']);
  assert.equal(r.exit, 0); assert.match(r.out, /TRANSFERRED \$50\.00 .*\$100\.00 earned, \$50\.00 subtracted/);
  const [p, o] = w.made[0];
  assert.equal(p.amount, 5000); assert.deepEqual(o, { idempotencyKey: 'AMB1-2026-11' });
  assert.deepEqual(p.metadata, { code: 'AMB1', month: '2026-11', gross: '100.00', subtracted: '50.00', subtracted_order_1: 'in_oct111' });
  const again = await w.pay('2026-11'); // already paid, nothing differs
  assert.equal(again.exit, 0); assert.match(again.out, /already transferred/); assert.doesNotMatch(again.out, /REFUNDED OR DISPUTED/); assert.equal(w.made.length, 1);
});

test('--waive pays in full and records the waived order', async () => {
  const w = clawed(), r = await w.pay('2026-11', ['--waive', 'AMB1']);
  assert.equal(r.exit, 0); assert.equal(w.made[0][0].amount, 10000); assert.equal(w.made[0][0].metadata.waived_order_1, 'in_oct111'); assert.equal(w.made[0][0].metadata.subtracted, '0.00');
});

test('a subtraction that does not match the open clawback, or has none, or leaves nothing to pay, is refused', async () => {
  const bad = async (w, args, re) => { const r = await w.pay('2026-11', args); assert.deepEqual(w.made, []); assert.equal(r.exit, 1); assert.match(r.out, re); };
  await bad(clawed(), ['--subtract', 'AMB1=40'], /open clawback is \$50\.00/);
  await bad(world(), ['--subtract', 'AMB1=50'], /no open clawback/);
  await bad(world({ ...CLAW, orders: CLAW.orders.slice(0, 2), transfers: [tr('AMB1', '2026-10', '2026-11-02T15:00:00Z')] }), ['--subtract', 'AMB1=50'], /settle .* by hand/i);
  for (const args of [['--subtract', 'NOPE=50'], ['--waive', 'NOPE']]) await assert.rejects(clawed().pay('2026-11', args), /no partner code NOPE/);
});

test('parseClawbackFlags: repeatable, strict', () => {
  const f = parseClawbackFlags(['--subtract', 'AMB1=50', '--subtract', 'amb2=12.50', '--waive', 'AMB3']);
  assert.deepEqual([...f.subtract], [['AMB1', 5000], ['AMB2', 1250]]); assert.deepEqual([...f.waive], ['AMB3']);
  for (const a of [['--subtract', 'AMB1'], ['--subtract', 'AMB1=-5'], ['--subtract', 'AMB1=0'], ['--subtract'], ['--waive'], ['--waive', '--apply'], ['--subtract', 'AMB1=5', '--subtract', 'AMB1=6'], ['--subtract', 'AMB1=5', '--waive', 'AMB1']]) assert.throws(() => parseClawbackFlags(a), /--subtract|--waive/, a.join(' '));
});

test('a transfer made by hand (no metadata) in the period skips the partner loudly, until it is labelled', async () => {
  const hand = { id: 'tr_hand', amount: 5000, amount_reversed: 0, created: sec('2026-12-02T15:00:00Z'), destination: 'acct_AMB1', metadata: {} };
  const w = world({ transfers: [hand] }), r = await w.pay('2026-11');
  assert.deepEqual(w.made, []); assert.equal(r.exit, 1); assert.match(r.out, /\*\*\* AMB1: .*tr_hand[\s\S]*\$50\.00[\s\S]*metadata/);
  hand.metadata = { code: 'AMB1', month: '2026-11' };
  const after = await w.pay('2026-11'); assert.equal(after.exit, 0); assert.match(after.out, /already transferred/); assert.deepEqual(w.made, []);
  const old = world({ transfers: [{ ...hand, metadata: {}, created: sec('2026-10-15T15:00:00Z') }] }); // before the period
  assert.equal((await old.pay('2026-11')).exit, 0); assert.equal(old.made.length, 1);
});

test('a paid month that now owes more or less prints the difference, exits 1 and is never auto-paid', async () => {
  const more = world({ orders: [row('AMB1', 'in_a'), row('AMB1', 'in_b')], transfers: [tr('AMB1', '2026-11', '2026-12-02T15:00:00Z')] }), m = await more.pay('2026-11');
  assert.deepEqual(more.made, []); assert.equal(m.exit, 1); assert.match(m.out, /AMB1.*\$50\.00 MORE/);
  const less = world({ transfers: [tr('AMB1', '2026-11', '2026-12-02T15:00:00Z', { amount: 10000 })] }), l = await less.pay('2026-11');
  assert.equal(l.exit, 1); assert.match(l.out, /AMB1.*\$50\.00 LESS/);
  // Paying the difference by hand, labelled with the same month, settles it.
  const settled = world({ orders: [row('AMB1', 'in_a'), row('AMB1', 'in_b')], transfers: [tr('AMB1', '2026-11', '2026-12-02T15:00:00Z'), tr('AMB1', '2026-11', '2026-12-04T15:00:00Z', { id: 'tr_diff' })] });
  assert.equal((await settled.pay('2026-11')).exit, 0);
});

test('a refund after the payout is a clawback, not a difference; a dry run transfers nothing', async () => {
  const w = world({ orders: [row('AMB1', 'in_nov111')], transfers: [tr('AMB1', '2026-11', '2026-12-02T15:00:00Z')], refunds: { in_nov111: '2026-12-08T15:00:00Z' } }), r = await w.pay('2026-11');
  assert.match(r.out, /order \.\.\.nov111/); assert.doesNotMatch(r.out, /MORE|LESS/);
  const dry = clawed(), d = await dry.pay('2026-11', ['--subtract', 'AMB1=50'], false);
  assert.deepEqual(dry.made, []); assert.match(d.out, /WOULD transfer \$50\.00/);
});
