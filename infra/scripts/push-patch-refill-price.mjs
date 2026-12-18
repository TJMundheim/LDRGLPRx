// `refill-price --order ID --usd 300`: a special refill price for one patient. Uses real Stripe prices on the same product with
// no lookup key, so the catalog and every other patient are untouched. Dry run unless --apply.
import { RX_PRODUCTS } from '../../lambdas/_shared/push-patch-decision-core/src/rx-products.ts';
import { makeDdb } from './push-patch-partner-orders.mjs';
import { loadRefillOrder, updateRefillAuth, refillLine } from './push-patch-refill-order.mjs';

const KIND = 'refill-special';
export const specialParams = (product, kind, cents, intervalDays, stripeProduct) => ({ product: stripeProduct, currency: 'usd', unit_amount: cents, metadata: { kind: KIND, product },
  ...(kind === 'recurring' ? { recurring: { interval: 'day', interval_count: intervalDays } } : {}) });

const matches = (p, product, kind, cents, days) => p.active && p.currency === 'usd' && p.unit_amount === cents && p.metadata?.kind === KIND && p.metadata?.product === product
  && (kind === 'once' ? !p.recurring : p.recurring?.interval === 'day' && p.recurring?.interval_count === days);

export async function runRefillPrice({ stripe, tag, apply, flagVal, die, mode, ddb = makeDdb() }) {
  const orderId = flagVal('--order'), cents = /^\d{1,5}(\.\d{2})?$/.test(flagVal('--usd') ?? '') ? Math.round(Number(flagVal('--usd')) * 100) : 0;
  if (!orderId || orderId.startsWith('--') || !cents) return die('Usage: refill-price --order <orderId> --usd <dollars> [--mode live|test] [--apply]');
  const refuse = (why) => die(`${tag} REFUSED: ${why}`), usd = `$${(cents / 100).toFixed(2)}`;
  const { Key, auth } = await loadRefillOrder({ ddb, orderId, mode, refuse });
  const rx = auth.fulfillment === 'manual' && Object.hasOwn(RX_PRODUCTS, auth.product ?? '') ? RX_PRODUCTS[auth.product] : undefined;
  if (!rx) return refuse('a special price is only for pharmacy refills (GLPs, Gut-Brain Rx).');
  if (auth.mode === 'auto' && auth.subscriptionId) return refuse('this patient is already on auto-ship, and that subscription keeps its own price.');
  const listPrice = (await stripe.prices.list({ lookup_keys: [rx.lookupKeys.once], limit: 1 })).data[0];
  if (!listPrice) return refuse(`no ${mode} list price found for ${auth.product}.`);
  if (cents >= listPrice.unit_amount) return refuse(`${usd} is not below the list price ($${(listPrice.unit_amount / 100).toFixed(2)}).`);
  const product = typeof listPrice.product === 'string' ? listPrice.product : listPrice.product.id;

  const found = {};
  for await (const p of stripe.prices.list({ product, active: true, limit: 100 })) for (const k of ['once', 'recurring']) if (!found[k] && matches(p, auth.product, k, cents, rx.intervalDays)) found[k] = p.id;
  const cur = auth.specialPrice;
  console.log(`${tag} ${refillLine(orderId, auth)}: refill price ${cur ? `$${(cur.amountCents / 100).toFixed(2)} (special)` : 'list'} -> ${usd}, for one fill or auto-ship every ${rx.intervalDays} days.`);
  if (cur && cur.amountCents === cents && cur.onceId === found.once && cur.recurringId === found.recurring) return console.log(`${tag} already set; nothing to do.`);
  for (const k of ['once', 'recurring']) console.log(`${tag} ${k} price: ${found[k] ? `reuse ${found[k]}` : `${apply ? 'creating' : 'WOULD create'} ${usd} on ${product}`}`);
  if (!apply) return console.log(`${tag} WOULD set refillAuth.specialPrice on the encounter.`);
  for (const k of ['once', 'recurring']) found[k] ??= (await stripe.prices.create(specialParams(auth.product, k, cents, rx.intervalDays, product), { idempotencyKey: `${KIND}-${product}-${k}-${cents}-${rx.intervalDays}` })).id;
  await updateRefillAuth({ ddb, Key, refuse, set: 'refillAuth.specialPrice = :sp', names: { '#mode': 'mode' },
    condition: '(attribute_not_exists(refillAuth.subscriptionId) OR refillAuth.#mode <> :auto)', // not switched to auto-ship meanwhile
    values: { ':sp': { amountCents: cents, onceId: found.once, recurringId: found.recurring }, ':auto': 'auto' } });
  console.log(`${tag} DONE: ${usd} per refill.`);
}
