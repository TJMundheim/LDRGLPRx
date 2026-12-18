// Records the sale after a successful charge without ever blocking fulfilment: try, retry once, then tell TJ how to repair it.
// Without the Orders row the order is missing from revenue and from partner pay. Alert and logs carry ids only, never a name or email.
import { alertTj } from './emails';
import { recordSale } from './record-sale';

export async function recordSaleSafely(a: Parameters<typeof recordSale>[0]): Promise<void> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try { await recordSale(a); return; }
    catch (e) { console.error('[decide] record-sale-failed', { encounterId: a.encounterId, attempt, error: (e as Error)?.name }); }
  }
  const mode = a.enc.stripeMode === 'live' ? 'live' : 'test';
  try {
    await alertTj('[ACTION NEEDED] Charged order was not recorded',
      `The card was charged and the order is going out, but saving the sale failed twice. Until it is repaired this order may be missing from the Orders table and from partner pay.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}\nInvoice: ${a.charge.invoiceId ?? 'none'}${a.charge.subscriptionId ? `\nSubscription: ${a.charge.subscriptionId}` : ''}\n\nRepair (safe to repeat; it never charges or emails anyone). Forward this to Claude, or run:\nnode infra/scripts/push-patch-promo.mjs record-order --contact ${a.contactId} --encounter ${a.encounterId} --mode ${mode} --apply`, mode === 'test');
  } catch { console.error('[decide] record-sale alert failed', { encounterId: a.encounterId }); }
}
