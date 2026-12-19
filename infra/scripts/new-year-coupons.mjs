#!/usr/bin/env node
// Idempotent Stripe coupons for the New Year first-order offers, the auto-ship discounts and the GLP stack discounts (ids and amounts mirror push-patch-checkout/src/offers.ts).
//   node infra/scripts/new-year-coupons.mjs                          (dry run, default: read calls only)
//   node infra/scripts/new-year-coupons.mjs --apply --mode test|live  (creates the missing coupons)
// New Year coupons: duration once, limited to the right products, no expiry: our code enforces the January 10 date, so a saved quote still works
// at approval. glp-autoship-50 and patch-autoship-100 (2026-12-18) are duration FOREVER, GLP / Push Patch products only: it sits on the subscription, so every refill is $50 off.
// GLP stacks: auto-ship coupons are forever, ambassador coupons once; each covers only its own 3 products, and is skipped until
// rx-refill-prices.mjs --rx glp1-stacks has written all of their price ids for the mode. The older GLP coupons stay on the original 3 products.
// The charge code refuses to charge when it is not forever. An existing coupon that differs is reported and left alone (exit 1). Never edits, archives or deletes anything.
// Keys: Secrets Manager `all-stripe-keys` (us-east-2), same names as @my4mlife/stripe-client.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { STACK_SKUS, STACK_OFF_CENTS, stackKind } from '../../lambdas/_shared/push-patch-checkout/src/stacks.ts';
import { GLP1_SKUS } from './rx-refill-prices-lib.mjs';

export const COUPONS = {
  'ny27-glp-50': { name: 'New Year: $50 off first GLP order', amountOffCents: 5000, duration: 'once', kind: 'new-year-2027' },
  'ny27-patch-100': { name: 'New Year: $100 off Push Patch', amountOffCents: 10000, duration: 'once', kind: 'new-year-2027' },
  'patch-autoship-100': { name: 'Patch auto-ship: $100 off every order', amountOffCents: 10000, duration: 'forever', kind: 'patch-autoship' },
  'glp-autoship-50': { name: 'GLP auto-ship: $50 off every order', amountOffCents: 5000, duration: 'forever', kind: 'glp-autoship' },
  // stack: which products it covers ('tesa' = GLP + tesamorelin, 'super' = with the patch sets). Names show on the customer's receipt (40 max).
  'glp-tesa-autoship-75': { name: 'GLP + tesamorelin auto-ship: $75 off', amountOffCents: STACK_OFF_CENTS.tesa, duration: 'forever', kind: 'glp-stack-autoship', stack: 'tesa' },
  'glp-super-autoship-100': { name: 'Super Stack auto-ship: $100 off', amountOffCents: STACK_OFF_CENTS.super, duration: 'forever', kind: 'glp-stack-autoship', stack: 'super' },
  'glp-tesa-ambassador-75': { name: 'GLP + tesamorelin ambassador: $75 off', amountOffCents: STACK_OFF_CENTS.tesa, duration: 'once', kind: 'glp-stack-ambassador', stack: 'tesa' },
  'glp-super-ambassador-100': { name: 'Super Stack ambassador: $100 off', amountOffCents: STACK_OFF_CENTS.super, duration: 'once', kind: 'glp-stack-ambassador', stack: 'super' },
};
const sorted = (a) => [...new Set(a)].sort();

export function couponParams(id, products) {
  const c = Object.hasOwn(COUPONS, id) ? COUPONS[id] : undefined;
  if (!c) throw new Error(`unknown coupon ${id}`);
  if (!products.length) throw new Error(`no products for ${id}`); // an unlimited coupon would discount everything
  return { id, name: c.name, amount_off: c.amountOffCents, currency: 'usd', duration: c.duration, applies_to: { products: sorted(products) }, metadata: { kind: c.kind } };
}

/** existing: Stripe coupon (retrieved with applies_to expanded) or undefined. */
export function planCoupon(id, products, existing) {
  const want = couponParams(id, products);
  if (!existing) return { action: 'create' };
  const fields = ['amount_off', 'currency', 'duration'].filter((k) => existing[k] !== want[k]);
  if (existing.redeem_by) fields.push('redeem_by');
  if (existing.max_redemptions) fields.push('max_redemptions');
  if (!existing.valid) fields.push('valid');
  if (sorted(existing.applies_to?.products ?? []).join() !== want.applies_to.products.join()) fields.push('applies_to');
  return fields.length ? { action: 'mismatch', fields } : { action: 'exists' };
}

