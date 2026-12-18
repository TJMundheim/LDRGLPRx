// node --test infra/scripts/push-patch-partner*.test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { monthBounds, monthRows, uniquePartners, partnerCents } from './push-patch-partner-month.mjs';
import { renderStatement, runStatements } from './push-patch-partner-statements.mjs';
import { run } from './push-patch-partner.mjs';
import { isConnectDisabled, transferParams, runOnboard, runPay } from './push-patch-partner-connect.mjs';

const partner = { id: 'promo_a', code: 'GLOWSPA', metadata: { partner: 'true', business: 'Glow Spa', email: 'owner@glow.test', commission: '150' } };
const credit = (orderId, iso, sku, cents = 15000, extra = {}) => ({ code: 'GLOWSPA', orderId, at: Date.parse(iso), sku, cents, gross: 20000, refunded: false, ...extra });
const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');

test('monthBounds: America/Chicago month edges, CDT and CST', () => {
  const b = monthBounds('2026-10'); // CDT (UTC-5) all month; ends before the Nov 1 midnight CT
  assert.equal(b.gte, Date.parse('2026-10-01T05:00:00Z') / 1000);
  assert.equal(b.lte, Date.parse('2026-11-01T05:00:00Z') / 1000 - 1);
  const d = monthBounds('2026-11'); // Nov 1 is CDT, Dec 1 is CST (UTC-6)
  assert.equal(d.gte, Date.parse('2026-11-01T05:00:00Z') / 1000);
  assert.equal(d.lte, Date.parse('2026-12-01T06:00:00Z') / 1000 - 1);
  assert.equal(monthBounds('2026-12').lte, Date.parse('2027-01-01T06:00:00Z') / 1000 - 1);
});

test('monthBounds rejects bad input', () => {
  for (const m of ['2026-13', '2026-1', 'oct', undefined]) assert.throws(() => monthBounds(m), /YYYY-MM/);
});

test('monthRows: only this partner, earning, not refunded, sorted; date in CT, general product only, id suffix, commission', () => {
  const rows = monthRows(partner, [
    credit('cs_live_abcdef123456', '2026-11-01T03:30:00Z', 'push-patch-enhanced-glow'), // Oct 31 22:30 CT
    credit('in_zzzzzz654321', '2026-10-05T15:00:00Z', 'glp1-reta'),
    credit('in_other', '2026-10-05T15:00:00Z', 'x', 15000, { code: 'OTHER' }),
    credit('in_refunded', '2026-10-05T15:00:00Z', 'x', 15000, { refunded: true }),
    credit('in_disputed', '2026-10-05T15:00:00Z', 'x', 15000, { held: true }),
    credit('in_zero', '2026-10-05T15:00:00Z', 'x', 0),
  ]);
  assert.deepEqual(rows, [
    { date: '2026-10-05', product: 'GLP order', orderRef: '654321', cents: 15000 },
    { date: '2026-10-31', product: 'Push Patch order', orderRef: '123456', cents: 15000 },
  ]);
  assert.equal(partnerCents(rows), 30000);
  assert.equal(monthRows(partner, [credit('in_x', '2026-10-05T15:00:00Z', 'mystery')])[0].product, 'My4MLife order');
});

test('uniquePartners: a reused word appears once, active code first', () => {
  const p = (id, active) => ({ id, code: 'GLOWSPA', active, metadata: { partner: 'true' } });
  assert.deepEqual(uniquePartners([p('old', false), p('new', true)]).map((x) => x.id), ['new']);
});

test('renderStatement: rows, total, payment line, and never any client identity', () => {
  const rows = monthRows(partner, [credit('in_654321', '2026-10-05T15:00:00Z', 'glp1-reta'), credit('in_123456', '2026-10-31T15:00:00Z', 'push-patch-nad-motsc-ghk')]);
  const s = renderStatement(partner, rows, '2026-10');
  assert.match(s.subject, /October 2026/);
  assert.match(s.subject, /Glow Spa/);
  assert.equal(s.to, 'owner@glow.test');
  for (const part of [s.text, s.html]) {
    assert.match(part, /2026-10-05/);
    assert.match(part, /GLP order/); assert.match(part, /Push Patch order/);
    assert.doesNotMatch(part, /reta|glp1|metabolic|nad|mots|ghk/i); // an ambassador never learns the medicine or blend
    assert.match(part, /654321/);
    assert.match(part, /\$300\.00/);
    assert.match(part, /Payment by the 15th via Stripe\./);
    assert.doesNotMatch(part, /jane|Jane|client\.test/);
  }
});

