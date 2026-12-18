import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { orderQuoteScript } from '../src/lib/orderQuote';
import { paymentCopy } from '../src/data/paymentCopy';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const landing = read('../src/components/push-patch/PushPatchLanding.astro');
const coa = read('../src/components/coa/CoaOrderScript.astro');
const heritage = read('../src/pages/heritage.astro');

function load() {
  const win: any = {};
  new Function('window', orderQuoteScript())(win);
  return win.PPQuote;
}
type Resp = { status: number; json?: any };
function setup(opts: { ref?: string; w?: string } = {}) {
  const Q = load();
  const calls: any[] = [];
  const pending: Array<{ body: any; resolve: (r: Resp) => void; reject: () => void }> = [];
  const views: any[] = [];
  const q = Q.create({
    getRef: () => opts.ref || '',
    getW: () => opts.w || '',
    onChange: (v: any) => views.push(v),
    post: (body: any) => { calls.push(body); return new Promise<Resp>((resolve, reject) => pending.push({ body, resolve, reject: () => reject(new Error('net')) })); },
  });
  q.reset('sku-metabolic', 79500);
  return { Q, q, calls, pending, views };
}
const ok = { status: 200, json: { skuId: 's', listCents: 79500, amountCents: 50000, discountCents: 29500, code: 'ELEN295' } };

describe('formatting', () => {
  it('whole dollars without .00, otherwise two decimals', () => {
    const Q = load();
    expect(Q.fmt(79500)).toBe('$795');
    expect(Q.fmt(50050)).toBe('$500.50');
  });
});

describe('quote state machine', () => {
  it('applies a valid code and sends the right body', async () => {
    const { q, calls, pending } = setup({ ref: 'HERITAGE', w: 'tok' });
    const p = q.check('elen295', false);
    pending[0].resolve(ok);
    const v = await p;
    expect(calls[0]).toEqual({ quote: true, skuId: 'sku-metabolic', promoCode: 'ELEN295', ref: 'HERITAGE', w: 'tok' });
    expect(v).toMatchObject({ status: 'applied', appliedCode: 'ELEN295', listCents: 79500, discountCents: 29500, totalCents: 50000 });
  });
  it('omits ref and w when absent', async () => {
    const { q, calls, pending } = setup();
    q.check('X1', false); pending[0].resolve(ok);
    expect(calls[0]).toEqual({ quote: true, skuId: 'sku-metabolic', promoCode: 'X1' });
  });
  it('rejection keeps the list price and shows the server text', async () => {
    const { q, pending } = setup();
    const p = q.check('NOPE', false);
    pending[0].resolve({ status: 400, json: { error: 'That code is not valid.' } });
    const v = await p;
    expect(v).toMatchObject({ status: 'rejected', error: 'That code is not valid.', totalCents: 79500, discountCents: 0 });
  });
  it('network failure and 5xx give the soft failure, price unchanged', async () => {
    const a = setup(); const p1 = a.q.check('A1', false); a.pending[0].reject();
    expect((await p1).status).toBe('failed');
    const b = setup(); const p2 = b.q.check('A1', false); b.pending[0].resolve({ status: 500, json: {} });
    expect(await p2).toMatchObject({ status: 'failed', totalCents: 79500 });
  });
  it('ref auto-quote: shows discount when > 0, nothing when 0, soft message on failure', async () => {
    const a = setup({ ref: 'AMB' }); const p = a.q.check('', true);
    expect(a.calls[0]).toEqual({ quote: true, skuId: 'sku-metabolic', ref: 'AMB' });
    a.pending[0].resolve({ status: 200, json: { skuId: 's', listCents: 79500, amountCents: 74500, discountCents: 5000 } });
    expect(await p).toMatchObject({ status: 'refquote', discountCents: 5000, totalCents: 74500 });
    const b = setup({ ref: 'AMB' }); const p2 = b.q.check('', true);
    b.pending[0].resolve({ status: 200, json: { skuId: 's', listCents: 79500, amountCents: 79500, discountCents: 0 } });
    expect((await p2).status).toBe('none');
    const c = setup({ ref: 'AMB' }); const p3 = c.q.check('', true); c.pending[0].reject();
    expect((await p3).status).toBe('refquote-failed');
  });
  it('no ref and no code makes no call', async () => {
    const { q, calls } = setup();
    const v = await q.check('', false);
    expect(calls.length).toBe(0);
    expect(v).toMatchObject({ status: 'none', totalCents: 79500 });
  });
  it('clearing the code returns to the starting total', async () => {
    const { q, pending } = setup();
    const p = q.check('ELEN295', false); pending[0].resolve(ok); await p;
    const v = await q.check('', false);
    expect(v).toMatchObject({ status: 'none', totalCents: 79500, discountCents: 0 });
  });
  it('ignores a stale response when the code changed', async () => {
    const { q, pending } = setup();
    const p1 = q.check('AAA', false);
    const p2 = q.check('BBB', false);
    pending[1].resolve({ status: 200, json: { listCents: 79500, amountCents: 60000, discountCents: 19500, code: 'BBB' } });
    await p2;
    pending[0].resolve(ok); await p1;
    expect(q.view()).toMatchObject({ appliedCode: 'BBB', totalCents: 60000 });
  });
  it('ignores a stale response when the blend changed', async () => {
    const { q, pending } = setup();
    const p1 = q.check('AAA', false);
    q.reset('sku-other', 55000);
    pending[0].resolve(ok); await p1;
    expect(q.view()).toMatchObject({ status: 'none', skuId: 'sku-other', totalCents: 55000 });
  });
  it('needsApply: unapplied or rejected typed code blocks, applied one does not', async () => {
    const { q, pending } = setup();
    expect(q.needsApply('')).toBe(false);
    expect(q.needsApply('elen295')).toBe(true);
    const p = q.check('ELEN295', false); pending[0].resolve(ok); await p;
    expect(q.needsApply('elen295')).toBe(false);
  });
  it('ensure: applies on submit, rejects on bad code, proceeds on network failure', async () => {
    const a = setup(); const e1 = a.q.ensure('ELEN295'); a.pending[0].resolve(ok);
    expect(await e1).toBe('ok'); expect(a.q.view().totalCents).toBe(50000);
    const b = setup(); const e2 = b.q.ensure('BAD'); b.pending[0].resolve({ status: 400, json: { error: 'No.' } });
    expect(await e2).toBe('rejected');
    const e2b = b.q.ensure('BAD'); // always re-checks
    expect(b.calls.length).toBe(2);
    b.pending[1].resolve({ status: 400, json: { error: 'No.' } });
    expect(await e2b).toBe('rejected');
    const c = setup(); const e3 = c.q.ensure('NET'); c.pending[0].reject();
    expect(await e3).toBe('ok');
    expect(await setup().q.ensure('')).toBe('ok');
  });
});

