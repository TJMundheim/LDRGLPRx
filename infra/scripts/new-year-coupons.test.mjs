// node --test infra/scripts/new-year-coupons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUPONS, couponParams, planCoupon, couponPriceIds, missingPrices, parseArgs } from './new-year-coupons.mjs';
import { STACK_SKUS, STACK_OFF_CENTS, stackKind } from '../../lambdas/_shared/push-patch-checkout/src/stacks.ts';

const read = (f) => readFileSync(new URL(`../../lambdas/_shared/push-patch-checkout/src/${f}`, import.meta.url), 'utf8');
// Only the original three GLPs, typed out: the live coupons must keep this exact product list.
const plainGlp = (glp, mode) => ['glp1-sema', 'glp1-tirzep', 'glp1-reta'].flatMap((s) => [glp[mode][s], glp.refill[mode][s]]).sort();
const made = (id, products, over = {}) => ({ ...couponParams(id, products), valid: true, redeem_by: null, max_redemptions: null, ...over });

test('ids and amounts match offers.ts', () => {
  const ts = read('offers.ts');
  assert.deepEqual(Object.keys(COUPONS), ['ny27-glp-50', 'ny27-patch-100', 'patch-autoship-100', 'glp-autoship-50', 'glp-tesa-autoship-75', 'glp-super-autoship-100', 'glp-tesa-ambassador-75', 'glp-super-ambassador-100']);
  for (const [id, c] of Object.entries(COUPONS)) if (!c.stack) assert.match(ts, new RegExp(`'${id}'[^\\n]*amountOffCents: ${c.amountOffCents}\\b`));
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
  assert.deepEqual(couponPriceIds('glp-autoship-50', 'live', { glp, patch }).sort(), plainGlp(glp, 'live'));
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
  assert.deepEqual(couponPriceIds('ny27-glp-50', 'test', { glp, patch }).sort(), plainGlp(glp, 'test'));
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

// ---- GLP stacks ----
const catalogs = () => {
  const glp = JSON.parse(read('glp1-prices.json')), patch = JSON.parse(read('push-patch-prices.json'));
  for (const mode of ['test', 'live']) for (const s of STACK_SKUS) { glp[mode][s] = `o_${mode}_${s}`; glp.refill[mode][s] = `r_${mode}_${s}`; }
  return { glp, patch };
};

test('stack coupons: amounts from stacks.ts, forever for auto-ship and once for ambassadors, ids named in offers.ts', () => {
  const ts = read('offers.ts');
  for (const [id, kind, duration, cents] of [
    ['glp-tesa-autoship-75', 'tesa', 'forever', 7500], ['glp-super-autoship-100', 'super', 'forever', 10000],
    ['glp-tesa-ambassador-75', 'tesa', 'once', 7500], ['glp-super-ambassador-100', 'super', 'once', 10000],
  ]) {
    const p = couponParams(id, ['a']);
    assert.deepEqual([p.amount_off, p.duration, COUPONS[id].stack], [cents, duration, kind]);
    assert.equal(cents, STACK_OFF_CENTS[kind]);
    assert.ok(ts.includes(`{ offerId: '${id}', couponId: '${id}', amountOffCents: STACK_OFF_CENTS.${kind}${duration === 'forever' ? ', recurring: true' : ''} }`), id);
  }
});

test('once stack prices exist: each stack coupon covers its own 3 products, and the older coupons do not change', () => {
  const before = { glp: JSON.parse(read('glp1-prices.json')), patch: JSON.parse(read('push-patch-prices.json')) }, after = catalogs();
  for (const mode of ['test', 'live']) {
    for (const id of ['ny27-glp-50', 'glp-autoship-50']) assert.deepEqual(couponPriceIds(id, mode, after).sort(), plainGlp(before.glp, mode));
    for (const id of ['ny27-patch-100', 'patch-autoship-100']) assert.deepEqual(couponPriceIds(id, mode, after), couponPriceIds(id, mode, before));
    for (const [id, c] of Object.entries(COUPONS)) if (c.stack) {
      const skus = STACK_SKUS.filter((s) => stackKind(s) === c.stack);
      assert.deepEqual(couponPriceIds(id, mode, after).sort(), skus.flatMap((s) => [`o_${mode}_${s}`, `r_${mode}_${s}`]).sort());
      assert.deepEqual(missingPrices(id, mode, after), []);
    }
  }
});

test('missingPrices: names the stack products with no price id, so the coupon is skipped, not limited to a partial list', () => {
  const c = catalogs();
  delete c.glp.live['glp1-reta-tesa']; delete c.glp.refill.test;
  assert.deepEqual(missingPrices('glp-tesa-autoship-75', 'live', c), ['glp1-reta-tesa']);
  assert.deepEqual(missingPrices('glp-super-autoship-100', 'live', c), []);
  assert.deepEqual(missingPrices('glp-super-ambassador-100', 'test', c), ['glp1-sema-super', 'glp1-tirzep-super', 'glp1-reta-super']);
  for (const id of ['ny27-glp-50', 'glp-autoship-50', 'ny27-patch-100', 'patch-autoship-100']) assert.deepEqual(missingPrices(id, 'live', c), []);
});
