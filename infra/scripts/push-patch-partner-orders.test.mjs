// node --test infra/scripts/push-patch-partner*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOrders, inRange, stripeOrder, fullyRefunded, creditOrders, owed } from './push-patch-partner-orders.mjs';
import { refundsAfterPayout, warningLines } from './push-patch-partner-refunds.mjs';

const list = (items) => ({ [Symbol.asyncIterator]: async function* () { yield* items; } });
const AMB = { id: 'promo_k', code: 'AMB1', active: true, metadata: { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email: 'amb@x.test', connectAccountId: 'acct_k' } };
const HERITAGE = { id: 'promo_h', code: 'HERITAGE', active: true, metadata: { partner: 'true', clientDiscount: '0', commission: '200' } };
const GLOW = { id: 'promo_g', code: 'GLOW', active: true, metadata: { partner: 'true', clientDiscount: '50', commission: '150' } };
const partners = [AMB, HERITAGE, GLOW];
const row = (o = {}) => ({ orderId: 'in_aaaaaa', createdAt: '2027-01-05T15:00:00.000Z', paymentStatus: 'paid', skuId: 'glp1-reta', amountUSD: 345, email: 'jane@client.test', partnerCode: 'AMB1', partnerRef: 'AMB1', partnerCommissionUSD: 50, ...o });
const ok = { id: 'ch_1', amount_refunded: 0 };
const fake = ({ charge = ok, session = {}, ...over } = {}) => ({
  checkout: { sessions: { retrieve: async () => ({ payment_intent: { latest_charge: charge }, ...session }) } },
  refunds: { list: () => list([]) }, disputes: { list: () => list([]) },
  invoices: { retrieve: async () => ({ charge }), list: () => list([{ billing_reason: 'subscription_cycle', charge: { id: 'ch_cycle' } }, { billing_reason: 'subscription_create', charge }]) },
  ...over });
const credits = (orders, stripe = fake()) => creditOrders({ stripe, partners, orders });

test('loadOrders follows every page and asks only for paid rows of the chosen mode', async () => {
  const seen = [];
  const ddb = { send: async (c) => { seen.push(c.input); return seen.length === 1 ? { Items: [1], LastEvaluatedKey: { orderId: 'x' } } : { Items: [2] }; } };
  assert.deepEqual(await loadOrders({ ddb, mode: 'live' }), [1, 2]);
  assert.deepEqual(seen[1].ExclusiveStartKey, { orderId: 'x' });
  assert.deepEqual(seen[0].ExpressionAttributeValues, { ':m': 'live', ':paid': 'paid' });
});

test('inRange: inclusive seconds, millisecond safe', () => {
  const at = (s) => ({ createdAt: s });
  assert.equal(inRange([at('2027-01-01T06:00:00.000Z'), at('2027-01-01T05:59:59.999Z'), at('2027-02-01T05:59:59.999Z'), at('2027-02-01T06:00:00.000Z')],
    { gte: Date.parse('2027-01-01T06:00:00Z') / 1000, lte: Date.parse('2027-02-01T06:00:00Z') / 1000 - 1 }).length, 2);
});

test('stripeOrder finds the charge for cs_, in_ and sub_ ids, and refuses anything else', async () => {
  for (const id of ['cs_1', 'in_1', 'sub_1']) assert.equal((await stripeOrder(fake(), id)).charge.id, 'ch_1', id);
  const subscriptionCheckout = fake({ session: { payment_intent: null, invoice: { charge: { id: 'ch_inv' } } } });
  assert.equal((await stripeOrder(subscriptionCheckout, 'cs_2')).charge.id, 'ch_inv');
  await assert.rejects(stripeOrder(fake(), 'pi_1'), /unknown order id type/);
});

test('fullyRefunded: full yes, partial no', () => {
  assert.equal(fullyRefunded({ refunded: true }, 100), true);
  assert.equal(fullyRefunded({ amount_refunded: 100 }, 100), true);
  assert.equal(fullyRefunded({ amount_refunded: 99 }, 100), false);
  assert.equal(fullyRefunded(undefined, 100), false);
});

test('recorded commissions are used as stored, whatever the order id type; no identity in a credit', async () => {
  const c = await credits([row(), row({ orderId: 'sub_bbbbbb' }), row({ orderId: 'cs_cccccc', kind: 'push-patch-refill', skuId: undefined, sku: 'glp1-reta' }), row({ orderId: 'in_patch', skuId: 'push-patch-glow', partnerCommissionUSD: 100 })]);
  assert.deepEqual(c.map((x) => x.cents), [5000, 5000, 5000, 10000]);
  assert.equal(c.some((x) => x.review), false);
  assert.doesNotMatch(JSON.stringify(c), /jane|client\.test/);
});

