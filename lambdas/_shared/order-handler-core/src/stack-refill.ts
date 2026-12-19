// GLP stack refills. The box number (decision-core box-number.ts: box 1 was the first order) decides the patch set and the ambassador's pay.
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { isStackSku, sendStackPatch, boxContents, resolveShip, whatToPlace } from '@my4mlife/push-patch-decision-core';
import { boxOf } from '@my4mlife/push-patch-decision-core/box-number';

type Auth = { refillsUsed?: number; boxBase?: number };

/** The box of a claimed refill: goes on its encounter and its Orders row. undefined for anything but a stack. */
export const claimedBox = (sku: string, claim: { refillNumber: number; auth: Auth }): number | undefined => (isStackSku(sku) ? boxOf(claim.auth, claim.refillNumber) : undefined);

/** A stack's Orders row before the claim: no box and no amount yet, only a flag for payouts. It stays that way when nothing can ship. */
export const creditLater = (partnerRef?: string): Record<string, unknown> => (partnerRef ? { partnerRef, partnerCreditPending: true } : {});

/** After the claim: box number and credit in one write. Never throws: a failure leaves the flagged row as it was. */
export async function recordBox(ddb: { send: (c: any) => Promise<any> }, orderId: string, boxNumber: number, credit: () => Promise<Record<string, unknown>>): Promise<void> {
  try {
    const { partnerCreditPending, ...f } = await credit(), set = Object.entries({ boxNumber, ...f, updatedAt: new Date().toISOString() });
    await ddb.send(new UpdateCommand({ TableName: 'Orders', Key: { orderId }, ExpressionAttributeValues: Object.fromEntries(set.map(([k, v]) => [`:${k}`, v])),
      UpdateExpression: `SET ${set.map(([k]) => `${k} = :${k}`).join(', ')}${partnerCreditPending ? '' : ' REMOVE partnerCreditPending'}` }));
  } catch { console.error('[refill] stack-credit-not-recorded'); }
}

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

const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
/** tjMail's text and html for a failure alert: a stack gets what to place (box undefined = not known), anything else the text as is. */
export function withPlaceNote(text: string, sku: string, box: number | undefined, dose: unknown, unusable?: string): [string, string?] {
  const what = isStackSku(sku) && (unusable ? `The refill authorization could not be used (${unusable}). Place nothing until the provider renews it.` : whatToPlace({ sku, ...(box === undefined ? {} : { box }), ...(dose ? { dose: String(dose) } : {}) }));
  return what ? [`${text}\n\n${what}`, `<p>${esc(`${text}\n\n${what}`).replace(/\n/g, '<br>')}</p>`] : [text];
}
