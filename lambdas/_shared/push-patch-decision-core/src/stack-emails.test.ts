// Patient and TJ emails for GLP stacks. Plain GLP / patch copy is pinned by plain-emails.golden.test.ts.
import { describe, it, expect, beforeEach, vi } from 'vitest';
const sent: any[] = [];
vi.mock('./mailer', () => ({ send: async (m: any) => { sent.push(m); } }));
import * as E from './emails';
import { STACK_SKUS, STACK_NAMES } from './stacks';
import { boxContents } from './stack-emails';
import { HOWTO_URL, SAFETY } from './patch-copy';

beforeEach(() => { sent.length = 0; });
const T = 'glp1-sema-tesa', S = 'glp1-tirzep-super', to = 'j@example.com', url = 'https://example.com/?t=a';
const NO_PATCH = 'No patch set in this box (two sets cover 12 weeks)';
const allPatient = async (sku: string) => {
  await E.sendGlp1Welcome(to, 'Jane', sku); await E.sendGlp1Declined(to, 'Jane', sku); await E.sendDeclinedNothingCharged(to, 'Jane', sku);
  await E.sendApprovedCharged(to, 'Jane', sku, 52400, { autoShip: true, intervalDays: 28, renewalCents: 52400, autoShipPrice: true });
  await E.sendCardFailed(to, 'Jane', sku, 52400, url); for (const d of [1, 3] as const) await E.sendCardFailReminder(to, 'Jane', sku, 52400, url, d);
  await E.sendChargeClosed(to, 'Jane', sku);
  for (const box of [2, 3]) await E.sendRefillPreparing({ to, firstName: 'Jane', productName: STACK_NAMES[sku]!, refillNumber: box - 1, refillsAuthorized: 8, stack: { sku, box } });
};

describe('patient emails', () => {
  it.each([...STACK_SKUS])('%s: named as a stack everywhere, no forbidden words', async (sku) => {
    await allPatient(sku);
    expect(sent).toHaveLength(10);
    for (const m of sent) {
      const all = `${m.subject}\n${m.text}\n${m.html}`;
      expect(all).not.toMatch(/genesis|retatrutide|coming soon|\bDr\.|syringe|discount|dignity|\bmg\b/i);
      expect(m.text).toContain(STACK_NAMES[sku]); expect(m.subject).not.toMatch(/your GLP-1 (is|order)/i);
    }
    for (const m of sent.slice(0, 8)) { expect(m.subject).toContain('GLP stack'); expect(m.text).toContain('because you placed a GLP stack order'); }
  });
  it('welcome, tesamorelin stack: both items, no patch copy', async () => {
    await E.sendGlp1Welcome(to, 'Jane', T); const m = sent[0];
    expect(m.subject).toBe('Welcome: your GLP stack is approved');
    expect(m.text).toContain('What is in your box\n- GLP-1 · Sema (semaglutide): four weeks, one dose a week\n- Tesamorelin: four weeks, on the schedule your physician set\n\n');
    expect(m.text).not.toMatch(/patch/i);
  });
  it('welcome, super stack: the patch set, how-to link and safety sentence', async () => {
    await E.sendGlp1Welcome(to, 'Jane', S); const { text } = sent[0];
    expect(text).toContain('- One Metabolic Push Patch set: six patches, one a week for six weeks. It ships separately from your medication.');
    expect(text).toContain(HOWTO_URL); expect(text).toContain(SAFETY);
  });
  it('refill: box with a patch set has how-to and safety; box 3 says why there is none', async () => {
    const go = (box: number) => E.sendRefillPreparing({ to, firstName: 'Jane', productName: STACK_NAMES[S]!, refillNumber: box - 1, refillsAuthorized: 8, stack: { sku: S, box } });
    await go(2); await go(3);
    expect(sent[0].text).toContain('One Metabolic Push Patch set'); expect(sent[0].text).toContain(HOWTO_URL); expect(sent[0].text).toContain(SAFETY);
    expect(sent[1].text).toContain('No patch set this time: your last two sets cover 12 weeks.'); expect(sent[1].text).not.toContain(SAFETY); expect(sent[1].text).not.toContain(HOWTO_URL);
  });
  it('auto-ship line: until you cancel or the refills run out; only for stacks and patches', async () => {
    await E.sendApprovedCharged(to, 'Jane', S, 99900, { autoShip: true, intervalDays: 28, renewalCents: 99900, autoShipPrice: true });
    expect(sent[0].text).toContain("Your next order ships every 28 days at $999.00, your auto-ship price, until you cancel or your prescription's refills run out.");
    expect(sent[0].text).toContain('Your patch set ships separately');
  });
});

