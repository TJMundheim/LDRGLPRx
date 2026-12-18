// node --test infra/scripts/push-patch-record-order.test.mjs
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { runRecordOrder, loadRecordSale } from './push-patch-record-order.mjs';

const ENC = { paymentFlow: 'charge-on-approval', stripeMode: 'live', chargeStatus: 'paid', chargedAt: '2026-12-30T15:00:00.000Z', chargedCents: 34500, chargeInvoiceId: 'in_live_abcdef', chargeSubscriptionId: 'sub_1', promoHonored: true,
  quote: { skuId: 'glp1-reta', lane: 'glp1', amountCents: 34500, partnerRef: 'AMB1' } };
async function go({ enc = ENC, existing, apply = true, flags = { '--contact': 'c1', '--encounter': 'encounter#enc-1' }, newOrder = true } = {}) {
  const calls = [], lines = [], log = mock.method(console, 'log', (...a) => lines.push(a.join(' '))), stripe = { fake: true };
  const ddb = { send: async ({ input }) => ({ Item: input.TableName === 'Orders' ? existing : input.Key.sk === 'record' ? { demographics: { email: 'jane@client.test', firstName: 'Jane' } } : enc }) };
  try { await runRecordOrder({ stripe, ddb, tag: '[t]', mode: 'live', apply, flagVal: (n) => flags[n], die: (m) => { throw new Error(m); }, recordSale: async (a) => { calls.push(a); return { newOrder }; } }); } finally { log.mock.restore(); }
  const out = lines.join('\n'); assert.doesNotMatch(out, /jane|client\.test/i);
  return { calls, out, stripe };
}
test('dry run: says what it would record, writes nothing', async () => {
  const { calls, out } = await go({ apply: false });
  assert.deepEqual(calls, []); assert.match(out, /WOULD record order \.\.\.abcdef.*\$345\.00.*AMB1/);
});
test('apply: the same recordSale, with the stored charge, dated the day the card was charged', async () => {
  const { calls: [a], stripe } = await go();
  assert.deepEqual([a.contactId, a.encounterId, a.email, a.firstName, a.enc], ['c1', 'enc-1', 'jane@client.test', 'Jane', ENC]);
  assert.deepEqual(a.charge, { amountCents: 34500, invoiceId: 'in_live_abcdef', subscriptionId: 'sub_1', promoHonored: true });
  assert.equal(a.deps.now().toISOString(), ENC.chargedAt); assert.equal(a.deps.stripe, stripe); // paid in the right month
});
test('an order already in the table is still replayed safely, to finish the contact record', async () => {
  const { calls, out } = await go({ existing: { orderId: 'in_live_abcdef' }, newOrder: false });
  assert.equal(calls.length, 1); assert.match(out, /already in the Orders table/);
});
test('refuses anything that is not a paid charge-on-approval order in this mode', async () => {
  for (const [enc, re] of [[null, /not found/], [{ ...ENC, chargeStatus: 'failed' }, /not paid/], [{ ...ENC, paymentFlow: undefined }, /charge-on-approval/], [{ ...ENC, stripeMode: 'test' }, /test order/], [{ ...ENC, chargeInvoiceId: undefined, chargeSubscriptionId: undefined }, /invoice/], [{ ...ENC, chargedAt: undefined }, /date or amount/]])
    await assert.rejects(go({ enc }), re);
  await assert.rejects(go({ flags: {} }), /Usage/);
});
test('loadRecordSale builds and loads the real Lambda function', async () => { assert.equal(typeof await loadRecordSale(), 'function'); });