describe('review fixes', () => {
  it('503 is failed, not rejected; 400 and 410 are rejected', async () => {
    for (const [st, want] of [[503, 'failed'], [400, 'rejected'], [410, 'rejected']] as const) {
      const { q, pending } = setup(); const p = q.check('A1', false);
      pending[0].resolve({ status: st, json: { error: 'x' } });
      expect((await p).status).toBe(want);
    }
  });
  it('a new check clears the old result at once', async () => {
    const { q, pending } = setup();
    const p = q.check('GOOD', false); pending[0].resolve(ok); await p;
    q.check('OTHER', false);
    expect(q.view()).toMatchObject({ status: 'none', appliedCode: '', discountCents: 0, error: '', totalCents: 79500 });
  });
  it('apply/enter re-check unless pending or applied; blur/change do not re-check a checked code', () => {
    expect(landing).toMatch(/function apply\(ev\)/);
    expect(landing).toContain("ev.type === 'click'");
    expect(landing).toContain('v.status === \'applied\'');
  });
  it('quote fetch has an 8 second timeout that rejects', () => { expect(landing).toContain('8000'); expect(landing).toContain('Promise.race'); });
  it('submit ignores a stale ensure callback and a closed dialog', () => {
    expect(landing).toContain('var mine = cur');
    expect(landing).toContain('cur !== mine');
    expect(landing).toContain('!dlg.open');
  });
  it('not-charged line names no exact amount while the code is unresolved', () => {
    const on = paymentCopy(true), off = paymentCopy(false);
    expect(on.notChargedBodyUnknown).toBe('The next screen only saves your card and shows your total. If you\u2019re approved, which can be the same day, your card is charged that total.');
    expect(on.notChargedBodyUnknown).not.toMatch(/\$|\{total\}/);
    expect(off.notChargedBodyUnknown).toBe('');
    expect(landing).toContain('data-tpl-unknown');
    expect(landing).toMatch(/'failed'[^;]*refquote-failed|refquote-failed[^;]*'failed'/);
  });
  it('code input matches the dark fields, shows capitals, true minus sign', () => {
    expect(landing).toMatch(/\.coa-promo-row input[^}]*background:\s*var\(--ink-2\)/);
    expect(landing).toMatch(/\.coa-promo-row input[^}]*text-transform:\s*uppercase/);
    expect(landing).toMatch(/\.coa-promo-row input:focus-visible/);
    expect(landing).toContain("'\\u2212' + F(v.discountCents)");
  });
});

