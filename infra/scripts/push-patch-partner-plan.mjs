// Pure decisions for `payouts --month --pay`: the clawback flags, and what to do for one partner.
const usd = (c) => `$${(c / 100).toFixed(2)}`;
const sum = (cs) => cs.reduce((a, c) => a + c.cents, 0);

/** --subtract CODE=USD and --waive CODE, both repeatable. Throws on anything unclear. */
export function parseClawbackFlags(argv) {
  const subtract = new Map(), waive = new Set();
  argv.forEach((a, i) => {
    const v = String(argv[i + 1] ?? '').toUpperCase();
    if (a === '--subtract') {
      const m = /^([A-Z0-9][A-Z0-9-]{1,29})=(\d{1,6}(?:\.\d{2})?)$/.exec(v), cents = m && Math.round(Number(m[2]) * 100);
      if (!cents || subtract.has(m[1])) throw new Error('--subtract needs CODE=USD, for example AMB1=50, once per code');
      subtract.set(m[1], cents);
    } else if (a === '--waive') {
      if (!/^[A-Z0-9][A-Z0-9-]{1,29}$/.test(v)) throw new Error('--waive needs a CODE');
      waive.add(v);
    }
  });
  for (const c of waive) if (subtract.has(c)) throw new Error(`${c}: use --subtract or --waive, not both`);
  return { subtract, waive };
}

/**
 * One partner, one month. `cents` = commission owed for the month now; `ledger` = partnerTransfers(); `claws` = partnerClawbacks().
 * Returns { pay } to transfer, or { problem } when a person must act, or { note } when there is nothing to do.
 */
export function planPayment({ code, month, cents, ledger, claws, since, subtract, waive = false }) {
  const flags = subtract !== undefined || waive, paid = ledger.months.get(month);
  if (paid) {
    const refundedLater = sum(claws.filter((c) => c.month === month && !c.restored)); // handled as clawbacks, not as a difference
    const diff = cents + refundedLater - paid.gross + paid.reversed;
    if (diff) return { problem: `already transferred for ${month}, but the month now owes ${usd(Math.abs(diff))} ${diff > 0 ? 'MORE' : 'LESS'} (now ${usd(cents + refundedLater)}, paid on ${usd(paid.gross - paid.reversed)}). Not paid automatically: settle it by hand, and give a hand-made transfer the Stripe metadata code=${code} and month=${month}` };
    if (flags) return { problem: `already transferred for ${month}; --subtract / --waive were NOT used. Use them with the next month's payout` };
    return { note: `already transferred for ${month}, skipping` };
  }
  if (!cents) return flags ? { problem: `nothing owed for ${month}; --subtract / --waive were NOT used. Use them with the next month that pays` } : {};
  const manual = ledger.untagged.filter((t) => t.created >= since);
  if (manual.length) return { problem: `SKIPPED, ${usd(cents)} not sent: this account already received ${manual.map((t) => `${t.id} (${usd(t.amount)})`).join(', ')} with no code and month on it, so it may be a payment made by hand. In Stripe, add metadata code=${code} and month=YYYY-MM (the month it paid for) to that transfer, then run this again` };
  const open = claws.filter((c) => !c.settled && !c.restored), owedBack = sum(open);
  if (open.length && !flags) return { problem: `SKIPPED, ${usd(cents)} not sent: open clawback of ${usd(owedBack)} on ${open.length} order(s) listed above. Run again with --subtract ${code}=${owedBack % 100 ? (owedBack / 100).toFixed(2) : owedBack / 100} to take it off this payout, or --waive ${code} to let the partner keep it` };
  if (subtract !== undefined) {
    if (!open.length) return { problem: `SKIPPED, ${usd(cents)} not sent: --subtract given but there is no open clawback` };
    if (subtract !== owedBack) return { problem: `SKIPPED, ${usd(cents)} not sent: --subtract is ${usd(subtract)} but the open clawback is ${usd(owedBack)}` };
    if (subtract >= cents) return { problem: `SKIPPED: the clawback of ${usd(subtract)} uses up the whole ${usd(cents)} owed, so there is no transfer to record it on. Settle the difference by hand` };
  }
  const ids = open.map((c) => c.orderId);
  if (ids.length > 40) return { problem: `SKIPPED: ${ids.length} clawback orders do not fit on one transfer. Settle by hand` }; // Stripe allows 50 metadata keys
  return { pay: { amount: cents - (subtract ?? 0), gross: cents, subtracted: subtract ?? 0, subtractedIds: subtract ? ids : [], waivedIds: waive ? ids : [] } };
}