test('fully refunded orders are marked and not owed, for each id type', async () => {
  const s = fake({ charge: { id: 'ch_1', refunded: true, amount_refunded: 34500 } });
  for (const orderId of ['cs_1', 'in_1', 'sub_1']) assert.deepEqual(owed(await credits([row({ orderId })], s)), [], orderId);
});

test('checkout-era rows with no partner fields count exactly once, from the session', async () => {
  const bare = row({ orderId: 'cs_old111', skuId: undefined, partnerCode: undefined, partnerRef: undefined, partnerCommissionUSD: undefined });
  const ref = await credits([bare], fake({ session: { metadata: { partnerRef: 'HERITAGE', skuIds: 'push-patch-glow' } } }));
  assert.deepEqual(ref.map((c) => [c.code, c.cents, c.sku, c.review]), [['HERITAGE', 20000, 'push-patch-glow', undefined]]);
  const disc = await credits([bare], fake({ session: { discounts: [{ promotion_code: 'promo_g' }], metadata: { skuIds: 'push-patch-glow' } } }));
  assert.deepEqual(disc.map((c) => [c.code, c.cents]), [['GLOW', 15000]]);
  assert.deepEqual(await credits([bare], fake({ session: { metadata: { partnerRef: 'GLOW' } } })), []); // a discount partner needs the code itself
  assert.deepEqual(await credits([{ ...bare, orderId: 'in_bare' }]), []); // no partner, no Stripe lookup needed
});

test('undecided credits are recomputed, counted and listed loudly', async () => {
  const lost = { partnerCode: undefined, partnerCommissionUSD: undefined };
  const c = await credits([
    row({ ...lost, partnerCreditPending: true }), // Stripe was down at approval
    row({ ...lost, orderId: 'in_gap', partnerRef: 'HERITAGE', skuId: 'push-patch-glow' }), // Dec 3 to deploy: ref stored, no commission
    row({ orderId: 'in_oldrf', kind: 'push-patch-refill', partnerRef: undefined, partnerCommissionUSD: undefined }), // old refill row: code, no commission
    row({ ...lost, orderId: 'in_typed', partnerRef: undefined, partnerCreditPending: true, promoCode: 'PROMO_G', promoCodeId: 'promo_g', skuId: 'push-patch-glow' }),
    row({ ...lost, orderId: 'in_plain', partnerRef: undefined, partnerCreditPending: true, promoCode: 'SAVE', promoCodeId: 'promo_zzz' }), // ordinary code: dropped
    row({ ...lost, orderId: 'in_own', email: 'AMB@x.test', partnerCreditPending: true }),
    row({ ...lost, orderId: 'in_gone', partnerRef: 'GONE' }),
  ]);
  assert.deepEqual(c.map((x) => [x.code, x.cents]), [['AMB1', 5000], ['HERITAGE', 20000], ['AMB1', 5000], ['GLOW', 15000], ['AMB1', 0], ['GONE', 0]]);
  assert.equal(c.every((x) => x.review), true);
  const lines = warningLines(c).join('\n');
  assert.match(lines, /NEEDS REVIEW: 6 order/); assert.match(lines, /\$50\.00 {2}counted: credit was not recorded/); assert.match(lines, /no partner code GONE/);
  assert.doesNotMatch(lines, /jane|client\.test|amb@/i);
});

const PAID = Date.parse('2027-01-05T15:00:00Z') / 1000, DAY = 86400;
const refundedCharge = { id: 'ch_1', created: PAID, refunded: true, amount_refunded: 34500 };
const refundsAt = (...days) => ({ refunds: { list: () => list(days.map((d) => ({ created: PAID + d * DAY }))) } });

test('a missing charge is flagged but still counted', async () => {
  const c = await credits([row()], fake({ charge: null }));
  assert.match(c[0].review, /could not be ruled out/); assert.equal(owed(c).length, 1);
});

