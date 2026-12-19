// Assessment invitation card: welcome only, never on decline.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const sent: any[] = [];
vi.mock('./mailer', () => ({ send: async (m: any) => { sent.push(m); } }));

import { sendWelcome, sendDeclined, sendGlp1Welcome, sendGlp1Declined, buildGlp1OrderEmail } from './emails';
import { sendApprovedCharged, sendDeclinedNothingCharged, sendCardFailed, sendCardFailReminder, sendChargeClosed } from './emails';

const URL = 'https://my4mlife.com/assessment?src=push-patch-buyer';
const SKU = 'push-patch-bpc-nad-ghk';

beforeEach(() => { sent.length = 0; });

describe('welcome email: assessment invitation card', () => {
  it('html has the heading, body, and a "Take the assessment" button linking to the src-tagged URL', async () => {
    await sendWelcome('j@example.com', 'Jane', SKU);
    const { html } = sent[0];
    expect(html).toContain('Your free MindSpan assessment');
    expect(html).toContain("As a Push Patch customer, you&#39;re invited to take our free 20-question MindSpan assessment.");
    expect(html).toContain('when you finish you get the book, the Logbook and our app, all free.');
    expect(html).toMatch(new RegExp(`<a href="${URL.replace(/[?.]/g, '\\$&')}"[^>]*>Take the assessment</a>`));
  });

  it('text version carries the heading and the URL', async () => {
    await sendWelcome('j@example.com', 'Jane', SKU);
    const { text } = sent[0];
    expect(text).toContain('Your free MindSpan assessment');
    expect(text).toContain(URL);
  });

  it('card sits after the shipping steps and before the support line', async () => {
    await sendWelcome('j@example.com', 'Jane', SKU);
    const { text } = sent[0];
    const i = text.indexOf('Your free MindSpan assessment');
    expect(i).toBeGreaterThan(text.indexOf('You will get a shipping confirmation email'));
    expect(i).toBeLessThan(text.indexOf('Questions? Reply to this email'));
  });

  it('keeps the brand link and uses no Genesis wording', async () => {
    await sendWelcome('j@example.com', 'Jane', SKU);
    expect(sent[0].html).toContain('<a href="https://my4mlife.com/?utm_source=push-patch');
    expect(`${sent[0].text}${sent[0].html}`).not.toMatch(/genesis/i);
  });
});

describe('decline email', () => {
  it('does not contain the assessment invitation', async () => {
    await sendDeclined('j@example.com', 'Jane', SKU);
    const { text, html } = sent[0];
    for (const s of [text, html]) {
      expect(s).not.toContain('src=push-patch-buyer');
      expect(s).not.toContain('MindSpan');
      expect(s).not.toContain('Take the assessment');
    }
  });
});

import { sendRefillShipped, sendRefillNotice, sendRefillPaymentFailed, sendRefillChangeReported } from './emails';

