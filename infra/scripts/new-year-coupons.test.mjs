// node --test infra/scripts/new-year-coupons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUPONS, couponParams, planCoupon, couponPriceIds, parseArgs } from './new-year-coupons.mjs';

const read = (f) => readFileSync(new URL(`../../lambdas/_shared/push-patch-checkout/src/${f}`, import.meta.url), 'utf8');
const made = (id, products, over = {}) => ({ ...couponParams(id, products), valid: true, redeem_by: null, max_redemptions: null, ...over });

test('ids and amounts match offers.ts', () => {
  const ts = read('offers.ts');
  assert.deepEqual(Object.keys(COUPONS), ['ny27-glp-50', 'ny27-patch-100', 'patch-autoship-100', 'glp-autoship-50']);
  for (const [id, c] of Object.entries(COUPONS)) assert.match(ts, new RegExp(`'${id}'[^\\n]*amountOffCents: ${c.amountOffCents}\\b`));
});

test('couponParams: New Year ids, duration once, product-limited, no expiry', () => {
  assert.deepEqual(couponParams('ny27-glp-50', ['b', 'a']), {
    id: 'ny27-glp-50', name: COUPONS['ny27-glp-50'].name, amount_off: 5000, currency: 'usd', duration: 'once',
    applies_to: { products: ['a', 'b'] }, metadata: { kind: 'new-year-2027' },
  });
  assert.equal(couponParams('ny27-patch-100', ['p']).amount_off, 10000);
  for (const c of Object.values(COUPONS)) assert.ok(c.name.length <= 40); // Stripe limit
  assert.throws(() => couponParams('ny27-glp-50', []), /products/);
  assert.throws(() => couponParams('nope', ['p']), /unknown/);
});

test('glp-autoship-50: forever, $50, GLP products only, same offer id and amount as offers.ts', () => {
  const p = couponParams('glp-autoship-50', ['b', 'a']);
  assert.deepEqual(p, { id: 'glp-autoship-50', name: COUPONS['glp-autoship-50'].name, amount_off: 5000, currency: 'usd', duration: 'forever', applies_to: { products: ['a', 'b'] }, metadata: { kind: 'glp-autoship' } });
  assert.equal(couponParams('ny27-glp-50', ['a']).duration, 'once'); // the New Year coupons stay once
  assert.match(read('offers.ts'), /AUTOSHIP: Offer = \{ offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountOffCents: 5000, recurring: true \}/);
  const glp = JSON.parse(read('glp1-prices.json')), patch = JSON.parse(read('push-patch-prices.json'));
  assert.deepEqual(couponPriceIds('glp-autoship-50', 'live', { glp, patch }).sort(), [...Object.values(glp.live), ...Object.values(glp.refill.live)].sort());
  assert.deepEqual(planCoupon('glp-autoship-50', ['a'], made('glp-autoship-50', ['a'])), { action: 'exists' });
  assert.deepEqual(planCoupon('glp-autoship-50', ['a'], made('glp-autoship-50', ['a'], { duration: 'once' })), { action: 'mismatch', fields: ['duration'] });
});

test('patch-autoship-100: forever, $100, Push Patch products (one-time and refill prices) only', () => {
  assert.deepEqual(couponParams('patch-autoship-100', ['b', 'a']), { id: 'patch-autoship-100', name: COUPONS['patch-autoship-100'].name, amount_off: 10000, currency: 'usd', duration: 'forever', applies_to: { products: ['a', 'b'] }, metadata: { kind: 'patch-autoship' } });
  assert.match(read('offers.ts'), /PATCH_AUTOSHIP: Offer = \{ offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', amountOffCents: 10000, recurring: true \}/);
  const glp = JSON.parse(read('glp1-prices.json')), patch = JSON.parse(read('push-patch-prices.json'));
  assert.deepEqual(couponPriceIds('patch-autoship-100', 'live', { glp, patch }).sort(), [...Object.values(patch.live), ...Object.values(patch.refill.live)].sort());
  assert.equal(couponPriceIds('patch-autoship-100', 'live', { glp, patch }).some((p) => Object.values(glp.live).includes(p)), false);
});

test('planCoupon: create, exists (any product order), or mismatch with the differing fields', () => {
  const id = 'ny27-glp-50';
  assert.deepEqual(planCoupon(id, ['a', 'b'], undefined), { action: 'create' });
  assert.deepEqual(planCoupon(id, ['b', 'a'], made(id, ['a', 'b'])), { action: 'exists' });
  for (const [field, over] of Object.entries({
    amount_off: { amount_off: 100 }, duration: { duration: 'forever' }, currency: { currency: 'cad' }, redeem_by: { redeem_by: 1 },
    max_redemptions: { max_redemptions: 5 }, valid: { valid: false }, applies_to: { applies_to: { products: ['a'] } },
  })) assert.deepEqual(planCoupon(id, ['a', 'b'], made(id, ['a', 'b'], over)), { action: 'mismatch', fields: [field] });
  assert.deepEqual(planCoupon(id, ['a'], made(id, ['a'], { applies_to: undefined })).fields, ['applies_to']);
});

test('couponPriceIds: one-time and recurring GLP prices; one-time patch prices', () => {
  const glp = JSON.parse(read('glp1-prices.json')), patch = JSON.parse(read('push-patch-prices.json'));
  assert.deepEqual(couponPriceIds('ny27-glp-50', 'test', { glp, patch }).sort(), [...Object.values(glp.test), ...Object.values(glp.refill.test)].sort());
  assert.deepEqual(couponPriceIds('ny27-patch-100', 'live', { glp, patch }), Object.values(patch.live));
});

test('parseArgs: dry run in test mode by default', () => {
  assert.deepEqual(parseArgs([]), { apply: false, mode: 'test' });
  assert.deepEqual(parseArgs(['--apply', '--mode', 'live']), { apply: true, mode: 'live' });
  assert.throws(() => parseArgs(['--mode', 'prod']), /mode/);
  assert.throws(() => parseArgs(['--mode']), /value/);
  assert.throws(() => parseArgs(['--apply', '--dry-run']), /only one/);
  assert.throws(() => parseArgs(['x']), /unexpected/);
});
