// A new grant replaces refillAuth on the encounter. This decides what the patient keeps from the old one (pure, tested).
// Count, dates, signer and status always come from the new grant; a sent re-review email is forgotten so it can go out again.
const GROUPS = {
  'special-price': { keys: ['specialPrice'], say: (o) => `special refill price $${(o.specialPrice.amountCents / 100).toFixed(2)}` },
  partner: { keys: ['partnerRef'], say: (o) => `partner ${o.partnerRef}` },
  'auto-ship': { keys: ['subscriptionId', 'mode'], say: (o) => `auto-ship ${o.subscriptionId}` },
  'ship-to': { keys: ['shipTo', 'shipToUpdatedAt'], say: () => 'shipping address' },
  shipments: { keys: ['lastShippedAt', 'remindersSent'], say: (o) => `last shipment ${o.lastShippedAt}` },
};
const DROPPABLE = ['special-price', 'partner', 'auto-ship', 'ship-to'];

/** --drop a,b -> Set; throws on an unknown name. */
export function parseDrop(value, partnerRef) {
  const drop = new Set(value === undefined ? [] : value.split(',').map((x) => x.trim()));
  for (const d of drop) if (!DROPPABLE.includes(d)) throw new Error(`--drop takes any of ${DROPPABLE.join(',')}`);
  if (partnerRef !== undefined && (drop.has('partner') || !/^[A-Z0-9][A-Z0-9-]{1,29}$/i.test(partnerRef))) throw new Error('--partner-ref needs a CODE, and cannot be combined with --drop partner');
  return drop;
}

export function carryOver(old, fresh, { drop = new Set(), partnerRef } = {}) {
  const auth = { ...fresh }, kept = [], dropped = [];
  for (const [name, g] of Object.entries(GROUPS)) {
    if (old?.[g.keys[0]] === undefined) continue;
    const otherProduct = name === 'special-price' && old.product !== fresh.product; // that Stripe price belongs to the old product
    if (drop.has(name) || otherProduct || (name === 'partner' && partnerRef)) { dropped.push(g.say(old)); continue; }
    for (const k of g.keys) if (old[k] !== undefined) auth[k] = old[k];
    kept.push(g.say(old));
  }
  if (partnerRef) auth.partnerRef = partnerRef.toUpperCase();
  return { auth, kept, dropped };
}
