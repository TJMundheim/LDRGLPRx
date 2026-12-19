// Partner-program subcommands for push-patch-promo.mjs: partner-coupon, partner, payouts (+ ambassador, credit-refills, statements, connect-onboard, payouts --pay in sibling modules).
// Pure helpers are exported for tests; run(ctx) does the Stripe work (dry run unless ctx.apply).
export const COUPONS = [
  { key: 'push-patch-partner-50', name: 'Push Patch partner $50 off', cents: 5000 },
  { key: 'push-patch-partner-100', name: 'Push Patch partner $100 off', cents: 10000 },
];
import { loadPartners, uniquePartners, monthBounds } from './push-patch-partner-month.mjs';
import { loadOrders, inRange, creditOrders, owed } from './push-patch-partner-orders.mjs';
import { refundsAfterPayout, warningLines } from './push-patch-partner-refunds.mjs';
const CODE = /^[A-Z0-9-]{2,30}$/;
export const parseRef = (s) => { const c = String(s ?? '').trim().toUpperCase(); return CODE.test(c) ? c : undefined; };

/** One row per partner code from Orders credits: refunded (within 30 days), disputed and $0 orders are not counted. */
export function summarizePayouts(partners, credits) {
  const rows = new Map(partners.map((p) => [p.code, { business: p.metadata?.business ?? '-', code: p.code, orders: 0, gross: 0, commission: 0 }]));
  for (const c of owed(credits)) {
    const r = rows.get(c.code) ?? { business: '-', code: c.code, orders: 0, gross: 0, commission: 0 };
    rows.set(c.code, r);
    r.orders++; r.gross += c.gross; r.commission += c.cents;
  }
  return [...rows.values()];
}

/** Promotion-code params for a partner. clientDiscount '0' = no client offer: the code sits on the $50 coupon but can never meet its minimum_amount. */
export function partnerCodeParams({ code, business, email, clientDiscount, commission, couponId, link, note }) {
  if (!['0', '50', '100'].includes(clientDiscount)) throw new Error('--client-discount must be 0, 50 or 100');
  const none = clientDiscount === '0';
  const comm = commission ?? (none ? undefined : clientDiscount === '50' ? '150' : '100'); // TJ 2026-10-31: partner keeps the difference: $50 off earns $150
  if (none && !/^[1-9]\d*$/.test(String(comm ?? ''))) throw new Error('--commission (positive whole dollars) is required with --client-discount 0');
  if (!/^\d+$/.test(String(comm))) throw new Error('--commission must be whole dollars');
  const metadata = { partner: 'true', business, email, commission: String(comm), clientDiscount, ...(none ? { link: link ?? `https://www.my4mlife.com/go/push-patch?ref=${code}` } : {}), ...(note ? { note } : {}) };
  return { coupon: couponId, code, ...(none ? { restrictions: { minimum_amount: 99999999, minimum_amount_currency: 'usd' } } : {}), metadata };
}