describe('copy', () => {
  const on = paymentCopy(true), off = paymentCopy(false);
  it('has the same keys in both branches', () => { expect(Object.keys(on).sort()).toEqual(Object.keys(off).sort()); });
  it('new strings are plain and name no code, physician or Genesis', () => {
    const all = [on.promoCodeLabel, on.promoApplyButton, on.promoApplied, on.promoCheckFailed, on.promoRefCheckFailed, on.notChargedBold, on.notChargedBody].join('\n');
    expect(on.notChargedBold).toBe('You won\u2019t be charged unless a physician approves your order.');
    expect(on.notChargedBody).toContain('{total}');
    expect(on.promoCodeLabel).toBe('Have a discount code?');
    expect(all).not.toMatch(/coming soon|FDA|Genesis|ELEN|NOEXCUSES|REVIEW200|YEAREND/i);
  });
  it('off branch is empty for the new keys', () => {
    for (const k of ['promoApplyButton', 'promoApplied', 'promoCheckFailed', 'promoRefCheckFailed', 'notChargedBold', 'notChargedBody', 'notChargedBodyUnknown'] as const) expect(off[k]).toBe('');
  });
});

describe('PushPatchLanding wiring', () => {
  const healthStart = landing.indexOf('id="pp-screen-health"');
  const health = landing.slice(healthStart, landing.indexOf('id="pp-screen-stop"'));
  it('has exactly one code box, before the first health question, with an Apply button', () => {
    expect(landing.match(/id="coa-promo"/g)!.length).toBe(1);
    expect(landing.match(/id="coa-promo-wrap"/g)!.length).toBe(1);
    expect(health.indexOf('id="coa-promo"')).toBeGreaterThan(-1);
    expect(health.indexOf('id="coa-promo"')).toBeLessThan(health.indexOf('<HealthForm'));
    expect(health.indexOf('id="coa-promo"')).toBeLessThan(health.indexOf('pp-health-intro'));
    expect(health).toMatch(/id="coa-promo-apply"[^>]*type="button"|type="button"[^>]*id="coa-promo-apply"/);
    expect(health).toContain('aria-live="polite"');
  });
  it('title comes before the summary', () => { expect(health.indexOf('pp-health-title')).toBeLessThan(health.indexOf('coa-summary')); });
  it('buy buttons carry price in cents and name', () => {
    expect(landing).toContain('data-price-cents');
    expect(landing).toContain('data-name');
  });
  it('posts the quote through the shared module with shared ref logic', () => {
    expect(landing).toContain('orderQuoteScript');
    expect(landing).toContain("'/api/push-patch-quote'".replace('-quote', '-intake'));
    expect(landing).toContain('storedRef()');
    expect(landing.match(/function storedRef/g)!.length).toBe(1);
    expect(landing).toMatch(/payload\.ref\s*=\s*storedRef\(\)/);
  });
  it('Enter in the box applies and does not submit; blur/change applies', () => {
    expect(landing).toContain("ev.key === 'Enter'");
    expect(landing).toMatch(/promo\.addEventListener\('keydown'/);
    expect(landing).toMatch(/promo\.addEventListener\('change'/);
    expect(landing).toMatch(/promo\.addEventListener\('blur'/);
  });
  it('submit applies an unapplied code first and focuses the box on rejection', () => {
    expect(landing).toContain('quote.ensure(');
    expect(landing).toMatch(/promo\.focus\(/);
  });
  it('shows text via textContent, never innerHTML, for the summary', () => {
    expect(landing).not.toMatch(/coa-sum[^\n]*innerHTML/);
    const script = landing.slice(landing.indexOf('PPQuote.create'));
    expect(script).not.toMatch(/innerHTML/);
  });
  it('has the not-charged box above the pay button with a live total', () => {
    const foot = health.slice(health.indexOf('pp-modal-foot'));
    expect(foot.indexOf('coa-notcharged')).toBeGreaterThan(-1);
    expect(foot.indexOf('coa-notcharged')).toBeLessThan(foot.indexOf('id="pp-health-go"'));
    expect(landing).toContain('PAY.notChargedBold');
    expect(landing).toContain('{total}');
  });
  it('new UI only renders when charge-on-approval is on', () => {
    expect(health).toMatch(/CHARGE_ON_APPROVAL && \(\s*<div class="coa-summary"/);
    expect(health).toMatch(/CHARGE_ON_APPROVAL && \(\s*<div class="coa-notcharged"/);
  });
  it('inputs are 16px+ and buttons 44px+', () => {
    expect(landing).toMatch(/\.coa-promo-row input[^}]*font-size:\s*1rem/);
    expect(landing).toMatch(/\.coa-apply[^}]*min-height:\s*44px/);
  });
  it('does not touch consent text or the pre-intake payload fields', () => {
    expect(landing).toContain('payload.screening = { version: C.version, answers: cur.answers }');
    expect(landing).not.toContain('payload.promoCode');
  });
});

describe('CoaOrderScript', () => {
  it('still adds promoCode to the pre-intake POST and exposes the walkthrough token', () => {
    expect(coa).toContain('b.promoCode = code');
    expect(coa).toContain('window.__coa');
  });
});

describe('/heritage', () => {
  it('shows no New Year $100 line and hides the code box for the partner', () => {
    expect(heritage).not.toMatch(/\$100 off/);
    expect(landing).toContain('const showAmbassadorLine = !partner');
    expect(coa).toContain("document.querySelector('.pp-partner')");
  });
});
