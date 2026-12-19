import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { orderQuoteScript } from '../src/lib/orderQuote';
import { paymentCopy } from '../src/data/paymentCopy';
import { PUSH_PATCH_BLENDS, ppAutoShipUsd } from '../src/data/pushPatch';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const landing = read('../src/components/push-patch/PushPatchLanding.astro');
const on = paymentCopy(true);

function setup() {
  const win: any = {};
  new Function('window', orderQuoteScript())(win);
  const calls: any[] = [];
  const pending: Array<{ body: any; resolve: (r: any) => void; reject: () => void }> = [];
  const q = win.PPQuote.create({
    getRef: () => 'AMB1', getW: () => '',
    onChange: () => {},
    post: (body: any) => { calls.push(body); return new Promise((resolve, reject) => pending.push({ body, resolve, reject: () => reject(new Error('net')) })); },
  });
  q.reset('sku', 79500);
  return { PPQuote: win.PPQuote, q, calls, pending };
}
const autoOk = { status: 200, json: { skuId: 's', listCents: 79500, amountCents: 69500, discountCents: 10000, renewalCents: 69500 } };

describe('prices per blend', () => {
  it('auto-ship is list minus $100 for every blend', () => {
    expect(PUSH_PATCH_BLENDS.map((b) => ppAutoShipUsd(b))).toEqual([550, 450, 695, 600, 550, 550, 550]);
  });
});

describe('quote with auto-ship', () => {
  it('asks the server with autoShip and no code, and the total comes from the quote', async () => {
    const { q, calls, pending } = setup();
    q.setAutoShip(true);
    const p = q.checkAuto();
    expect(calls[0]).toEqual({ quote: true, skuId: 'sku', autoShip: true, ref: 'AMB1' });
    pending[0].resolve(autoOk);
    const v = await p;
    expect(v).toMatchObject({ autoShip: true, status: 'autoship', totalCents: 69500, discountCents: 10000, renewalCents: 69500 });
  });
  it('never sends a code while auto-ship is on, and typed codes never block submit', async () => {
    const { q, calls } = setup();
    q.setAutoShip(true);
    q.check('SAVE50', false);
    expect(calls).toHaveLength(0);
    expect(q.needsApply('SAVE50')).toBe(false);
    expect(await q.ensure('SAVE50')).toBe('ok');
  });
  it('a stale auto-ship answer is ignored after switching to one set', async () => {
    const { q, pending } = setup();
    q.setAutoShip(true);
    const p = q.checkAuto();
    q.setAutoShip(false);
    pending[0].resolve(autoOk);
    const v = await p;
    expect(v).toMatchObject({ autoShip: false, status: 'none', totalCents: 79500 });
  });
  it('switching back allows the code check again', async () => {
    const { q, calls, pending } = setup();
    q.setAutoShip(true); q.setAutoShip(false);
    const p = q.check('abc', false);
    expect(calls[0]).toMatchObject({ quote: true, promoCode: 'ABC' });
    expect(calls[0].autoShip).toBeUndefined();
    pending[0].resolve({ status: 200, json: { listCents: 79500, amountCents: 70000, discountCents: 9500, code: 'ABC' } });
    expect((await p).status).toBe('applied');
  });
  it('a timeout or 503 never locks anyone out: status failed, list price shown', async () => {
    const a = setup(); a.q.setAutoShip(true);
    const p1 = a.q.checkAuto(); a.pending[0].reject();
    expect(await p1).toMatchObject({ status: 'autoship-failed', totalCents: 79500 });
    const b = setup(); b.q.setAutoShip(true);
    const p2 = b.q.checkAuto(); b.pending[0].resolve({ status: 503, json: null });
    expect((await p2).status).toBe('autoship-failed');
  });
  it('reset (new dialog) clears auto-ship', () => {
    const { q } = setup();
    q.setAutoShip(true);
    expect(q.view().autoShip).toBe(true);
    q.reset('sku2', 55000);
    expect(q.view().autoShip).toBe(false);
  });
});

describe('the posted order fields', () => {
  const { PPQuote } = setup();
  it('auto-ship chosen on the main page: autoShip true and consent v3', () => {
    expect(PPQuote.orderFields({ planActive: true, plan: 'auto', partnerPage: false })).toEqual({ autoShip: true, consentVersion: 'consent-telehealth-push-patch-v3' });
  });
  it('one set: autoShip false, still v3', () => {
    expect(PPQuote.orderFields({ planActive: true, plan: 'once', partnerPage: false })).toEqual({ autoShip: false, consentVersion: 'consent-telehealth-push-patch-v3' });
  });
  it('choice hidden (stored partner ref): autoShip false even if a radio is checked', () => {
    expect(PPQuote.orderFields({ planActive: false, plan: 'auto', partnerPage: false }).autoShip).toBe(false);
  });
  it('partner page: autoShip false and no consent version, as today', () => {
    const f = PPQuote.orderFields({ planActive: false, plan: '', partnerPage: true });
    expect(f.autoShip).toBe(false);
    expect(f.consentVersion).toBeUndefined();
  });
  it('the page puts exactly those fields in the posted payload', () => {
    expect(landing).toContain('window.PPQuote.orderFields({ planActive: planActive(), plan: plan(), partnerPage: PARTNER_PAGE })');
    expect(landing).toContain('payload.autoShip = of.autoShip;');
    expect(landing).toContain('payload.consentVersion = of.consentVersion;');
  });
});