test('30-day rule: a full refund within 30 days of payment removes the commission, a later one does not', async () => {
  for (const [days, counted] of [[0, 0], [29, 0], [30, 0], [30 + 1 / DAY, 1], [45, 1]]) {
    const c = await credits([row()], fake({ charge: refundedCharge, ...refundsAt(days) }));
    assert.equal(owed(c).length, counted, `refund after ${days} days`);
    if (counted) assert.match(warningLines(c).join('\n'), /counted.*refunded in full more than 30 days after payment/);
  }
  // Refunded in parts: the day it became a full refund decides.
  assert.equal(owed(await credits([row()], fake({ charge: refundedCharge, ...refundsAt(10, 40) }))).length, 1);
  // No charge date on file: the order date stands in for it.
  assert.equal(owed(await credits([row()], fake({ charge: { ...refundedCharge, created: undefined }, ...refundsAt(31) }))).length, 1);
});

test('a partial refund keeps the commission', async () => {
  assert.equal(owed(await credits([row()], fake({ charge: { id: 'ch_1', created: PAID, amount_refunded: 34499 }, ...refundsAt(1) }))).length, 1);
});

test('a disputed charge is listed for review and not counted until a person decides', async () => {
  const c = await credits([row(), row({ orderId: 'in_bbbbbb' })], { ...fake(), invoices: { retrieve: async (id) => ({ charge: { ...ok, disputed: id === 'in_aaaaaa' } }) } });
  assert.deepEqual(owed(c).map((x) => x.orderId), ['in_bbbbbb']);
  assert.match(warningLines(c).join('\n'), /order \.\.\.aaaaaa {2}\$50\.00 {2}NOT counted: .*dispute/);
});

test('a won dispute is payable again; pending, lost, mixed or unreadable ones stay held', async () => {
  const disputes = (...statuses) => ({ disputes: { list: () => list(statuses.map((status) => ({ status }))) } });
  const held = { ...ok, disputed: true };
  const won = await credits([row()], fake({ charge: held, ...disputes('won') }));
  assert.equal(owed(won).length, 1); assert.equal(won[0].review, undefined);
  for (const d of [['lost'], ['needs_response'], ['won', 'lost'], []]) assert.equal(owed(await credits([row()], fake({ charge: held, ...disputes(...d) }))).length, 0, d.join());
});

test('after a payout: a clawback already subtracted or waived is not reported again; subtracted then won is paid back', async () => {
  const now = Date.parse('2027-03-20T00:00:00Z');
  const jan = { amount: 5000, metadata: { code: 'AMB1', month: '2027-01' }, created: PAID + 20 * DAY };
  const feb = (meta) => ({ amount: 5000, metadata: { code: 'AMB1', month: '2027-02', gross: '100.00', subtracted: '50.00', ...meta }, created: PAID + 50 * DAY });
  const ask = (over, meta) => refundsAfterPayout({ stripe: fake({ transfers: { list: () => list([feb(meta), jan]) }, ...over }), partners, orders: [row()], now });
  const refunded = { charge: refundedCharge, ...refundsAt(25) };
  assert.deepEqual(warningLines([], await ask(refunded, { subtracted_order_1: 'in_aaaaaa' })), []);
  assert.deepEqual(warningLines([], await ask(refunded, { waived_order_1: 'in_aaaaaa' })), []);
  assert.match(warningLines([], await ask(refunded, {})).join('\n'), /aaaaaa {2}\$50\.00 {2}paid in 2027-01, then refunded/);
  const won = { charge: { ...ok, disputed: true }, disputes: { list: () => list([{ status: 'won', created: PAID + 25 * DAY }]) } };
  assert.match(warningLines([], await ask(won, { subtracted_order_1: 'in_aaaaaa' })).join('\n'), /PAY BACK[\s\S]*aaaaaa {2}\$50\.00/);
  assert.deepEqual(await ask(won, {}), []);
});

test('after a payout: refunds within 30 days and disputes are reported; earlier or late refunds are not', async () => {
  const now = Date.parse('2027-02-20T00:00:00Z'), paidAt = PAID + 20 * DAY; // transfer 20 days after the order
  const s = (over) => fake({ charge: refundedCharge, transfers: { list: () => list([{ metadata: { code: 'AMB1', month: '2027-01' }, created: paidAt }]) }, ...over });
  const ask = (stripe, orders = [row()]) => refundsAfterPayout({ stripe, partners, orders, now });
  const hit = await ask(s(refundsAt(25)));
  assert.deepEqual(hit.map((h) => [h.code, h.cents, h.month]), [['AMB1', 5000, '2027-01']]);
  assert.match(warningLines([], hit).join('\n'), /AFTER PAYOUT[\s\S]*AMB1 {2}order \.\.\.aaaaaa {2}\$50\.00 {2}paid in 2027-01.*refunded/);
  assert.deepEqual(await ask(s(refundsAt(19))), []); // refunded before the transfer, so never paid
  assert.deepEqual(await ask(s(refundsAt(31))), []); // past 30 days: the commission stands
  assert.deepEqual(await ask(s(refundsAt(25)), [row({ createdAt: '2027-02-05T15:00:00.000Z' })]), []); // February not paid yet
  const disputeAt = (d) => s({ charge: { id: 'ch_1', created: PAID, disputed: true }, disputes: { list: () => list([{ created: PAID + d * DAY }]) } });
  assert.match(warningLines([], await ask(disputeAt(25))).join('\n'), /disputed/);
  assert.deepEqual(await ask(disputeAt(10)), []);
});

