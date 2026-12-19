// Golden copies of every plain GLP and Push Patch email, taken before GLP stacks were added (2026-12-18).
// A failure here means an existing email changed by at least one character. Do not update the snapshot to make it pass.
import { it, expect, vi } from 'vitest';
const sent: any[] = [];
vi.mock('./mailer', () => ({ send: async (m: any) => { sent.push(m); } }));
import * as E from './emails';
import { composeWhileYouWait, composeOnItsWay } from './shipping-emails';

const to = 'j@example.com', first = 'Jane', url = 'https://example.com/?t=abc.def';
const GLPS = ['glp1-sema', 'glp1-tirzep', 'glp1-reta'], PATCH = 'push-patch-nad-motsc-ghk';
const base = { firstName: 'Jane', lastName: 'Doe', phone: '555-0100' };
const ship = { name: 'Jane Doe', address: { line1: '1 A St', line2: 'Apt 2', city: 'Dallas', state: 'TX', postal_code: '75201' } };
const shipTo = { name: 'Jane Doe', line1: '1 A St', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' };
const opts = [
  { autoShip: false, intervalDays: 28, renewalCents: 32500 }, { autoShip: true, intervalDays: 28, renewalCents: 32500 },
  { autoShip: true, intervalDays: 28, renewalCents: 27500, autoShipPrice: true }, { autoShip: true, intervalDays: 28, renewalCents: 39500 },
  { autoShip: false, singleOrder: true, intervalDays: 28, renewalCents: 32500 },
];

it('plain GLP and patch emails are byte-identical to the ones before stacks', async () => {
  await E.sendWelcome(to, first, PATCH); await E.sendDeclined(to, first, PATCH);
  for (const sku of GLPS) {
    await E.sendGlp1Welcome(to, first, sku); await E.sendGlp1Welcome(to, first, sku, true); await E.sendGlp1Declined(to, first, sku);
    const productName = { 'glp1-sema': 'GLP-1 · Sema (semaglutide)', 'glp1-tirzep': 'GLP-2 · Tirzep (tirzepatide)', 'glp1-reta': 'GLP-3 · Reta' }[sku]!;
    const order = { ...base, dob: '1980-01-02', productName, dose: '0.5 mg', encounterId: 'g1-cs_1' };
    await E.sendGlp1OrderEmail({ ...order, ship, autoShip: true, followUpCall: true });
    await E.sendGlp1OrderEmail({ ...order, ship: null, autoShip: false, testMode: true });
    const refill = { productName, refillNumber: 2, refillsAuthorized: 8 };
    sent.push(E.buildManualRefillOrderEmail({ ...base, ...refill, ref: 'in_9', shipTo, dose: '0.5 mg' }), E.buildManualRefillOrderEmail({ ...base, ...refill, ref: 'in_9' }));
    await E.sendRefillPreparing({ to, firstName: first, ...refill, nextChargeDate: 'January 20, 2027' }); await E.sendRefillPreparing({ to, firstName: first, ...refill });
    await E.sendRefillPaymentFailed({ to, firstName: first, hostedInvoiceUrl: url, productName });
    await E.sendRefillReminder({ to, firstName: first, blendName: productName, link: url, n: 1, productName, intervalDays: 28 });
    await E.sendRefillReminder({ to, firstName: first, blendName: productName, link: url, n: 2, productName, intervalDays: 28 });
    await E.sendRefillReReview({ to, firstName: first, productName });
  }
  for (const sku of [...GLPS, PATCH]) {
    for (const o of opts) await E.sendApprovedCharged(to, first, sku, 32500, o);
    await E.sendDeclinedNothingCharged(to, first, sku); await E.sendCardFailed(to, first, sku, 32500, url);
    await E.sendCardFailReminder(to, first, sku, 32500, url, 1); await E.sendCardFailReminder(to, first, sku, 32500, url, 3); await E.sendChargeClosed(to, first, sku);
  }
  await E.sendRefillShipped({ to, firstName: first, blendName: 'Metabolic', refillNumber: 1, refillsAuthorized: 8, nextChargeDate: 'January 20, 2027' });
  await E.sendRefillNotice({ name: 'Jane Doe', blendName: 'Metabolic', refillNumber: 1, refillsAuthorized: 8, ref: 'in_9' });
  await E.sendRefillPaymentFailed({ to, firstName: first, hostedInvoiceUrl: url });
  await E.sendRefillReminder({ to, firstName: first, blendName: 'Metabolic', link: url, n: 1 }); await E.sendRefillReReview({ to, firstName: first });
  sent.push(composeWhileYouWait({ firstName: first, blendName: 'Metabolic' }), composeOnItsWay({ firstName: first, blendName: 'Metabolic', trackingNumber: '1Z9', carrier: 'UPS' }));
  expect(sent).toMatchSnapshot();
});