describe('page behavior', () => {
  it('two real radios, neither pre-checked, partner page gets none', () => {
    expect(landing).toMatch(/<input type="radio" name="pp-plan" id="pp-autoship" value="auto" \/>/);
    expect(landing).toMatch(/<input type="radio" name="pp-plan" id="pp-once" value="once" \/>/);
    expect(landing).not.toMatch(/name="pp-plan"[^>]*checked/);
    expect(landing).toContain('const showPlan = CHARGE_ON_APPROVAL && !partner;');
  });
  it('Buy without a choice asks, scrolls and focuses; pageshow resyncs; rows set the same radios', () => {
    expect(landing).toContain('if (planActive() && !plan())');
    expect(landing).toContain("window.addEventListener('pageshow', syncPlan)");
    expect(landing).toContain("(r.getAttribute('data-pick') === 'auto' ? radioAuto : radioOnce).checked = true;");
    expect(landing.indexOf('data-pick="auto"')).toBeLessThan(landing.indexOf('data-pick="once"'));
  });
  it('stored partner refs without the ambassador flag hide the choice', () => {
    expect(landing).toContain('if (!o || o.a === 1) return true;');
    expect(landing).toContain("new URL(location.href).searchParams.get('a') === '1' || (prev && prev.ref === r && prev.a === 1");
  });
  it('nothing is sent after the dialog closes', () => {
    expect(landing).toContain('if (!cur || !dlg.open) return;');
  });
  it('no text says patches are one-time only on the main page', () => {
    expect(on.ppOneTimeFine).not.toMatch(/not subscriptions/);
  });
});

describe('copy', () => {
  it('consent has the spec sentence; legacy wording is untouched', () => {
    expect(on.ppConsentPayment).toContain("If I chose auto-ship, it begins only after approval, and a new set is then charged at the auto-ship price shown at checkout and shipped every 6 weeks until I cancel or my prescription's refills run out.");
    expect(on.ppConsentPaymentLegacy).toBe('I understand my card is saved at checkout and charged only if the physician approves my order, for no more than the amount shown at checkout. If I am not cleared, I am not charged.');
  });
  it('box, notice and terms', () => {
    expect(on.ppNotChargedAuto).toMatch(/\{total\}, then \{total\} every 6 weeks until you cancel/);
    expect(on.ppAutoShipNoCodes).toBe('Auto-ship is already $100 off every order. Codes can\u2019t be combined with it.');
    expect(on.ppAutoShipTerms).toContain('Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.');
  });
  it('refund policy covers patch auto-ship and keeps the cancellation sentence', () => {
    const p = on.refundPolicySection!.paragraphs.find((t) => /Push Patch/.test(t) && /auto-ship/.test(t))!;
    expect(p).toContain('every 6 weeks');
    expect(p).toContain('Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.');
  });
  it('no Genesis or physician name', () => {
    expect(JSON.stringify(on)).not.toMatch(/Genesis|Dr\. /);
  });
  it('Buy shows only the blend name until a plan is chosen, then that plan price', () => {
    expect(landing).toContain("on && !p ? 'Buy ' + (btns[i].getAttribute('data-name') || '') : 'Buy \\u2014 $' + (on && p === 'auto' ? au : list)");
  });
});

describe('stored ref without the ambassador flag', () => {
  const glp = read('../src/components/glp1/Glp1Landing.astro');
  it('asks the server once, with the exact quote body, and only a 200 shows the choice', () => {
    expect(landing).toContain("JSON.stringify({ quote: true, skuId: sku, autoShip: true, ref: ref })");
    expect(landing).toContain("r.status === 200 && r.json && typeof r.json.amountCents === 'number'");
    expect(landing).toContain('return asked.ref === o.ref && asked.ok;');
    expect(landing).toContain('if (!PLAN_ON || PARTNER_PAGE || !planBox || !o || o.a === 1) return;');
  });
  it('remembers only on 200, never disturbs an open order', () => {
    expect(landing).toContain('{ ref: ref, exp: now.exp, a: 1 }');
    expect(landing).toContain('if (on && planBox.hidden && dlg.open) return;');
    expect(landing).toContain("dlg.addEventListener('close', syncPlan);");
  });
  it('both pages keep a known flag for the same ref and drop it for a different ref', () => {
    for (const src of [landing, glp]) expect(src).toContain('prev.ref === r && prev.a === 1');
  });
  it('the auto-ship fine print shows only when the choice is visible', () => {
    expect(landing).toContain('id="pp-fine-old">All six-patch sets are one-time purchases');
    expect(landing).toContain('id="pp-fine-new" hidden');
    expect(landing).toContain('if (newFine) newFine.hidden = !on;');
  });
});