it('a price over $1,000 is written with its comma', async () => {
  await E.sendApprovedCharged(to, 'Jane', S, 109900, { autoShip: false, intervalDays: 28, renewalCents: 109900 });
  expect(sent[0].text).toContain('Your card was charged $1,099.00 today.');
});

describe('TJ emails', () => {
  const a = { firstName: 'Jane', lastName: 'Doe', dob: '1980-01-02', productName: STACK_NAMES[S]!, dose: '2.5 mg weekly + tesamorelin 2 mg nightly', phone: '1', autoShip: true, encounterId: 'g1-cs_1',
    ship: { name: 'Jane Doe', address: { line1: '1 A St', city: 'Dallas', state: 'TX', postal_code: '75201' } } };
  it.each([
    [1, 'sent', '- Metabolic Push Patch set: order SENT to Genesis'], [2, 'test', '- Metabolic Push Patch set: test mode, the Genesis form went to you only'],
    [1, 'failed', '- Metabolic Push Patch set: NOT sent, place by hand'], [3, 'none', `- ${NO_PATCH}`],
    [1, 'unsure', '- Metabolic Push Patch set: may not have been sent. Check your copy of the Genesis email before placing it'],
  ] as const)('super stack box %i, patch %s', (box, patch, line) => {
    const t = boxContents(S, box, patch);
    expect(t).toBe(`Box ${box} contents:\n- GLP-2 · Tirzep (tirzepatide)\n- Tesamorelin\n${line}`);
    const first = E.buildGlp1OrderEmail({ ...a, contents: t }), refill = E.buildManualRefillOrderEmail({ ...a, refillNumber: box - 1, refillsAuthorized: 8, ref: 'in_1', contents: t, shipTo: undefined });
    for (const m of [first, refill]) { expect(m.text).toContain(t); expect(m.text).toContain(a.dose); }
  });
  it('tesamorelin stack lists its two items and never mentions patches', () => { expect(boxContents(T, 1, 'none')).toBe('Box 1 contents:\n- GLP-1 · Sema (semaglutide)\n- Tesamorelin'); });
  it('first order: says the GLP and the tesamorelin still have to be ordered; the whole dose is in the body, not cut into the subject', () => {
    const m = E.buildGlp1OrderEmail({ ...a, contents: boxContents(S, 1, 'sent') });
    expect(m.subject).toBe('[ACTION NEEDED] Place pharmacy order: Jane D. · Super Stack with GLP-2 · Tirzep (tirzepatide) · box 1');
    expect(m.text).toMatch(/^Place the pharmacy order for this approved GLP stack patient: the GLP and the tesamorelin\. Neither has been sent to any pharmacy\./);
    expect(m.text).toContain('Dose: 2.5 mg weekly + tesamorelin 2 mg nightly\n');
    expect(m.text).toContain('Delivery: DFW: pharmacy-filled syringes, home delivery (GLP only; ask the pharmacy how the tesamorelin comes)');
  });
  it('outside DFW the delivery line is the usual one', () => { expect(E.buildGlp1OrderEmail({ ...a, ship: null, contents: 'x' }).text).toContain('Delivery: Check the address: no valid ZIP\n'); });
});