test('renderStatement escapes the business name in html', () => {
  const s = renderStatement({ ...partner, metadata: { ...partner.metadata, business: '<b>X&Y</b>' } }, [], '2026-10');
  assert.doesNotMatch(s.html, /<b>X/);
});

test('isConnectDisabled recognizes the Stripe signup error only', () => {
  assert.equal(isConnectDisabled({ type: 'StripeInvalidRequestError', message: "You can only create new accounts if you've signed up for Connect, which you can do at https://dashboard.stripe.com/connect." }), true);
  assert.equal(isConnectDisabled({ type: 'StripeInvalidRequestError', message: 'No such account: acct_1' }), false);
  assert.equal(isConnectDisabled(new Error('boom')), false);
});

test('transferParams: amount, destination, description, metadata, idempotency key', () => {
  const { params, opts } = transferParams(partner, 'acct_123', { amount: 30000, gross: 30000, subtracted: 0, subtractedIds: [], waivedIds: [] }, '2026-10');
  assert.deepEqual(params, { amount: 30000, currency: 'usd', destination: 'acct_123', description: 'My4MLife partner commissions 2026-10 (GLOWSPA)', metadata: { code: 'GLOWSPA', month: '2026-10', gross: '300.00', subtracted: '0.00' } });
  assert.deepEqual(opts, { idempotencyKey: 'GLOWSPA-2026-10' });
});

// --- flows against a fake Stripe ---
const list = (items) => ({ [Symbol.asyncIterator]: async function* () { yield* items; } });
const usd = (c) => `$${(c / 100).toFixed(2)}`;
const order = (o = {}) => ({ orderId: 'in_x_abcdef', createdAt: '2026-10-05T15:00:00.000Z', paymentStatus: 'paid', skuId: 'push-patch-enhanced-glow', amountUSD: 200, email: 'jane@client.test', partnerCode: 'GLOWSPA', partnerCommissionUSD: 150, ...o });
const fakeDdb = (Items) => ({ send: async () => ({ Items }) });
const fake = (over = {}) => {
  const calls = [];
  return { calls, accounts: { create: async (p) => { calls.push(['accounts.create', p]); return { id: 'acct_1' }; }, retrieve: async () => ({ payouts_enabled: true, capabilities: { transfers: 'active' } }) },
    accountLinks: { create: async (p) => { calls.push(['accountLinks.create', p]); return { url: 'https://connect.stripe.test/x' }; } },
    promotionCodes: { list: () => list([partner]), update: async (id, p) => { calls.push(['promotionCodes.update', id, p]); } },
    transfers: { list: () => list([]), create: async (p, o) => { calls.push(['transfers.create', p, o]); return { id: 'tr_1' }; } },
    invoices: { retrieve: async () => ({ charge: { id: 'ch_1', amount_refunded: 0 } }) }, ...over };
};
const ctx = (stripe, apply, flags = {}, orders = [order()]) => ({ stripe, mode: 'live', ddb: fakeDdb(orders), tag: '[t]', apply, usd, die: (m) => { throw new Error(m); }, argv: ['connect-onboard', 'glowspa'], root: new URL('../..', import.meta.url).pathname.replace(/\/$/, ''), flagVal: (n) => flags[n], has: (n) => n in flags });

test('connect-onboard dry run writes nothing; apply creates account, link, saves metadata', async () => {
  const dry = fake(); await runOnboard(ctx(dry, false));
  assert.deepEqual(dry.calls, []);
  const live = fake(); await runOnboard(ctx(live, true));
  assert.deepEqual(live.calls.map((c) => c[0]), ['accounts.create', 'accountLinks.create', 'promotionCodes.update']);
  assert.equal(live.calls[0][1].type, 'express');
  assert.equal(live.calls[1][1].type, 'account_onboarding');
  assert.deepEqual(live.calls[2], ['promotionCodes.update', 'promo_a', { metadata: { connectAccountId: 'acct_1', connectOnboardingUrl: 'https://connect.stripe.test/x' } }]);
});

test('connect-onboard reuses an existing connectAccountId', async () => {
  const s = fake({ promotionCodes: { list: () => list([{ ...partner, metadata: { ...partner.metadata, connectAccountId: 'acct_9' } }]), update: async () => {} } });
  await runOnboard(ctx(s, true));
  assert.deepEqual(s.calls.map((c) => c[0]), ['accountLinks.create']);
  assert.equal(s.calls[0][1].account, 'acct_9');
});

