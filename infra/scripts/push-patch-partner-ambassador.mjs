// `ambassador CODE` creates an attribution-only code (GLP + patch commissions). `credit-refills CODE --order ID` credits an
// existing patient's FUTURE refills to a partner. `ambassador-tesa CODE --usd 25` adds the tesamorelin part of a stack to an existing code. Dry run unless --apply. Output never contains a patient name or email.
import { commissionUSD, laneOfSku, isStackSku } from '../../lambdas/_shared/push-patch-decision-core/src/partner-credit.ts';
import { makeDdb } from './push-patch-partner-orders.mjs';
import { loadRefillOrder, updateRefillAuth, refillLine } from './push-patch-refill-order.mjs';

const CODE = /^[A-Z0-9-]{2,30}$/;
const codeArg = (argv) => { const c = String(argv[1] ?? '').trim().toUpperCase(); return CODE.test(c) && !c.startsWith('--') ? c : undefined; };
// Same unreachable minimum as the other no-discount partner codes: typed at checkout, the code can never take money off.
const UNREACHABLE = { minimum_amount: 99999999, minimum_amount_currency: 'usd' };

export const ambassadorParams = ({ code, name, email, couponId }) => ({ coupon: couponId, code, restrictions: UNREACHABLE,
  metadata: { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email, business: name } });
export const ambassadorLinks = (code) => ({ glp: `https://www.my4mlife.com/go/glp-1?ref=${code}`, patch: `https://www.my4mlife.com/go/push-patch?ref=${code}&a=1` });

export async function runAmbassador({ stripe, tag, apply, argv, flagVal, die, findCoupon }) {
  const code = codeArg(argv), name = flagVal('--name')?.trim(), email = flagVal('--email')?.trim();
  if (!code || !name || name.startsWith('--') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) return die('Usage: ambassador <CODE> --name "Display Name" --email <e> [--mode live|test] [--apply]');
  const coupon = await findCoupon('push-patch-partner-50');
  if (!coupon) return die(`${tag} coupon push-patch-partner-50 not found; run "partner-coupon --apply" first.`);
  if ((await stripe.promotionCodes.list({ code, limit: 10 })).data.length) return die(`${tag} REFUSED: code ${code} already exists.`);
  const params = ambassadorParams({ code, name, email, couponId: coupon.id }), links = ambassadorLinks(code);
  if (!apply) console.log(`${tag} WOULD create ambassador code ${code}:\n${JSON.stringify(params, null, 2)}`);
  else { const p = await stripe.promotionCodes.create(params); console.log(`${tag} CREATED ${p.code} (${p.id}) active=${p.active}: earns $50 per paid GLP order, $100 per patch`); }
  console.log(`GLP link:   ${links.glp}\nPatch link: ${links.patch}`);
}

/** New codes do not get commissionTesa: the signed agreement does not cover tesamorelin yet. TJ switches it on per ambassador here. */
export async function runAmbassadorTesa({ stripe, tag, apply, argv, flagVal, die }) {
  const code = codeArg(argv), usd = flagVal('--usd');
  if (!code || !/^\d{1,3}$/.test(usd ?? '') || Number(usd) > 100) return die('Usage: ambassador-tesa <CODE> --usd <0-100, whole dollars> [--mode live|test] [--apply]');
  const p = (await stripe.promotionCodes.list({ code, active: true, limit: 10 })).data.find((x) => x.active && x.metadata?.partner === 'true' && x.metadata?.type === 'ambassador');
  if (!p) return die(`${tag} REFUSED: ${code} is not an active ambassador code.`);
  const cur = p.metadata.commissionTesa ?? '0', next = String(Number(usd));
  if (cur === next) return console.log(`${tag} commissionTesa is already ${next} on ${code}; nothing to do.`);
  if (apply) await stripe.promotionCodes.update(p.id, { metadata: { commissionTesa: next } }); // Stripe merges metadata keys
  const pays = (sku) => commissionUSD({ meta: { ...p.metadata, commissionTesa: next }, active: true, lane: 'glp1', refill: false, sku, boxNumber: 1 });
  console.log(`${tag} ${apply ? 'SET' : 'WOULD set'} commissionTesa ${cur} -> ${next} on ${code}: $${pays('glp1-sema-tesa')} per tesamorelin stack box, $${pays('glp1-sema-super')} per super stack box with a patch set. Orders already paid are not changed.`);
}

export async function runCreditRefills({ stripe, tag, apply, argv, flagVal, die, mode, ddb = makeDdb() }) {
  const code = codeArg(argv), orderId = flagVal('--order');
  if (!code || !orderId || orderId.startsWith('--')) return die('Usage: credit-refills <CODE> --order <orderId> [--mode live|test] [--apply]');
  const refuse = (why) => die(`${tag} REFUSED: ${why}`);
  const partner = (await stripe.promotionCodes.list({ code, active: true, limit: 10 })).data.find((p) => p.active && p.metadata?.partner === 'true');
  if (!partner) return refuse(`${code} is not an active partner code in ${mode}.`);
  const { order, Key, auth } = await loadRefillOrder({ ddb, orderId, mode, refuse });
  if (auth.partnerRef && auth.partnerRef !== code) return refuse(`refills are already credited to ${auth.partnerRef}.`);
  const sub = auth.subscriptionId ? await stripe.subscriptions.retrieve(auth.subscriptionId) : undefined;
  const subRef = sub?.metadata?.partnerRef;
  if (subRef && subRef !== code) return refuse(`the auto-ship subscription is already credited to ${subRef}.`);
  const earn = (boxNumber) => commissionUSD({ meta: partner.metadata, active: true, lane: laneOfSku(auth.sku), buyerEmail: order.email, refill: true, sku: auth.sku, boxNumber });
  const per = earn(3), withPatch = earn(4); // box 3 of a super stack has no patch set, box 4 has one; every other product pays the same
  if (!per) return refuse(`${code} would earn $0 on these refills (own order, or no commission set for this product).`);
  const setSub = !!sub && sub.status !== 'canceled' && subRef !== code;
  const todo = [...(auth.partnerRef === code ? [] : ['set refillAuth.partnerRef on the encounter']), ...(setSub ? [`set partnerRef on auto-ship subscription ${sub.id}`] : [])];
  console.log(`${tag} ${code} -> ${refillLine(orderId, auth)}, ${sub ? 'auto-ship' : 'on demand'}: $${per} per future paid refill${withPatch !== per && isStackSku(auth.sku) ? `, $${withPatch} when the box has a patch set` : ''}. Orders already paid are not changed.`);
  if (!todo.length) return console.log(`${tag} already credited to ${code}; nothing to do.`);
  if (!apply) return console.log(`${tag} WOULD ${todo.join(' and ')}.`);
  if (auth.partnerRef !== code) await updateRefillAuth({ ddb, Key, refuse, set: 'refillAuth.partnerRef = :c', values: { ':c': code },
    condition: '(attribute_not_exists(refillAuth.partnerRef) OR refillAuth.partnerRef = :c)' });
  if (setSub) await stripe.subscriptions.update(sub.id, { metadata: { partnerRef: code } }); // Stripe merges metadata keys
  console.log(`${tag} DONE: ${todo.join(' and ')}.`);
}
