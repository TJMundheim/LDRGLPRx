// `record-order --contact ID --encounter ENC`: repair for the "Charged order was not recorded" alert. Runs the Lambda's own
// recordSale with the charge stored on the encounter. Safe to repeat; never charges or emails. Dry run unless --apply; ids only.
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { makeDdb, ddbLib, refOf } from './push-patch-partner-orders.mjs';

/** recordSale uses workspace packages that Node cannot load directly, so it is bundled the way the Lambda is. */
export async function loadRecordSale() {
  const lambda = new URL('../../lambdas/push-patch-decision/', import.meta.url), req = createRequire(new URL('package.json', lambda));
  const dir = mkdtempSync(path.join(tmpdir(), 'record-order-')), outfile = path.join(dir, 'record-sale.cjs');
  try {
    await req('esbuild').build({ entryPoints: [new URL('../_shared/push-patch-decision-core/src/record-sale.ts', lambda).pathname], bundle: true, platform: 'node', target: 'node22', format: 'cjs', outfile, logLevel: 'error' });
    return req(outfile).recordSale;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function runRecordOrder({ stripe, tag, mode, apply, flagVal, die, ddb = makeDdb(), recordSale }) {
  const contactId = flagVal('--contact'), encounterId = flagVal('--encounter')?.replace(/^encounter#/, '');
  if (!contactId || !encounterId || contactId.startsWith('--') || encounterId.startsWith('--')) return die('Usage: record-order --contact <contactId> --encounter <encounterId> [--mode live|test] [--apply]');
  const refuse = (why) => die(`${tag} REFUSED: ${why}`), { GetCommand } = ddbLib();
  const get = async (TableName, Key) => (await ddb.send(new GetCommand({ TableName, Key, ConsistentRead: true }))).Item;
  const enc = await get('PatientRecords', { contactId, sk: `encounter#${encounterId}` });
  if (!enc) return refuse('encounter not found.');
  if (enc.paymentFlow !== 'charge-on-approval') return refuse('not a charge-on-approval order.');
  const encMode = enc.stripeMode === 'live' ? 'live' : 'test';
  if (encMode !== mode) return refuse(`that is a ${encMode} order; use --mode ${encMode}.`);
  if (enc.chargeStatus !== 'paid') return refuse(`the card charge is not paid (${enc.chargeStatus ?? 'none'}).`);
  const charge = { amountCents: enc.chargedCents, ...(enc.chargeInvoiceId ? { invoiceId: enc.chargeInvoiceId } : {}), ...(enc.chargeSubscriptionId ? { subscriptionId: enc.chargeSubscriptionId } : {}), ...(enc.promoHonored ? { promoHonored: true } : {}) };
  const orderId = charge.invoiceId ?? charge.subscriptionId;
  if (!orderId) return refuse('no invoice or subscription id is stored on the encounter.');
  if (!enc.chargedAt || !Number.isInteger(charge.amountCents)) return refuse('the charge date or amount is missing on the encounter.');
  const demo = (await get('PatientRecords', { contactId, sk: 'record' }))?.demographics;
  if (!demo?.email) return refuse('no email on the patient record.');
  if (await get('Orders', { orderId })) console.log(`${tag} order ...${refOf(orderId)} is already in the Orders table; running again only finishes the contact record.`);
  const what = `order ...${refOf(orderId)} (${enc.quote?.skuId}, $${(charge.amountCents / 100).toFixed(2)}, charged ${enc.chargedAt}${enc.quote?.partnerRef ? `, partner ${enc.quote.partnerRef}` : ''})`;
  if (!apply) return console.log(`${tag} WOULD record ${what}.`);
  // Dated the day the card was charged, so it lands in the right payout month.
  const r = await (recordSale ?? await loadRecordSale())({ enc, contactId, encounterId, email: demo.email, firstName: demo.firstName, charge, deps: { stripe, now: () => new Date(enc.chargedAt) } });
  console.log(`${tag} DONE: ${r.newOrder ? 'recorded' : 'was already recorded; contact refreshed for'} ${what}.`);
}
