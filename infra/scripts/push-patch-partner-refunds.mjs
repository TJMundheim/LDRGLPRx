// What Stripe already sent a partner, refunds that came after a payout, and the warnings printed above every partner report.
import { creditOrders, chicagoDate, refOf, newest, owed } from './push-patch-partner-orders.mjs';

const DAY = 86400e3;
const usd = (c) => `$${(c / 100).toFixed(2)}`;
const monthOf = (ms) => chicagoDate(ms).slice(0, 7);

/**
 * Every transfer to a partner's account: `months` (month -> created, gross, reversed), `settled` (order id -> subtracted | waived,
 * written by `payouts --pay`), `untagged` (no code or month on it: someone paid by hand).
 */
export async function partnerTransfers(stripe, p) {
  const months = new Map(), settled = new Map(), untagged = [];
  for await (const t of stripe.transfers.list({ destination: p.metadata.connectAccountId, limit: 100 })) {
    const m = t.metadata ?? {};
    if (!m.code || !m.month) { untagged.push(t); continue; }
    if (m.code !== p.code) continue;
    for (const [k, v] of Object.entries(m)) { const hit = /^(subtracted|waived)_order_\d+$/.exec(k); if (hit) settled.set(v, hit[1]); }
    const cur = months.get(m.month) ?? { created: Infinity, gross: 0, reversed: 0 };
    months.set(m.month, { created: Math.min(cur.created, t.created), gross: cur.gross + (m.gross ? Math.round(Number(m.gross) * 100) : t.amount ?? 0), reversed: cur.reversed + (t.amount_reversed ?? 0) });
  }
  return { months, settled, untagged };
}

/** Orders refunded (inside the 30-day window) or disputed AFTER their month was transferred; `settled` = already subtracted or waived; `restored` = subtracted, but payable again. */
export async function partnerClawbacks({ stripe, p, partners = [p], orders, ledger, now = Date.now(), since = now - 180 * DAY }) {
  const { months, settled } = ledger, out = [];
  if (!months.size) return out;
  const mine = orders.filter((o) => (o.partnerCode ?? o.partnerRef) === p.code && Date.parse(o.createdAt) >= since && months.has(monthOf(Date.parse(o.createdAt))));
  for (const c of await creditOrders({ stripe, partners, orders: mine })) {
    const month = monthOf(c.at), done = settled.get(c.orderId);
    if (done === 'subtracted' && owed([c]).length) { out.push({ ...c, month, restored: true, why: 'it is payable again' }); continue; }
    if (!(c.refunded || c.held) || !c.cents || !c.chargeId) continue;
    const at = c.refunded ? c.refundedAt : await newest(stripe.disputes.list({ charge: c.chargeId, limit: 100 }));
    if (at > months.get(month).created) out.push({ ...c, month, why: c.refunded ? 'refunded' : 'disputed: decide by hand', ...(done ? { settled: done } : {}) });
  }
  return out;
}
export async function refundsAfterPayout({ stripe, partners, orders, now }) {
  const out = [];
  for (const p of partners) if (p.metadata?.connectAccountId) out.push(...await partnerClawbacks({ stripe, p, partners, orders, ledger: await partnerTransfers(stripe, p), now }));
  return out;
}

/** Loud lines for anything a person must look at (order suffix, code and amounts only). */
export function warningLines(credits, clawbacks = []) {
  const review = credits.filter((c) => c.review && !c.refunded), open = clawbacks.filter((c) => !c.settled && !c.restored), back = clawbacks.filter((c) => c.restored);
  const line = (c) => `  ${c.code}  order ...${refOf(c.orderId)}  ${usd(c.cents)}`;
  return [
    ...(review.length ? [`*** NEEDS REVIEW: ${review.length} order(s) ***`, ...review.map((c) => `${line(c)}  ${c.held ? 'NOT counted' : 'counted'}: ${c.review}`)] : []),
    ...(open.length ? ['*** REFUNDED OR DISPUTED AFTER PAYOUT: the next "payouts --pay" needs --subtract CODE=USD or --waive CODE. Totals do NOT subtract these. ***', ...open.map((c) => `${line(c)}  paid in ${c.month}, then ${c.why}`)] : []),
    ...(back.length ? ['*** PAY BACK BY HAND: subtracted from an earlier payout, but payable again (dispute won). Totals do NOT include these. ***', ...back.map(line)] : []),
  ];
}
