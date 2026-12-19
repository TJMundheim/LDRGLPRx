// Patch sets from GLP super stacks: which encounters wait for tracking, and how a notice is settled when one of them is in play.
import { isStackPatch } from '@my4mlife/push-patch-decision-core/patch-tracking';
import type { Candidate } from './match';

/** Scan filter for encounters stamped with a patch order (patch-stamp.ts) that has no tracking yet. Refill boxes have no decidedAt. */
export const STACK_FILTER = 'attribute_exists(patchOrderAt) AND patchOrderAt >= :cut AND attribute_not_exists(patchTrackingNumber)';
export const openStackPatch = (e: any, cutoff: string): boolean => isStackPatch(String(e.sk), e) && !e.patchTrackingNumber && String(e.patchOrderAt) >= cutoff;

/**
 * Auto-send target once a stack patch is among the candidates. The notice carries a name and, at best, our order number: the number
 * decides when it is there. Without it, only stack boxes of one patient can go out: the newest one ordered before the notice came in, because an
 * older box still open is one whose notice never arrived. A stack next to a Push Patch order is for TJ. cands are sorted oldest first.
 */
export function pickWithStack(cands: Candidate[], refs: string[] = [], noticeAt = new Date().toISOString()): Candidate | null {
  if (refs.length) { const hits = cands.filter((c) => refs.includes(c.ref)); return hits.length === 1 ? hits[0]! : null; }
  if (!cands.every((c) => c.stack && c.contactId === cands[0]!.contactId)) return null;
  return cands.filter((c) => c.genesisOrderSentAt <= noticeAt).at(-1) ?? null;
}