test('connect disabled -> prints the TJ message and exits 3', async () => {
  const exit = mock.method(process, 'exit', (c) => { throw new Error(`exit:${c}`); });
  const err = mock.method(console, 'error', () => {});
  const s = fake({ accounts: { create: async () => { throw Object.assign(new Error("You can only create new accounts if you've signed up for Connect"), { type: 'StripeInvalidRequestError' }); } } });
  await assert.rejects(runOnboard(ctx(s, true)), /exit:3/);
  assert.match(err.mock.calls[0].arguments[0], /Stripe Dashboard → Connect → Get started/);
  exit.mock.restore(); err.mock.restore();
});

test('payouts --pay: skips partners without Connect, transfers with idempotency key when applied', async () => {
  const noConnect = fake(); await runPay(ctx(noConnect, true, { '--month': '2026-10' }));
  assert.deepEqual(noConnect.calls, []);
  const withConnect = fake({ promotionCodes: { list: () => list([{ ...partner, metadata: { ...partner.metadata, connectAccountId: 'acct_9' } }]) } });
  await runPay(ctx(withConnect, false, { '--month': '2026-10' }));
  assert.deepEqual(withConnect.calls, []);
  await runPay(ctx(withConnect, true, { '--month': '2026-10' }));
  assert.equal(withConnect.calls[0][1].amount, 15000);
  assert.deepEqual(withConnect.calls[0][2], { idempotencyKey: 'GLOWSPA-2026-10' });
});

test('payouts --pay skips a month already transferred', async () => {
  const s = fake({ promotionCodes: { list: () => list([{ ...partner, metadata: { ...partner.metadata, connectAccountId: 'acct_9' } }]) }, transfers: { list: () => list([{ id: 'tr_0', amount: 15000, created: 1793600000, metadata: { code: 'GLOWSPA', month: '2026-10' } }]), create: async () => { throw new Error('should not transfer'); } } });
  await runPay(ctx(s, true, { '--month': '2026-10' }));
});

test('payouts --pay: an approval order, a renewal and a one-box refill all pay; month edges are Chicago time', async () => {
  const s = fake({ promotionCodes: { list: () => list([{ ...partner, metadata: { ...partner.metadata, connectAccountId: 'acct_9' } }]) },
    checkout: { sessions: { retrieve: async () => ({ payment_intent: { latest_charge: { id: 'ch_2', amount_refunded: 0 } } }) } } });
  await runPay(ctx(s, true, { '--month': '2026-10' }, [order(), order({ orderId: 'in_renewal', kind: 'push-patch-refill', partnerCommissionUSD: 50 }),
    order({ orderId: 'cs_onebox', kind: 'push-patch-refill', partnerCommissionUSD: 50, createdAt: '2026-11-01T04:59:59.500Z' }), order({ orderId: 'in_nov', createdAt: '2026-11-01T05:00:00.000Z' })]));
  assert.equal(s.calls[0][1].amount, 25000);
});

test('payouts --pay --apply refuses a month that is not over (one transfer per month)', async () => {
  const s = fake({ promotionCodes: { list: () => list([{ ...partner, metadata: { ...partner.metadata, connectAccountId: 'acct_9' } }]) } });
  await assert.rejects(runPay(ctx(s, true, { '--month': '2999-01' })), /not over yet/);
  assert.deepEqual(s.calls, []);
});

test('statements and payouts print no client identity', async () => {
  const log = mock.method(console, 'log', () => {});
  const c = { ...ctx(fake(), false, { '--month': '2026-10' }), cmd: 'statements', chicagoTime: () => 0 };
  await run(c); await run({ ...c, cmd: 'payouts' });
  const out = log.mock.calls.map((x) => x.arguments.join(' ')).join('\n');
  log.mock.restore();
  assert.match(out, /Push Patch order/); assert.doesNotMatch(out, /enhanced/i); assert.match(out, /TOTAL commission owed: \$150\.00/);
  assert.doesNotMatch(out, /jane|client\.test/i);
});

test('statements --send refuses a month that has not ended, before reading or sending anything', async () => {
  const boom = { promotionCodes: { list: () => { throw new Error('should not read'); } } };
  await assert.rejects(runStatements(ctx(boom, false, { '--month': '2999-01', '--send': true })), /not over yet/);
  const log = mock.method(console, 'log', () => {});
  await runStatements(ctx(fake(), false, { '--month': '2999-01' })); // a preview is fine any time
  log.mock.restore();
});