describe('refill emails', () => {
  it('shipped: blend name only, change/cancel instructions, next charge, no genesis/formula', async () => {
    await sendRefillShipped({ to: 'j@example.com', firstName: 'Jane', blendName: 'Repair', refillNumber: 2, refillsAuthorized: 4, nextChargeDate: 'December 27, 2026' });
    const m = sent[0];
    expect(m.subject).toBe('Your next Push Patch box is on its way');
    expect(m.from).toBe('support');
    expect(m.text).toContain('Hi Jane,');
    expect(m.text).toContain('Repair');
    expect(m.text).toContain('2 of 4');
    expect(m.text).toContain('December 27, 2026');
    expect(m.text).toContain('Reply to this email or write to support@my4mlife.com');
    expect(m.text).toContain('The My4MLife team');
    expect(`${m.text}${m.html}`).not.toMatch(/genesis|BPC|NAD\+ \d/i);
  });
  it('shipped: omits next charge when absent', async () => {
    await sendRefillShipped({ to: 'j@example.com', firstName: 'Jane', blendName: 'Repair', refillNumber: 1, refillsAuthorized: 4 });
    expect(sent[0].text).not.toMatch(/next charge/i);
  });
  it('notice to TJ is one line', async () => {
    await sendRefillNotice({ name: 'Jane Doe', blendName: 'Repair', refillNumber: 2, refillsAuthorized: 4, ref: 'in_123' });
    expect(sent[0].to).toBe('drtj@my4mlife.com');
    expect(sent[0].text.trim().split('\n')).toHaveLength(1);
    expect(sent[0].text).toContain('Jane Doe');
    expect(sent[0].text).toContain('2 of 4');
    expect(sent[0].text).toContain('in_123');
  });
  it('notice mentions an updated shipping address, no address text', async () => {
    await sendRefillNotice({ name: 'Jane Doe', blendName: 'Repair', refillNumber: 2, refillsAuthorized: 4, ref: 'in_123', shipToUpdatedAt: '2026-11-20T10:00:00.000Z' });
    expect(sent[0].text).toContain('Shipping address updated 2026-11-20');
    expect(sent[0].text.trim().split('\n')).toHaveLength(1);
  });
  it('payment failed links the hosted invoice', async () => {
    await sendRefillPaymentFailed({ to: 'j@example.com', firstName: 'Jane', hostedInvoiceUrl: 'https://invoice.stripe.com/i/x' });
    expect(sent[0].text).toContain('https://invoice.stripe.com/i/x');
    expect(sent[0].to).toBe('j@example.com');
  });
  it('payment failed, Push Patch copy unchanged when no productName', async () => {
    await sendRefillPaymentFailed({ to: 'j@example.com', firstName: 'Jane', hostedInvoiceUrl: 'https://invoice.stripe.com/i/x' });
    expect(sent[0].subject).toBe("We couldn't process your Push Patch payment");
    expect(sent[0].text).toContain('your next Push Patch box, so it has not shipped yet');
  });
  it('payment failed, manual Rx: product name, Rx footer, no Push Patch/supplement wording', async () => {
    await sendRefillPaymentFailed({ to: 'j@example.com', firstName: 'Jane', hostedInvoiceUrl: 'https://invoice.stripe.com/i/x', productName: 'Gut-Brain Rx' });
    const m = sent[0];
    expect(m.subject).toBe("We couldn't process your Gut-Brain Rx payment");
    expect(m.from).toBe('support');
    expect(m.text).toContain('https://invoice.stripe.com/i/x');
    expect(m.text).toContain('prescription refill from My4MLife');
    expect(m.text).not.toMatch(/Push Patch|Food and Drug|bpc|glutamine|aloe/i);
  });
  it('change reported: ids only', async () => {
    await sendRefillChangeReported({ contactId: 'c1', encounterId: 'pp-cs_1' });
    expect(sent[0].to).toBe('drtj@my4mlife.com');
    expect(sent[0].text).toContain('c1');
    expect(sent[0].text).toContain('pp-cs_1');
    expect(sent[0].text).toMatch(/provider/i);
  });
});

describe('refill reminder emails', () => {
  const LINK = 'https://example.com/r?c=c1&e=e1&exp=1&sig=ab';
  it('reminder 1: subject, copy, one-click button, no PHI beyond first name and blend', async () => {
    const { sendRefillReminder } = await import('./emails');
    await sendRefillReminder({ to: 'j@example.com', firstName: 'Jane', blendName: 'Glow', link: LINK, n: 1 });
    const m = sent[0];
    expect(m.subject).toBe('Time to reorder your Push Patch');
    expect(m.from).toBe('support');
    expect(m.text).toContain("Your last box shipped about 5 weeks ago, so you're about a week from running out.");
    expect(m.text).toContain("Just confirm your health and shipping address haven't changed, then check out.");
    expect(m.text).toContain(LINK);
    const L = LINK.replace(/&/g, '&amp;');
    expect(m.html).toContain(`<a href="${L}">${L}</a>`);
    expect(m.html).not.toMatch(/display:inline-block/);
    expect(m.text).toContain('1205 Hall Johnson Rd, Colleyville, TX 76034');
    expect(m.html).toContain('Prefer it automatic? Choose auto-ship on the next screen.');
  });
  it('reminder 2 subject; re-review links to /go/push-patch', async () => {
    const { sendRefillReminder, sendRefillReReview } = await import('./emails');
    await sendRefillReminder({ to: 'j@example.com', firstName: 'Jane', blendName: 'Glow', link: LINK, n: 2 });
    expect(sent[0].subject).toBe('Reminder: reorder your Push Patch');
    await sendRefillReReview({ to: 'j@example.com', firstName: 'Jane' });
    expect(sent[1].subject).toMatch(/re-review/);
    expect(sent[1].text).toContain('https://my4mlife.com/go/push-patch');
  });
});