test('GLP stacks: payouts recompute a missing credit from the stored box number', async () => {
  const seen = []; await loadOrders({ ddb: { send: async (c) => { seen.push(c.input); return { Items: [] }; } }, mode: 'live' });
  assert.match(seen[0].ProjectionExpression, /\bboxNumber\b/);
  const ps = [{ ...AMB, metadata: { ...AMB.metadata, commissionTesa: '25' } }, HERITAGE];
  const lost = { partnerCode: undefined, partnerCommissionUSD: undefined, partnerCreditPending: true, amountUSD: 949 };
  const refill = (n, o = {}) => row({ ...lost, orderId: `in_box${n}`, skuId: undefined, sku: 'glp1-sema-super', kind: 'push-patch-refill', boxNumber: n, ...o });
  const run = (orders) => creditOrders({ stripe: fake(), partners: ps, orders });
  const c = await run([row({ ...lost, skuId: 'glp1-sema-super', boxNumber: 1 }), ...[2, 3, 4, 5, 6].map((n) => refill(n)), refill(7, { boxNumber: undefined }), row({ ...lost, orderId: 'in_tesa', skuId: 'glp1-reta-tesa', boxNumber: 1 }), row({ ...lost, orderId: 'in_her', partnerRef: 'HERITAGE', skuId: 'glp1-sema-super', boxNumber: 1 })]);
  assert.deepEqual(c.map((x) => x.cents), [17500, 17500, 7500, 17500, 17500, 7500, 7500, 7500, 0]);
  assert.match(c[6].review, /no box number/); assert.doesNotMatch(c[5].review, /no box number/);
  const [stored] = await run([row({ skuId: 'glp1-sema-super', boxNumber: 1, partnerCommissionUSD: 175 })]);
  assert.equal(stored.cents, 17500); assert.equal(stored.review, undefined);
});

test('GLP stacks: a paid refill that did not ship is listed for review and not counted until it is settled', async () => {
  const seen = []; await loadOrders({ ddb: { send: async (c) => { seen.push(c.input); return { Items: [] }; } }, mode: 'live' });
  assert.match(seen[0].ProjectionExpression, /\brefillStatus\b/);
  const lost = { partnerCode: undefined, partnerCommissionUSD: undefined, partnerCreditPending: true, skuId: undefined, sku: 'glp1-sema-super', kind: 'push-patch-refill', amountUSD: 1049 };
  const ask = async (o, stripe) => (await credits([row({ ...lost, ...o })], stripe))[0];
  for (const o of [{ refillStatus: 'routed' }, { refillStatus: 'routed', sku: 'glp1-sema-tesa' }, { refillStatus: 'stuck-alerted' }, { refillStatus: 'processing' }, { refillStatus: 'post-claim-error' }]) {
    const c = await ask(o); assert.deepEqual([c.cents, c.held, owed([c]).length], [0, true, 0], o.refillStatus); assert.match(c.review, /not known to have shipped/);
    assert.match(warningLines([c]).join('\n'), /NEEDS REVIEW: 1[\s\S]*NOT counted/);
  }
  for (const o of [{ refillStatus: 'pharmacy-order-pending' }, { refillStatus: 'stuck-alerted', boxNumber: 3 }]) assert.equal(owed([await ask(o)]).length, 1); // shipped, or the box is known and placed by hand
  const settled = await ask({ refillStatus: 'routed', partnerCode: 'AMB1', partnerCommissionUSD: 75, partnerCreditPending: undefined }); assert.equal(settled.cents, 7500); assert.equal(settled.held, undefined);
  const plain = await ask({ refillStatus: 'routed', sku: 'glp1-sema' }); assert.equal(plain.cents, 5000); assert.equal(plain.held, undefined);
  assert.equal((await ask({ refillStatus: 'routed' }, fake({ charge: { id: 'ch_1', refunded: true } }))).refunded, true);
});