export async function run(c) {
  const { stripe, tag, apply, die, usd, flagVal, has, argv, cmd, chicagoTime, fmt } = c;
  if (cmd === 'statements') return (await import('./push-patch-partner-statements.mjs')).runStatements(c);
  if (cmd === 'connect-onboard') return (await import('./push-patch-partner-connect.mjs')).runOnboard(c);
  if (cmd === 'payouts' && has('--pay')) return (await import('./push-patch-partner-connect.mjs')).runPay(c);
  const findCoupon = async (key) => {
    for await (const x of stripe.coupons.list({ limit: 100, expand: ['data.applies_to'] })) if (x.metadata?.key === key) return x;
  };
  if (cmd === 'ambassador') return (await import('./push-patch-partner-ambassador.mjs')).runAmbassador({ ...c, findCoupon });
  if (cmd === 'ambassador-tesa') return (await import('./push-patch-partner-ambassador.mjs')).runAmbassadorTesa(c);
  if (cmd === 'credit-refills') return (await import('./push-patch-partner-ambassador.mjs')).runCreditRefills(c);
  if (cmd === 'partner-coupon') {
    const products = await c.pushPatchProducts();
    for (const d of COUPONS) {
      const ex = await findCoupon(d.key);
      if (ex) { console.log(`${tag} coupon EXISTS: ${ex.id} "${ex.name}" ${usd(ex.amount_off)} ${ex.duration} - no action`); continue; }
      const params = { name: d.name, amount_off: d.cents, currency: 'usd', duration: 'once', metadata: { key: d.key }, applies_to: { products } };
      if (!apply) console.log(`${tag} WOULD create coupon:\n${JSON.stringify(params, null, 2)}`);
      else console.log(`${tag} CREATED coupon: ${(await stripe.coupons.create(params)).id} "${d.name}"`);
    }
  } else if (cmd === 'partner') {
    const code = parseRef(argv[1]?.startsWith('--') ? '' : argv[1]);
    const business = flagVal('--name'), email = flagVal('--email'), disc = flagVal('--client-discount');
    if (!code || !business || !email || !['0', '50', '100'].includes(disc)) die('Usage: partner <CODE> --name "<Business>" --email <e> --client-discount 0|50|100 [--commission 100] [--link URL] [--note "..."]  (0 requires --commission)');
    const build = (couponId) => partnerCodeParams({ code, business, email, clientDiscount: disc, commission: flagVal('--commission'), couponId, link: flagVal('--link'), note: flagVal('--note') });
    try { build('x'); } catch (e) { die(e.message); }
    const ckey = `push-patch-partner-${disc === '0' ? '50' : disc}`;
    const coupon = await findCoupon(ckey);
    if (!coupon) die(`${tag} coupon ${ckey} not found; run "partner-coupon --apply" first.`);
    const dupes = (await stripe.promotionCodes.list({ code, limit: 10 })).data;
    if (dupes.length) die(`${tag} REFUSED: code ${code} already exists (${dupes.map((d) => `${d.id} active=${d.active}`).join(', ')}).`);
    const params = build(coupon.id), commission = params.metadata.commission;
    if (!apply) console.log(`${tag} WOULD create partner code ${code}:\n${JSON.stringify(params, null, 2)}`);
    else { const p = await stripe.promotionCodes.create(params); console.log(`${tag} CREATED ${p.code} (${p.id}) active=${p.active} client ${disc === '0' ? 'pays full price' : `$${disc} off`}, partner earns $${commission}`); }
  } else {
    const range = has('--month') ? monthBounds(flagVal('--month')) : {
      ...(has('--since') ? { gte: chicagoTime(flagVal('--since'), '00:00:00', '--since') } : {}),
      ...(has('--until') ? { lte: chicagoTime(flagVal('--until'), '23:59:59', '--until') } : {}) };
    const partners = uniquePartners(await loadPartners(stripe)), orders = await loadOrders({ ddb: c.ddb, mode: c.mode });
    const credits = await creditOrders({ stripe, partners, orders: inRange(orders, range) });
    console.log(`${tag} partner payouts${has('--month') ? ` for ${flagVal('--month')}` : ''}${has('--since') ? ` since ${flagVal('--since')}` : ''}${has('--until') ? ` until ${flagVal('--until')}` : ''} (paid ${c.mode} orders; full refunds within 30 days and disputes excluded)`);
    for (const l of warningLines(credits, await refundsAfterPayout({ stripe, partners, orders }))) console.log(l);
    console.log(['BUSINESS', 'CODE', 'ORDERS', 'GROSS', 'COMMISSION OWED'].join('\t'));
    const rows = summarizePayouts(partners, credits);
    for (const r of rows) console.log([r.business, r.code, r.orders, usd(r.gross), usd(r.commission)].join('\t'));
    console.log(rows.length ? `TOTAL commission owed: ${usd(rows.reduce((a, r) => a + r.commission, 0))}` : '(no partner codes yet)');
    const zero = credits.filter((x) => !x.cents && !x.review).length, refunded = credits.filter((x) => x.refunded).length;
    if (zero) console.log(`${zero} partner order(s) earn $0 (own order, code switched off, or product not covered).`);
    if (refunded) console.log(`${refunded} partner order(s) refunded within 30 days, not counted.`);
  }
}