describe('manual Rx refill emails (Gut-Brain Rx)', () => {
  it('patient email: preparing, not shipped, no tracking, from support, brand footer, no ingredients', async () => {
    const { sendRefillPreparing } = await import('./emails');
    await sendRefillPreparing({ to: 'b@example.com', firstName: 'Riley', productName: 'Gut-Brain Rx', refillNumber: 1, refillsAuthorized: 2, nextChargeDate: 'December 20, 2026' });
    const m = sent[sent.length - 1];
    expect(m).toMatchObject({ to: 'b@example.com', from: 'support', subject: "We're preparing your Gut-Brain Rx refill" });
    expect(m.text).toContain("We're preparing your Gut-Brain Rx refill");
    expect(m.text).toContain('refill 1 of 2');
    expect(m.text).toContain('December 20, 2026');
    expect(m.text).toContain('1205 Hall Johnson Rd');
    expect(m.text).not.toMatch(/on its way|tracking number|Push Patch|bpc|glutamine|aloe/i);
  });
  it('TJ action email: subject, full name, phone, address; no health text', async () => {
    const { buildManualRefillOrderEmail } = await import('./emails');
    const m = buildManualRefillOrderEmail({ productName: 'Gut-Brain Rx', firstName: 'Riley', lastName: 'Sample', phone: '555-0100', refillNumber: 1, refillsAuthorized: 2, ref: 'in_9',
      shipTo: { name: 'Riley Sample', line1: '1 Main St', line2: 'Apt <2>', city: 'Austin', state: 'TX', postalCode: '78701' } });
    expect(m.subject).toBe('[ACTION NEEDED] Place pharmacy order: Riley S., Gut-Brain Rx refill 1 of 2');
    for (const s of ['Riley Sample', '555-0100', '1 Main St', 'Austin, TX 78701', 'in_9']) expect(m.text).toContain(s);
    expect(m.html).toContain('Apt &lt;2&gt;');
    expect(m.text).not.toMatch(/bpc|glutamine|aloe/i);
  });
  it('TJ action email carries the approved dose when given (GLP-1 renewals); Gut-Brain copy has no dose line', async () => {
    const { buildManualRefillOrderEmail } = await import('./emails');
    const base = { productName: 'GLP-1 · Sema (semaglutide)', firstName: 'Riley', lastName: 'Sample', phone: '', refillNumber: 1, refillsAuthorized: 8, ref: 'in_9' };
    expect(buildManualRefillOrderEmail({ ...base, dose: '0.5 mg' }).text).toContain('Dose: 0.5 mg');
    expect(buildManualRefillOrderEmail(base).text).not.toMatch(/Dose:/);
  });
  it('TJ action email flags a missing address', async () => {
    const { buildManualRefillOrderEmail } = await import('./emails');
    const m = buildManualRefillOrderEmail({ productName: 'Gut-Brain Rx', firstName: 'Riley', lastName: 'Sample', phone: '', refillNumber: 2, refillsAuthorized: 2, ref: 'in_9' });
    expect(m.text).toMatch(/NO ADDRESS ON FILE/);
  });
  it('reminders: Push Patch copy unchanged; manual copy says Gut-Brain Rx and uses weeks from days', async () => {
    const { sendRefillReminder, sendRefillReReview } = await import('./emails');
    await sendRefillReminder({ to: 'j@example.com', firstName: 'Jane', blendName: 'Glow', link: 'https://x/y', n: 1 });
    expect(sent[sent.length - 1].subject).toBe('Time to reorder your Push Patch');
    await sendRefillReminder({ to: 'b@example.com', firstName: 'Riley', blendName: 'Gut-Brain Rx', link: 'https://x/y', n: 1, productName: 'Gut-Brain Rx', intervalDays: 30 });
    const a = sent[sent.length - 1];
    expect(a.subject).toBe('Time to reorder your Gut-Brain Rx');
    expect(a.text).toContain('Gut-Brain Rx');
    expect(a.text).not.toMatch(/Push Patch|5 weeks/);
    await sendRefillReminder({ to: 'b@example.com', firstName: 'Riley', blendName: 'Gut-Brain Rx', link: 'https://x/y', n: 2, productName: 'Gut-Brain Rx', intervalDays: 30 });
    expect(sent[sent.length - 1].subject).toBe('Reminder: reorder your Gut-Brain Rx');
    await sendRefillReReview({ to: 'b@example.com', firstName: 'Riley', productName: 'Gut-Brain Rx' });
    const r = sent[sent.length - 1];
    expect(r.text).toContain('Gut-Brain Rx');
    expect(r.text).not.toMatch(/go\/push-patch|Push Patch/);
  });
});

