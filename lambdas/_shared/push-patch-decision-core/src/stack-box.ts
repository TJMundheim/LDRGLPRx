// The patch set inside a super stack box: the normal Push Patch order form for STACK_PATCH_SKU. Callers run this inside their
// once-only claim (first order: the approval transition / fulfilClaimedAt; refill: the Orders row + refill slot), so it goes out once.
// Never throws: a failed patch order must not stop the pharmacy email or the record. 
// 'failed' = no order reached Genesis for certain; a send that errors or times out may still have gone out, so it is 'unsure'.
import { sendGenesisOrder, type OrderArgs } from './genesis-order';
import { stampPatchOrder } from './patch-stamp';
import { STACK_PATCH_SKU, boxHasPatch } from './stacks';
import type { PatchStatus } from './stack-emails';

export async function sendStackPatch(a: Omit<OrderArgs, 'sku' | 'signedAt'> & { sku: string; box: number; contactId: string; encounterId: string }): Promise<PatchStatus> {
  const { sku, box, contactId, encounterId, ...order } = a;
  if (!boxHasPatch(sku, box)) return 'none';
  // Before the send, and also when TJ will have to place it by hand: either way a tracking notice follows. Test orders never ship.
  if (!order.testOrder) { try { await stampPatchOrder(contactId, encounterId, order.sessionId); } catch { console.error('[stack] patch-stamp-failed'); } }
  if (!order.ship?.address?.['line1']) { console.error('[stack] patch-order-no-address'); return 'failed'; }
  try {
    const { toGenesis } = await sendGenesisOrder({ ...order, sku: STACK_PATCH_SKU, signedAt: new Date().toISOString() });
    return toGenesis ? 'sent' : order.tjOnly ? 'test' : 'failed';
  } catch (e) { console.error('[stack] patch-order-failed', (e as { name?: string })?.name ?? 'Error'); return 'unsure'; }
}
