// Tracking of the patch set inside a super stack box, shared by push-patch-tracking and push-patch-ship-admin. It is kept in its own
// fields on the GLP encounter (g1- first box, rx-rf- refill box): the rest of the box is placed by hand and ships on its own.
// patchOrderAt / patchOrderRef are written by patch-stamp.ts just before the patch order goes out. Import-free.
export const isStackSk = (sk: string): boolean => /^encounter#(g1|rx-rf)-/.test(sk);

/** True for a live GLP encounter that a patch order went out for. */
export const isStackPatch = (sk: string, enc: Record<string, any> | undefined): boolean => isStackSk(sk) && !!enc?.['patchOrderAt'] && !enc['testOrder'];

export const stackStamp = (t: string, carrier: string, now: string) => ({
  UpdateExpression: 'SET patchTrackingNumber = :t, patchCarrier = :k, patchShippedAt = :now, updatedAt = :now',
  ConditionExpression: 'attribute_not_exists(patchTrackingNumber) AND attribute_exists(patchOrderAt)',
  ExpressionAttributeValues: { ':t': t, ':k': carrier, ':now': now },
});

export const stackUnstamp = (t: string) => ({
  UpdateExpression: 'REMOVE patchTrackingNumber, patchCarrier, patchShippedAt', ConditionExpression: 'patchTrackingNumber = :t',
  ExpressionAttributeValues: { ':t': t },
});