describe('GLP-1 emails', () => {
  it('welcome: physicians network, ships after pharmacy fills, tracking, brand; no Push Patch, no named physician, from support', async () => {
    await sendGlp1Welcome('j@example.com', 'Jane', 'glp1-sema');
    const m = sent[0];
    expect(m.from).toBe('support');
    expect(m.text).toContain("our network's licensed physicians");
    expect(m.text).toMatch(/ships after the pharmacy fills/i);
    expect(m.text).toMatch(/tracking/i);
    expect(m.text).toContain('GLP-1 · Sema (semaglutide)');
    expect(m.text).toContain('My4MLife');
    expect(m.text).not.toMatch(/push patch|genesis|\bDr\./i);
  });
  it('decline: GLP-1 wording, refund within 10 business days, no Push Patch', async () => {
    await sendGlp1Declined('j@example.com', 'Jane', 'glp1-reta');
    expect(sent[0].subject).toMatch(/GLP-1/);
    expect(sent[0].text).toContain('10 business days');
    expect(sent[0].text).not.toMatch(/push patch/i);
  });
  it('TJ order email: subject + full details', () => {
    const e = buildGlp1OrderEmail({ firstName: 'Jane', lastName: 'Doe', dob: '1980-01-02', productName: 'GLP-1 · Sema (semaglutide)', dose: '0.5 mg', phone: '555-1',
      ship: { name: 'Jane Doe', address: { line1: '1 A St', city: 'Austin', state: 'TX', postal_code: '78701' } }, autoShip: true, encounterId: 'g1-cs_1' });
    expect(e.subject).toBe('[ACTION NEEDED] Place pharmacy order: Jane D. · GLP-1 · Sema (semaglutide) · 0.5 mg');
    for (const x of ['Jane Doe', '1980-01-02', '0.5 mg', '1 A St', 'Austin, TX 78701', '555-1', 'Auto-ship: yes', 'g1-cs_1']) expect(e.text).toContain(x);
  });
});

describe('buildGlp1OrderEmail test mode', () => {
  const a = { firstName: 'Jane', lastName: 'Doe', productName: 'P', dose: '1 mg', phone: '1', autoShip: false, encounterId: 'e' };
  it('prefixes [TEST] only when testMode', () => {
    expect(buildGlp1OrderEmail({ ...a, testMode: true }).subject).toMatch(/^\[TEST\] \[ACTION NEEDED\]/);
    expect(buildGlp1OrderEmail(a).subject).toMatch(/^\[ACTION NEEDED\]/);
  });
});

// ---- Charge on approval emails ----
const GLP = 'glp1-reta';
const UPD = 'https://example.com/?t=abc.def';
const forbidden = (m: any) => {
  const all = `${m.subject}\n${m.text}\n${m.html}`;
  expect(all).not.toMatch(/retatrutide/i);
  expect(all).not.toMatch(/coming soon/i);
  expect(all).not.toMatch(/discount/i);
  expect(all).not.toContain('%');
};

