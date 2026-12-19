// GLP stack refills. The box number (decision-core box-number.ts: box 1 was the first order) decides the patch set and the ambassador's pay.
import { isStackSku, sendStackPatch, boxContents, resolveShip } from '@my4mlife/push-patch-decision-core';
import { boxOf, nextBox } from '@my4mlife/push-patch-decision-core/box-number';

type Auth = { refillsUsed?: number; boxBase?: number };

/** For the Orders row and the credit, read before the slot is claimed. {} for anything but a stack. */
export const boxBeforeClaim = (sku: string, auth?: Auth): { boxNumber?: number } =>
  isStackSku(sku) && auth ? { boxNumber: nextBox(auth) } : {};

/** Runs once per refill, after the slot is claimed: sends the patch order when this box has one (never throws), returns what TJ's email lists. */
export async function packBox(a: { livemode: boolean; ref: string; contactId: string; encounterId: string; product: string; auth: Auth; refillNumber: number; info: { firstName: string; lastName: string; phone: string }; parent: any; shipTo: any }): Promise<{ contents?: string }> {
  if (!isStackSku(a.product)) return {};
  const box = boxOf(a.auth, a.refillNumber);
  const patch = await sendStackPatch({ contactId: a.contactId, encounterId: a.encounterId, sku: a.product, box, sessionId: a.ref, clinicianName: a.parent?.signedByName, name: `${a.info.firstName} ${a.info.lastName}`.trim(), lastName: a.info.lastName,
    phone: a.info.phone, ship: resolveShip(a.shipTo, undefined), testOrder: !a.livemode || !!a.parent?.testOrder, tjOnly: !a.livemode });
  return { contents: boxContents(a.product, box, patch) };
}

/** Patient email extra: what is in this box. */
export const patientStack = (product: string, auth: Auth, refillNumber: number): { stack?: { sku: string; box: number } } => (isStackSku(product) ? { stack: { sku: product, box: boxOf(auth, refillNumber) } } : {});

/** Added to the alerts for a run that died half-way: the patch order goes out before TJ's email, so it may already be placed. */
export const patchCheck = (sku: string): string => (isStackSku(sku) && sku.endsWith('-super') ? ' This is a super stack: check whether the Genesis patch order email already went out before placing that part.' : '');
