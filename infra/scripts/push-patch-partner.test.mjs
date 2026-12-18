// node --test infra/scripts/push-patch-partner.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizePayouts, parseRef, COUPONS, partnerCodeParams } from './push-patch-partner.mjs';

const codes = [
  { id: 'promo_a', code: 'GLOWSPA', metadata: { partner: 'true', business: 'Glow Spa', commission: '100' } },
  { id: 'promo_b', code: 'IVBAR', metadata: { partner: 'true', business: 'IV Bar', commission: '75' } },
];
const credit = (code, cents, gross, extra = {}) => ({ code, cents, gross, orderId: 'in_abcdef', at: 0, refunded: false, ...extra });

test('counts orders, sums gross and commission per code; partners with no orders show zeros', () => {
  const rows = summarizePayouts(codes, [credit('GLOWSPA', 10000, 20000), credit('GLOWSPA', 5000, 15000)]);
  assert.deepEqual(rows, [
    { business: 'Glow Spa', code: 'GLOWSPA', orders: 2, gross: 35000, commission: 15000 },
    { business: 'IV Bar', code: 'IVBAR', orders: 0, gross: 0, commission: 0 },
  ]);
});

test('refunded and $0 orders are not counted; a code missing from Stripe still shows', () => {
  const rows = summarizePayouts(codes, [credit('GLOWSPA', 10000, 20000, { refunded: true }), credit('GLOWSPA', 0, 39500), credit('GONE', 5000, 39500)]);
  assert.equal(rows.find((r) => r.code === 'GLOWSPA').orders, 0);
  assert.deepEqual(rows.find((r) => r.code === 'GONE'), { business: '-', code: 'GONE', orders: 1, gross: 39500, commission: 5000 });
});

test('coupon definitions and arg parsing', () => {
  assert.deepEqual(COUPONS.map((c) => [c.key, c.cents]), [['push-patch-partner-50', 5000], ['push-patch-partner-100', 10000]]);
  assert.equal(parseRef(' glow-spa '), 'GLOW-SPA');
  assert.equal(parseRef('x y'), undefined);
});

test('partnerCodeParams: 50/100 params unchanged (no new keys)', () => {
  assert.deepEqual(partnerCodeParams({ code: 'GLOW', business: 'Glow', email: 'a@b.c', clientDiscount: '50', couponId: 'co_50' }),
    { coupon: 'co_50', code: 'GLOW', metadata: { partner: 'true', business: 'Glow', email: 'a@b.c', commission: '150', clientDiscount: '50' } });
  assert.deepEqual(partnerCodeParams({ code: 'GLOW', business: 'Glow', email: 'a@b.c', clientDiscount: '100', couponId: 'co_100', commission: '120' }),
    { coupon: 'co_100', code: 'GLOW', metadata: { partner: 'true', business: 'Glow', email: 'a@b.c', commission: '120', clientDiscount: '100' } });
});

test('partnerCodeParams: 0 discount is unredeemable, carries link, requires commission', () => {
  const p = partnerCodeParams({ code: 'HERITAGE', business: 'HERITAGE Biz', email: 'a@b.c', clientDiscount: '0', commission: '200', couponId: 'co_50', link: 'https://www.my4mlife.com/heritage' });
  assert.deepEqual(p, {
    coupon: 'co_50', code: 'HERITAGE', restrictions: { minimum_amount: 99999999, minimum_amount_currency: 'usd' },
    metadata: { partner: 'true', business: 'HERITAGE Biz', email: 'a@b.c', commission: '200', clientDiscount: '0', link: 'https://www.my4mlife.com/heritage' },
  });
  assert.equal(partnerCodeParams({ code: 'HERITAGE', business: 'B', email: 'e', clientDiscount: '0', commission: '200', couponId: 'c' }).metadata.link, 'https://www.my4mlife.com/go/push-patch?ref=HERITAGE');
  assert.throws(() => partnerCodeParams({ code: 'HERITAGE', business: 'B', email: 'e', clientDiscount: '0', couponId: 'c' }), /--commission/);
  assert.throws(() => partnerCodeParams({ code: 'HERITAGE', business: 'B', email: 'e', clientDiscount: '0', commission: '0', couponId: 'c' }), /--commission/);
  assert.throws(() => partnerCodeParams({ code: 'HERITAGE', business: 'B', email: 'e', clientDiscount: '0', commission: '2.5', couponId: 'c' }), /--commission/);
  assert.throws(() => partnerCodeParams({ code: 'X', business: 'B', email: 'e', clientDiscount: '25', couponId: 'c' }), /client-discount/);
});