/** GLP skus a coupon covers: its own stack, else the original three. Never "every price in the file", which also holds the stacks. */
const glpSkus = (id) => (COUPONS[id]?.stack ? STACK_SKUS.filter((s) => stackKind(s) === COUPONS[id].stack) : GLP1_SKUS);

/** Stack skus with no one-time or 28-day price id for the mode yet. A stack coupon is skipped until this is empty; always empty for the others. */
export const missingPrices = (id, mode, { glp }) => (COUPONS[id]?.stack ? glpSkus(id).filter((s) => !glp[mode]?.[s] || !glp.refill?.[mode]?.[s]) : []);

/** Catalog price ids whose products the coupon covers. */
export const couponPriceIds = (id, mode, { glp, patch }) => (id.includes('glp')
  ? glpSkus(id).flatMap((s) => [glp[mode][s], glp.refill[mode][s]])
  : id === 'patch-autoship-100' ? [...Object.values(patch[mode]), ...Object.values(patch.refill?.[mode] ?? {})] : Object.values(patch[mode]));

export function parseArgs(argv) {
  const o = { apply: false, mode: 'test' };
  let dry = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--apply') o.apply = true;
    else if (argv[i] === '--dry-run') dry = true;
    else if (argv[i] === '--mode') { o.mode = argv[++i]; if (!o.mode) throw new Error('--mode needs a value'); }
    else throw new Error(`unexpected argument ${argv[i]}`);
  }
  if (o.apply && dry) throw new Error('pass only one of --dry-run / --apply');
  if (!['test', 'live'].includes(o.mode)) throw new Error('--mode must be test or live');
  return o;
}

async function main(o) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const src = (f) => JSON.parse(readFileSync(path.join(root, 'lambdas/_shared/push-patch-checkout/src', f), 'utf8'));
  const catalogs = { glp: src('glp1-prices.json'), patch: src('push-patch-prices.json') };
  const req = createRequire(path.join(root, 'lambdas/_shared/stripe-client/') + 'package.json');
  const Stripe = req('stripe');
  const { SecretsManagerClient, GetSecretValueCommand } = req('@aws-sdk/client-secrets-manager');
  const keys = JSON.parse((await new SecretsManagerClient({ region: 'us-east-2' }).send(new GetSecretValueCommand({ SecretId: 'all-stripe-keys' }))).SecretString);
  const key = keys[`stripe-${o.mode}-secret`];
  if (!key) throw new Error(`stripe-${o.mode}-secret missing in all-stripe-keys`);
  const stripe = new Stripe(key, { apiVersion: '2025-02-24.acacia' });

  for (const id of Object.keys(COUPONS)) {
    const tag = `[${o.mode}] ${id}`;
    const missing = missingPrices(id, o.mode, catalogs);
    if (missing.length) { console.log(`${tag}: SKIPPED, no ${o.mode} price ids yet for ${missing.join(', ')} (run rx-refill-prices.mjs --rx glp1-stacks --mode ${o.mode} first)`); continue; }
    const prices = await Promise.all(couponPriceIds(id, o.mode, catalogs).map((p) => stripe.prices.retrieve(p)));
    const params = couponParams(id, prices.map((p) => (typeof p.product === 'string' ? p.product : p.product.id)));
    let existing;
    try { existing = await stripe.coupons.retrieve(id, { expand: ['applies_to'] }); } catch (e) { if (e.code !== 'resource_missing') throw e; }
    const plan = planCoupon(id, params.applies_to.products, existing);
    const what = `$${params.amount_off / 100} off ${params.duration}, ${params.applies_to.products.length} products`;
    if (plan.action === 'exists') console.log(`${tag}: EXISTS (${what}) - no action`);
    else if (plan.action === 'mismatch') { console.error(`${tag}: MISMATCH on ${plan.fields.join(', ')} - left alone, needs a person`); process.exitCode = 1; }
    else if (!o.apply) console.log(`${tag}: WOULD create ${what}`);
    else { await stripe.coupons.create(params); console.log(`${tag}: CREATED (${what})`); }
  }
  if (!o.apply) console.log('DRY RUN: nothing written.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  await main(o);
}
