// Warnings printed above payouts / statements / --pay: credits a person must check, and refunds that came after a payout.
import { creditOrders, chicagoDate, refOf, newest } from './push-patch-partner-orders.mjs';

const DAY = 86400e3;
const usd = (c) => `$${(c / 100).toFixed(2)}`;

/** Orders refunded (inside the 30-day window) or disputed AFTER their month was transferred: the agreement subtracts them from the next payout. Reported, not automated. */
export async function refundsAfterPayout({ stripe, partners, orders, now = Date.now() }) {
  const out = [];
  for (const p of partners) {
    if (!p.metadata?.connectAccountId) continue;
    const paid = new Map();
    for await (const t of stripe.transfers.list({ destination: p.metadata.connectAccountId, limit: 100 })) if (t.metadata?.code === p.code) paid.set(t.metadata.month, t.created);
    if (!paid.size) continue;
    const mine = orders.filter((o) => (o.partnerCode ?? o.partnerRef) === p.code && Date.parse(o.createdAt) > now - 180 * DAY && paid.has(chicagoDate(Date.parse(o.createdAt)).slice(0, 7)));
    for (const c of await creditOrders({ stripe, partners, orders: mine })) {
      if (!(c.refunded || c.held) || !c.cents || !c.chargeId) continue;
      const month = chicagoDate(c.at).slice(0, 7);
      const at = c.refunded ? c.refundedAt : await newest(stripe.disputes.list({ charge: c.chargeId, limit: 100 }));
      if (at > paid.get(month)) out.push({ ...c, month, why: c.refunded ? 'refunded' : 'disputed: decide by hand' });
    }
  }
  return out;
}

/** Loud lines for anything a person must look at (order suffix, code and amounts only). */
export function warningLines(credits, clawbacks = []) {
  const review = credits.filter((c) => c.review && !c.refunded);
  return [
    ...(review.length ? [`*** NEEDS REVIEW: ${review.length} order(s) ***`, ...review.map((c) => `  ${c.code}  order ...${refOf(c.orderId)}  ${usd(c.cents)}  ${c.held ? 'NOT counted' : 'counted'}: ${c.review}`)] : []),
    ...(clawbacks.length ? [`*** REFUNDED OR DISPUTED AFTER PAYOUT: subtract from the partner's next payout by hand, unless already done. Totals do NOT subtract these. ***`, ...clawbacks.map((c) => `  ${c.code}  order ...${refOf(c.orderId)}  ${usd(c.cents)}  paid in ${c.month}, then ${c.why}`)] : []),
  ];
}
