import { findDue, claim, release } from './pending';
import { sendReminder } from './email';
import { refundSweep, type RefundResult } from './refund';
import { sweepWaiting } from './waiting';
import { sweepRefillReminders } from './refill-reminders';
import { sweepCardFail, defaultCardFailDeps } from './card-fail';
import { sweepAbandoned, defaultDeps, type AbandonedResult } from './abandoned';

export interface SweepResult { scanned: number; sent: number; skipped: number; failed: number; refunds: RefundResult; abandoned?: AbandonedResult }

/** EventBridge every 15 min. Logs counts and session ids only (never email or health data). */
export const handler = async (): Promise<SweepResult> => {
  const due = await findDue(new Date().toISOString());
  const res: SweepResult = { scanned: due.length, sent: 0, skipped: 0, failed: 0, refunds: { scanned: 0, sent: 0, skipped: 0, failed: 0 } };
  for (const p of due) {
    if (!p.email) { res.skipped++; continue; }
    try {
      if (!(await claim(p))) { res.skipped++; continue; }
    } catch {
      res.failed++; console.error('[push-patch-reminder] claim failed', { sk: p.sk }); continue;
    }
    try {
      await sendReminder(p.email, p.sessionId, p.remindersSent === 0 ? 0 : 1, { lane: p.lane, skuId: p.skuId });
      res.sent++;
    } catch {
      res.failed++; console.error('[push-patch-reminder] send failed', { sk: p.sk });
      await release(p);
    }
  }
  // Refund-pending reminders to TJ: independent of the patient reminders; a failure here must not mask them.
  try { res.refunds = await refundSweep(); } catch { res.refunds.failed++; console.error('[push-patch-reminder] refund sweep failed'); }
  // Abandoned-intake nudge: disabled unless ABANDONED_CART_ENABLED === 'true'; independent of the sweeps above.
  if (process.env['ABANDONED_CART_ENABLED'] === 'true') {
    try { res.abandoned = await sweepAbandoned(defaultDeps()); } catch { console.error('[push-patch-reminder] abandoned sweep failed'); }
  }
  // "While you wait" emails (48h-10d after approval, no tracking yet): off unless WAITING_EMAIL_ENABLED === 'true' (TJ copy approval).
  if (process.env['WAITING_EMAIL_ENABLED'] === 'true') {
    try { await sweepWaiting(defaultDeps()); } catch { console.error('[push-patch-reminder] waiting sweep failed'); }
  }
  // Reorder reminders / re-review for one-box refill patients (due markers on the parent encounter).
  try { await sweepRefillReminders(defaultDeps().ddb); } catch { console.error('[push-patch-reminder] refill sweep failed'); }
  // Charge-on-approval: failed-card reminders (day 1/3), close at day 7, reconcile charges stuck in 'charging'.
  try { await sweepCardFail(defaultCardFailDeps(defaultDeps().ddb)); } catch { console.error('[push-patch-reminder] card-fail sweep failed'); }
  console.log('[push-patch-reminder] sweep', res);
  return res;
};