describe('charge-on-approval emails', () => {
  it('approved + charged: amount, Push Patch lane, no tagline', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', SKU, 45000, { autoShip: false, intervalDays: 28, renewalCents: 45000 });
    const m = sent[0];
    expect(m.subject).toBe('Your Push Patch is approved and your card was charged');
    expect(m.text).toContain('$450.00');
    expect(m.text).not.toContain('every 28 days');
    expect(m.text).not.toContain('identity and your dignity');
    forbidden(m);
  });

  it('auto-ship with a first-order price: the renewal sentence uses the full price, never the amount just charged', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', 'glp1-sema', 27500, { autoShip: true, intervalDays: 28, renewalCents: 32500 });
    const m = sent[0];
    expect(m.text).toContain('Your card was charged $275.00 today.');
    expect(m.text).toContain('Your next order ships every 28 days at $325.00, the full monthly price, until you cancel.');
    expect(m.text.match(/\$275\.00/g)).toHaveLength(1);
    forbidden(m);
  });

  it('auto-ship $50: renewal at the auto-ship price, worded as such, never "full monthly price"', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', 'glp1-sema', 27500, { autoShip: true, intervalDays: 28, renewalCents: 27500, autoShipPrice: true });
    expect(sent[0].text).toContain('Your next order ships every 28 days at $275.00, your auto-ship price, until you cancel.');
    expect(sent[0].text).not.toContain('full monthly price');
  });

  it('auto-ship at one price reads exactly as before', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', 'glp1-sema', 32500, { autoShip: true, intervalDays: 28, renewalCents: 32500 });
    expect(sent[0].text).toContain('Your next order ships every 28 days at $325.00 until you cancel. To skip or cancel, write to support@my4mlife.com at least 48 hours before the next billing date.');
  });

  it('approved + charged GLP-1 auto-ship, older saved quote: renewal line and cancel instructions', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', GLP, 37500, { autoShip: true, intervalDays: 28, renewalCents: 37500 });
    const m = sent[0];
    expect(m.subject).toBe('Your GLP-1 is approved and your card was charged');
    expect(m.text).toContain('$375.00 today');
    expect(m.text).toContain('Your next order ships every 28 days at $375.00 until you cancel.');
    expect(m.text).toContain('at least 48 hours before the next billing date');
    expect(m.text).toContain('support@my4mlife.com');
    expect(m.text).toContain('GLP-3 · Reta');
    forbidden(m);
  });

  it('declined, nothing charged', async () => {
    await sendDeclinedNothingCharged('j@example.com', 'Jane', SKU);
    const m = sent[0];
    expect(m.subject).toBe("You weren't cleared for the Push Patch. Nothing was charged");
    expect(m.text).toContain('Nothing was charged');
    expect(m.text).toContain('no refund');
    expect(m.text).toContain('Reply to this email');
    forbidden(m);
  });

  it('card failed: link in text and html, 7 days, nothing charged or shipped', async () => {
    await sendCardFailed('j@example.com', 'Jane', GLP, 37500, UPD);
    const m = sent[0];
    expect(m.subject).toBe('Your GLP-1 is approved. We need a new card to finish your order');
    expect(m.text).toContain(UPD);
    expect(m.html).toContain(`href="${UPD}"`);
    expect(m.text).toContain('$375.00');
    expect(m.text).toMatch(/nothing has been charged/i);
    expect(m.text).toMatch(/nothing has shipped/i);
    expect(m.text).toContain('7 days');
    expect(m.text).toMatch(/bank/i);
    forbidden(m);
  });

  it.each([1, 3] as const)('reminder day %i', async (d) => {
    await sendCardFailReminder('j@example.com', 'Jane', SKU, 45000, UPD, d);
    const m = sent[0];
    expect(m.text).toContain(UPD);
    expect(m.html).toContain(`href="${UPD}"`);
    expect(m.text).toContain('$450.00');
    if (d === 1) { expect(m.subject).toBe('Reminder: update your card to finish your Push Patch order'); expect(m.text).not.toContain('4 days'); }
    else { expect(m.subject).toBe('Last reminder: your Push Patch order closes in 4 days'); expect(m.text).toContain('closes in 4 days'); }
    forbidden(m);
  });

  it('charge closed', async () => {
    await sendChargeClosed('j@example.com', 'Jane', GLP);
    const m = sent[0];
    expect(m.subject).toBe('Your GLP-1 order has closed. Nothing was charged');
    expect(m.text).toContain('Nothing was charged');
    expect(m.text).toMatch(/reply/i);
    forbidden(m);
  });
});

describe('TJ order emails: DFW delivery line', () => {
  const g = { firstName: 'Jane', lastName: 'Doe', productName: 'GLP-1 · Sema (semaglutide)', dose: '0.5 mg', phone: '1', autoShip: false, encounterId: 'e' };
  const ship = (z?: string | null) => ({ name: 'Jane Doe', address: { line1: '1 A St', city: 'X', state: 'TX', postal_code: z ?? null } });
  it('first order: DFW, outside, and missing/malformed ZIP', () => {
    expect(buildGlp1OrderEmail({ ...g, ship: ship('76034-1234') }).text).toContain('Delivery: DFW: pharmacy-filled syringes, home delivery');
    expect(buildGlp1OrderEmail({ ...g, ship: ship('78701') }).text).toContain('Delivery: Outside DFW: standard shipping');
    expect(buildGlp1OrderEmail({ ...g, ship: ship('7803') }).text).toContain('Delivery: Check the address: no valid ZIP');
    expect(buildGlp1OrderEmail({ ...g, ship: null }).text).toContain('Check the address: no valid ZIP');
  });
  it('GLP refills carry the line; Gut-Brain refills never do', async () => {
    const { buildManualRefillOrderEmail } = await import('./emails');
    const r = { firstName: 'B', lastName: 'S', phone: '', refillNumber: 1, refillsAuthorized: 8, ref: 'in_9', shipTo: { line1: '1 A', city: 'Fort Worth', state: 'TX', postalCode: '76101' } };
    expect(buildManualRefillOrderEmail({ ...r, productName: 'GLP-1 · Sema (semaglutide)' }).text).toContain('DFW: pharmacy-filled syringes, home delivery');
    expect(buildManualRefillOrderEmail({ ...r, productName: 'GLP-3 · Reta', shipTo: { ...r.shipTo, postalCode: '10001' } }).text).toContain('Outside DFW: standard shipping');
    expect(buildManualRefillOrderEmail({ ...r, productName: 'GLP-2 · Tirzep (tirzepatide)', shipTo: undefined }).text).toContain('no valid ZIP');
    expect(buildManualRefillOrderEmail({ ...r, productName: 'Gut-Brain Rx' }).text).not.toMatch(/DFW|valid ZIP/);
  });
  it('customer emails never carry it', async () => {
    const { sendGlp1Welcome } = await import('./emails');
    await sendGlp1Welcome('j@example.com', 'Jane', 'glp1-sema');
    expect(JSON.stringify(sent)).not.toMatch(/DFW|syringes, home delivery/);
  });
});

