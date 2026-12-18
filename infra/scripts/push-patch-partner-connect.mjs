// Stripe Connect (Express) for partner payouts: `connect-onboard <CODE>` and `payouts --month --pay`.
// Dry run unless --apply. Exit 3 with a clear message when Connect is not enabled on the platform.
import { loadPartners, uniquePartners, monthBounds, monthRows, partnerCents } from './push-patch-partner-month.mjs';
import { loadOrders, inRange, creditOrders } from './push-patch-partner-orders.mjs';
import { partnerTransfers, partnerClawbacks, warningLines } from './push-patch-partner-refunds.mjs';
import { parseClawbackFlags, planPayment } from './push-patch-partner-plan.mjs';

export const isConnectDisabled = (e) => /signed up for Connect|not enabled for Connect|Connect is not enabled/i.test(e?.message ?? '');
export const CONNECT_OFF = 'Stripe Connect is not enabled on this account yet — TJ: Stripe Dashboard → Connect → Get started';
const guard = async (fn) => { try { return await fn(); } catch (e) { if (isConnectDisabled(e)) { console.error(CONNECT_OFF); process.exit(3); } throw e; } };
const LINK = (type) => ({ refresh_url: 'https://my4mlife.com/partners?onboard=refresh', return_url: 'https://my4mlife.com/partners?onboard=done', type });

/** `pay` comes from planPayment. The metadata is the record of what was earned, subtracted and waived: later runs read it back. */
export function transferParams(partner, destination, pay, month) {
  const usd = (c) => (c / 100).toFixed(2), ids = (kind, list) => Object.fromEntries(list.map((id, i) => [`${kind}_order_${i + 1}`, id]));
  return {
    params: { amount: pay.amount, currency: 'usd', destination, description: `My4MLife partner commissions ${month} (${partner.code})`,
      metadata: { code: partner.code, month, gross: usd(pay.gross), subtracted: usd(pay.subtracted), ...ids('subtracted', pay.subtractedIds), ...ids('waived', pay.waivedIds) } },
    opts: { idempotencyKey: `${partner.code}-${month}` },
  };
}

export async function runOnboard({ stripe, tag, apply, argv, die }) {
  const code = (argv[1] ?? '').toUpperCase();
  if (!code || code.startsWith('--')) die('Usage: connect-onboard <CODE> [--mode live|test] [--apply]');
  const p = (await loadPartners(stripe, code))[0];
  if (!p) {
    if (apply) die(`${tag} REFUSED: no partner code ${code}.`);
    console.log(`${tag} NOTE: no partner code ${code} in this mode; --apply would refuse. Create it first with "partner".`);
    return;
  }
  const existing = p.metadata?.connectAccountId;
  const acct = { type: 'express', country: 'US', email: p.metadata?.email, capabilities: { transfers: { requested: true } }, business_profile: { name: p.metadata?.business }, metadata: { code, promotionCodeId: p.id } };
  if (!apply) { console.log(`${tag} WOULD ${existing ? `reuse account ${existing}` : `create Express account:\n${JSON.stringify(acct, null, 2)}`}\nthen create an account_onboarding link and save connectAccountId + connectOnboardingUrl on ${p.id}`); return; }
  const id = existing ?? (await guard(() => stripe.accounts.create(acct))).id;
  const link = await guard(() => stripe.accountLinks.create({ account: id, ...LINK('account_onboarding') }));
  await stripe.promotionCodes.update(p.id, { metadata: { connectAccountId: id, connectOnboardingUrl: link.url } });
  console.log(`${tag} ${code}: account ${id}\nOnboarding URL (short-lived): ${link.url}`);
}

const isReady = (acct) => acct.capabilities?.transfers === 'active' && acct.payouts_enabled === true;

export async function runPay({ stripe, tag, apply, argv, flagVal, die, usd, mode, ddb, setExit = (c) => { process.exitCode = c; } }) {
  const month = flagVal('--month');
  if (!month) die('Usage: payouts --month YYYY-MM --pay [--subtract CODE=USD] [--waive CODE] [--apply] [--mode live|test]');
  const range = monthBounds(month);
  let flags;
  try { flags = parseClawbackFlags(argv); } catch (e) { die(e.message); }
  // One transfer per partner per month, so paying before the month ends would lose its later orders.
  if (apply && Date.now() / 1000 <= range.lte) die(`${tag} REFUSED: ${month} is not over yet. Pay it after the last day of the month.`);
  const partners = uniquePartners(await loadPartners(stripe)), orders = await loadOrders({ ddb, mode });
  for (const c of [...flags.subtract.keys(), ...flags.waive]) if (!partners.some((p) => p.code === c)) die(`${tag} REFUSED: no partner code ${c}.`);
  const credits = await creditOrders({ stripe, partners, orders: inRange(orders, range) });
  const skipped = [], notReady = [], problems = [], since = Math.min(Date.now() - 180 * 86400e3, range.gte * 1000);
  console.log(`${tag} partner transfers for ${month}`);
  for (const l of warningLines(credits)) console.log(l);
  for (const p of partners) { // each partner stands alone: one failure never stops the next
    const { code } = p, dest = p.metadata?.connectAccountId, cents = partnerCents(monthRows(p, credits));
    try {
      if (!dest) { if (cents) skipped.push(`${code} (${usd(cents)} owed, no Connect account)`); continue; }
      const ledger = await partnerTransfers(stripe, p), claws = await partnerClawbacks({ stripe, p, partners, orders, ledger, since });
      for (const l of warningLines([], claws)) console.log(l);
      const { pay, problem, note } = planPayment({ code, month, cents, ledger, claws, since: range.gte, subtract: flags.subtract.get(code), waive: flags.waive.has(code) });
      if (note) console.log(`${code}: ${note}`);
      if (problem) { console.log(`*** ${code}: ${problem}. ***`); problems.push(`${code}: ${problem}`); }
      if (!pay) continue;
      if (!isReady(await stripe.accounts.retrieve(dest))) { notReady.push(`${code} (${usd(cents)} owed)`); continue; }
      const { params, opts } = transferParams(p, dest, pay, month), how = `${usd(pay.amount)} to ${dest} for ${code} (${usd(pay.gross)} earned, ${usd(pay.subtracted)} subtracted${pay.waivedIds.length ? `, ${pay.waivedIds.length} clawback(s) waived` : ''})`;
      console.log(apply ? `TRANSFERRED ${how}: ${(await stripe.transfers.create(params, opts)).id}` : `WOULD transfer ${how}`);
    } catch (e) {
      if (isConnectDisabled(e)) { console.error(CONNECT_OFF); process.exit(3); }
      console.log(`*** ${code}: FAILED: ${e.message} ***`);
      problems.push(`${code}: FAILED, ${usd(cents)} owed: ${e.message}. Fix the cause and run this again; Stripe can repeat a failed answer for up to 24 hours`);
    }
  }
  if (skipped.length) console.log(`Not paid (onboard first): ${skipped.join('; ')}`);
  if (notReady.length) console.log(`Not ready (Connect onboarding unfinished, not attempted; send a new link with connect-onboard): ${notReady.join('; ')}`);
  if (!problems.length) return;
  console.log(`*** NEEDS ATTENTION: ${problems.length} ***\n${problems.map((x) => `  ${x}`).join('\n')}`);
  setExit(1);
}