describe('care coordinator call (GLP-1, optional)', () => {
  const o = { firstName: 'Jane', lastName: 'Doe', productName: 'GLP-1 · Sema (semaglutide)', dose: '0.5 mg', phone: '555-0100', autoShip: true, encounterId: 'e' };
  const LINE = 'You asked for a call. A care coordinator will call you within one business day, between 10 a.m. and 4 p.m. Central.';
  it('TJ order email: call line above the patient details only when asked', () => {
    const t = buildGlp1OrderEmail({ ...o, followUpCall: true }).text;
    expect(t).toContain('CALL REQUESTED: care coordinator call within one business day, 555-0100');
    expect(t.indexOf('CALL REQUESTED')).toBeLessThan(t.indexOf('Patient:'));
    expect(buildGlp1OrderEmail({ ...o, phone: '', followUpCall: true }).text).toContain('within one business day, (none on file)');
    for (const followUpCall of [false, undefined]) expect(buildGlp1OrderEmail({ ...o, followUpCall }).text).not.toMatch(/CALL REQUESTED|coordinator/i);
  });
  it('approval email: the line shows only when asked', async () => {
    await sendGlp1Welcome('j@example.com', 'Jane', 'glp1-sema', true);
    expect(sent[0].text).toContain(LINE); expect(sent[0].html).toContain(LINE);
    for (const v of [false, undefined]) { await sendGlp1Welcome('j@example.com', 'Jane', 'glp1-sema', v); expect(sent[sent.length - 1].text).not.toMatch(/coordinator/i); }
  });
  it('declines, card emails and refills never mention it', async () => {
    const { sendRefillPreparing, buildManualRefillOrderEmail } = await import('./emails');
    await sendGlp1Declined('j@example.com', 'Jane', 'glp1-sema');
    await sendDeclinedNothingCharged('j@example.com', 'Jane', 'glp1-sema');
    await sendCardFailed('j@example.com', 'Jane', 'glp1-sema', 27500, UPD);
    await sendRefillPreparing({ to: 'j@example.com', firstName: 'Jane', productName: o.productName, refillNumber: 1, refillsAuthorized: 8 });
    const refill = buildManualRefillOrderEmail({ productName: o.productName, firstName: 'Jane', lastName: 'Doe', phone: '1', refillNumber: 1, refillsAuthorized: 8, ref: 'in_1', followUpCall: true } as any);
    for (const m of [...sent, refill]) expect(m.text).not.toMatch(/CALL REQUESTED|coordinator/i);
  });
});

describe('patch auto-ship approval email', () => {
  it('states the auto-ship price every 42 days and the refills limit', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', SKU, 55000, { autoShip: true, intervalDays: 42, renewalCents: 55000, autoShipPrice: true });
    const t = sent[sent.length - 1].text;
    expect(t).toContain('Your next order ships every 42 days at $550.00, your auto-ship price, until you cancel or your prescription\'s refills run out.');
    expect(t).not.toContain('full monthly price');
  });
});

describe('single order approval email', () => {
  it('says nothing more will be charged and promises no next order', async () => {
    await sendApprovedCharged('j@example.com', 'Jane', 'glp1-sema', 27500, { autoShip: false, singleOrder: true, intervalDays: 28, renewalCents: 27500 });
    const t = sent[sent.length - 1].text;
    expect(t).toContain('This is a single order. Nothing more will be charged.');
    expect(t).not.toContain('Your next order ships');
  });
});
