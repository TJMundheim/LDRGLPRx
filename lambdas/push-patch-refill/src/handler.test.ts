import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({ value: null as any, enc: undefined as any, rxMissing: [] as string[], promoRows: null as any, promoErr: false, coupon: { duration: 'forever', valid: true, amount_off: 5000 } as any, prices: {} as Record<string, any> }));
const sent = vi.hoisted(() => ({ create: vi.fn(), change: vi.fn(), setShip: vi.fn() }));
vi.mock('@my4mlife/push-patch-decision-core', () => ({
  getRefillAuth: async () => (auth.value ? { auth: auth.value, encounter: auth.enc ?? { shipTo: { name: 'Paul Secret', line1: '123 Hidden Rd', city: 'Austin', state: 'TX', postalCode: '78701' } } } : null),
  rxProduct: (id?: string) => (id === 'gut-brain-rx' ? { name: 'Gut-Brain Rx', intervalDays: 30, fulfillment: 'manual' }
    : id === 'glp1-reta' ? { name: 'GLP-3 · Reta', intervalDays: 28, fulfillment: 'manual' }
    : id === 'glp1-sema-tesa' ? { name: 'GLP-1 · Sema (semaglutide) + Tesamorelin', intervalDays: 28, fulfillment: 'manual' }
    : id === 'glp1-reta-super' ? { name: 'Super Stack with GLP-3 · Reta', intervalDays: 28, fulfillment: 'manual' } : undefined),
  setRefillShipTo: sent.setShip,
  sendRefillChangeReported: sent.change,
  blendFor: (s: string) => ({ name: s === 'push-patch-wolverine' ? 'Wolverine' : s, formula: '' }),
}));
// Real offers, skus and box rule; only the price ids are faked.
vi.mock('@my4mlife/push-patch-checkout', async (orig) => ({
  ...(await orig<typeof import('@my4mlife/push-patch-checkout')>()),
  refillPriceId: (sku: string) => `price_refill_${sku}`,
  pushPatchEntry: (sku: string) => ({ priceId: `price_one_${sku}` }),
  rxRefillPriceId: (p: string, k: string) => (auth.rxMissing.includes(k) ? undefined : `price_rx_${p}_${k}`),
}));
vi.mock('./contact', () => ({ loadContact: async () => ({ email: 'p@example.com', firstName: 'Paul' }) }));
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: async () => ({ promotionCodes: { list: async ({ code }: any) => { if (auth.promoErr) throw new Error('stripe down'); return { data: auth.promoRows ?? [{ code, active: true, metadata: { partner: 'true' } }] }; } }, coupons: { retrieve: async () => { if (auth.coupon === 'missing') throw new Error('No such coupon'); return auth.coupon; } }, prices: { retrieve: async (id: string) => { if (auth.prices[id] === 'missing') throw new Error('No such price'); return auth.prices[id] ?? { unit_amount: id.startsWith('price_rx_') ? 12500 : 65000 }; } }, checkout: { sessions: { create: sent.create } } }),
}));
vi.mock('./sig', async (orig) => ({ ...(await orig<typeof import('./sig')>()), hmacKey: async () => 'k' }));

import { handler } from './handler';
import { sign } from './sig';

const future = Math.floor(Date.now() / 1000) + 3600;
const link = (exp = future) => ({ c: 'c1', e: 'pp-1', exp: String(exp), sig: sign({ c: 'c1', e: 'pp-1', exp }, 'k') });
const get = (q: Record<string, string>) => handler({ queryStringParameters: q, requestContext: { http: { method: 'GET' } } });
const post = (f: Record<string, string>) => handler({ body: new URLSearchParams(f).toString(), requestContext: { http: { method: 'POST' } } });
const active = () => ({ status: 'active', sku: 'push-patch-wolverine', refillsAuthorized: 8, refillsUsed: 0, expiresAt: '2999-01-01T00:00:00Z', mode: 'on-demand', partnerRef: 'GLOW' });

beforeEach(() => { auth.value = active(); sent.create.mockReset(); sent.change.mockReset(); sent.setShip.mockReset(); auth.enc = undefined; auth.rxMissing = []; auth.promoRows = null; auth.promoErr = false; auth.coupon = { duration: 'forever', valid: true, amount_off: 5000 }; auth.prices = {}; process.env.STRIPE_MODE = 'test'; });

describe('GET', () => {
  it('403 friendly page for a bad signature', async () => {
    const r = await get({ ...link(), sig: 'ab'.repeat(32) });
    expect(r.statusCode).toBe(403);
    expect(r.body).toContain('This link has expired');
  });
  it('403 when expired', async () => {
    expect((await get(link(10))).statusCode).toBe(403);
  });
  it('friendly page when no auth / exhausted', async () => {
    auth.value = null;
    expect((await get(link())).body).toContain('not available');
    auth.value = { ...active(), refillsUsed: 8 };
    expect((await get(link())).body).toContain('not available');
  });
  it('renders the choice page and takes no action', async () => {
    const r = await get(link());
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain('Wolverine');
    expect(r.body).toContain('$650 per box');
    expect(r.body).toContain('Auto-ship every 6 weeks (recommended)');
    expect(r.body).not.toContain('p@example.com');
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('asks the shipping-address question; shows city/state only, never street/zip/name', async () => {
    const b = (await get(link())).body;
    expect(b).toContain('Has your shipping address changed since your last order?');
    expect(b).toContain('the address on your last order in Austin, TX');
    for (const s of ['123 Hidden Rd', '78701', 'Paul Secret']) expect(b).not.toContain(s);
    for (const n of ['a_name', 'a_line1', 'a_line2', 'a_city', 'a_state', 'a_zip']) expect(b).toContain(`name="${n}"`);
    expect(b).toContain('Apt/suite (optional)');
    expect(b).toContain('Only fill this in if your address changed');
    expect(b).toContain('name="change"');
  });
  it('done pages need no signature', async () => {
    expect((await get({ done: '1' })).body).toContain('Thank you');
  });
});

const ADDR = { addr: 'yes', a_name: 'Paul M', a_line1: '9 New St', a_line2: '', a_city: 'Dallas', a_state: 'TX', a_zip: '75001' };
describe('POST address', () => {
  beforeEach(() => sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/z' }));
  it('valid new address is persisted before the checkout is created', async () => {
    const order: string[] = [];
    sent.setShip.mockImplementation(async () => { order.push('set'); });
    sent.create.mockImplementation(async () => { order.push('create'); return { url: 'https://checkout.stripe.com/z' }; });
    const r = await post({ ...link(), mode: 'one', change: 'no', ...ADDR, a_zip: '75001-1234' });
    expect(r.statusCode).toBe(303);
    expect(order).toEqual(['set', 'create']);
    expect(sent.setShip).toHaveBeenCalledWith('c1', 'pp-1', { name: 'Paul M', line1: '9 New St', line2: '', city: 'Dallas', state: 'TX', postalCode: '75001-1234' });
  });
  it('invalid address re-renders 400, keeps answers, no checkout, no write', async () => {
    for (const bad of [{ a_zip: '7500' }, { a_state: 'ZZ' }, { a_line1: '  ' }, { a_city: '' }, { a_name: 'x'.repeat(101) }]) {
      const r = await post({ ...link(), mode: 'one', change: 'no', ...ADDR, ...bad });
      expect(r.statusCode).toBe(400);
      expect(r.body).toContain('Please check your shipping address');
      expect(r.body).toContain('name="a_line1"');
      if (!('a_city' in bad)) expect(r.body).toContain('value="Dallas"'); // answers kept
    }
    expect(sent.create).not.toHaveBeenCalled();
    expect(sent.setShip).not.toHaveBeenCalled();
  });
  it('missing address answer re-renders 400', async () => {
    const r = await post({ ...link(), mode: 'one', change: 'no' });
    expect(r.statusCode).toBe(400);
    expect(r.body).toContain('Please tell us whether your shipping address has changed');
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('addr=no writes nothing', async () => {
    await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
    expect(sent.setShip).not.toHaveBeenCalled();
    expect(sent.create).toHaveBeenCalled();
  });
  it('health change=yes ignores the address entirely', async () => {
    await post({ ...link(), mode: 'one', change: 'yes', ...ADDR });
    expect(sent.change).toHaveBeenCalled();
    expect(sent.setShip).not.toHaveBeenCalled();
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('logs carry no address text', async () => {
    const spy = vi.spyOn(console, 'log'); const err = vi.spyOn(console, 'error');
    await post({ ...link(), mode: 'one', change: 'no', ...ADDR });
    await post({ ...link(), mode: 'one', change: 'no', ...ADDR, a_zip: 'bad' });
    expect(JSON.stringify([...spy.mock.calls, ...err.mock.calls])).not.toMatch(/New St|75001|Dallas|Paul M/);
  });
});

describe('POST', () => {
  it('rejects a bad signature', async () => {
    expect((await post({ ...link(), sig: '00', mode: 'auto', change: 'no', addr: 'no' })).statusCode).toBe(403);
  });
  it('change=yes emails TJ and creates no checkout', async () => {
    const r = await post({ ...link(), mode: 'auto', change: 'yes' });
    expect(sent.change).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'pp-1' });
    expect(sent.create).not.toHaveBeenCalled();
    expect(r.body).toContain('care coordinator will reach out');
  });
  it('auto + no creates a subscription checkout and 303s', async () => {
    sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/x' });
    const l = link();
    const r = await post({ ...l, mode: 'auto', change: 'no', addr: 'no' });
    expect(r.statusCode).toBe(303);
    expect(r.headers.location).toBe('https://checkout.stripe.com/x');
    const [params, opts] = sent.create.mock.calls[0];
    expect(params.mode).toBe('subscription');
    expect(params.customer_email).toBe('p@example.com');
    expect(params.subscription_data.metadata).toEqual(params.metadata);
    expect(params.metadata).toMatchObject({ kind: 'push-patch-refill', contactId: 'c1', encounterId: 'pp-1', skuIds: 'push-patch-wolverine', partnerRef: 'GLOW', changeAnswer: 'no', mode: 'auto' });
    expect(params.shipping_address_collection).toBeUndefined();
    expect(opts.idempotencyKey).toContain('pp-1');
  });
  it('one + no creates a payment checkout with a customer and receipt email', async () => {
    sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/y' });
    await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
    const [params] = sent.create.mock.calls[0];
    expect(params.mode).toBe('payment');
    expect(params.customer_creation).toBe('always');
    expect(params.payment_intent_data.receipt_email).toBe('p@example.com');
    expect(params.metadata.mode).toBe('one');
  });
  it('rejects missing answers', async () => {
    expect((await post({ ...link(), mode: 'auto' })).statusCode).toBe(400);
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('already auto-shipping: auto choice refused', async () => {
    auth.value = { ...active(), mode: 'auto', subscriptionId: 'sub_1' };
    expect((await post({ ...link(), mode: 'auto', change: 'no', addr: 'no' })).statusCode).toBe(400);
  });
});


describe('manual Rx product (Gut-Brain Rx)', () => {
  const rx = (o: any = {}) => ({ status: 'active', sku: 'gut-brain-rx', product: 'gut-brain-rx', fulfillment: 'manual', intervalDays: 30, refillsAuthorized: 2, refillsUsed: 0, expiresAt: '2999-01-01T00:00:00Z', mode: 'on-demand', ...o });
  const NOSHIP = { lane: 'leaky-gut', state: 'fulfilled' };
  beforeEach(() => { auth.value = rx(); sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/rx' }); });

  it('page shows product name, $125 and 30-day copy; nothing Push Patch', async () => {
    const b = (await get(link())).body;
    expect(b).toContain('Gut-Brain Rx');
    expect(b).toContain('$125 every 30 days');
    expect(b).toContain('Auto-ship every 30 days (recommended)');
    expect(b).toContain('Just one fill');
    expect(b).not.toMatch(/Push Patch|6 weeks|six-patch|one box|next box/i);
    expect(b).toContain('Has your shipping address changed'); // parent has a shipTo
    expect(b).not.toMatch(/bpc|glutamine|aloe/i);
  });
  it('no shipTo anywhere: address is required, no "same address" choice, asks where to ship', async () => {
    auth.enc = NOSHIP;
    const b = (await get(link())).body;
    expect(b).toContain('Where should we ship it?');
    expect(b).not.toContain('name="addr"');
    expect(b).not.toMatch(/same address|Has your shipping address changed/);
    for (const n of ['a_name', 'a_line1', 'a_city', 'a_state', 'a_zip']) expect(b).toContain(`name="${n}"`);
    expect(b).not.toContain('Only fill this in if your address changed');
  });
  it('refillAuth.shipTo present (parent has none): normal address question', async () => {
    auth.enc = NOSHIP; auth.value = rx({ shipTo: { name: 'B S', line1: '1 A', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' } });
    expect((await get(link())).body).toContain('Has your shipping address changed');
  });
  it('POST without shipTo and without an address: 400, no checkout', async () => {
    auth.enc = NOSHIP;
    const r = await post({ ...link(), mode: 'one', change: 'no' });
    expect(r.statusCode).toBe(400);
    expect(r.body).toContain('Please check your shipping address');
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('POST without shipTo and a valid address: saves it, then creates the checkout', async () => {
    auth.enc = NOSHIP;
    const r = await post({ ...link(), mode: 'one', change: 'no', a_name: 'Bryan S', a_line1: '1 A St', a_line2: '', a_city: 'Austin', a_state: 'TX', a_zip: '78701' });
    expect(r.statusCode).toBe(303);
    expect(sent.setShip).toHaveBeenCalledWith('c1', 'pp-1', { name: 'Bryan S', line1: '1 A St', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' });
  });
  it('auto checkout uses the recurring rx price; metadata keeps the refill kind plus fulfillment + product', async () => {
    await post({ ...link(), mode: 'auto', change: 'no', addr: 'no' });
    const [params] = sent.create.mock.calls[0];
    expect(params.mode).toBe('subscription');
    expect(params.line_items).toEqual([{ price: 'price_rx_gut-brain-rx_recurring', quantity: 1 }]);
    expect(params.metadata).toMatchObject({ kind: 'push-patch-refill', fulfillment: 'manual', product: 'gut-brain-rx', skuIds: 'gut-brain-rx', mode: 'auto' });
    expect(params.subscription_data.metadata).toEqual(params.metadata);
  });
  it('one-fill checkout uses the once rx price', async () => {
    await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
    const [params] = sent.create.mock.calls[0];
    expect(params.mode).toBe('payment');
    expect(params.line_items[0].price).toBe('price_rx_gut-brain-rx_once');
  });
  it('unknown product on a manual auth: not available, no checkout', async () => {
    auth.value = rx({ product: 'nope' });
    expect((await get(link())).body).toContain('not available');
    expect((await post({ ...link(), mode: 'one', change: 'no', addr: 'no' })).body).toContain('not available');
    expect(sent.create).not.toHaveBeenCalled();
  });
  it('Push Patch checkout metadata has no fulfillment/product keys', async () => {
    auth.value = active();
    await post({ ...link(), mode: 'auto', change: 'no', addr: 'no' });
    const c = sent.create.mock.calls[0][0];
    expect('fulfillment' in c.metadata).toBe(false); expect('product' in c.metadata).toBe(false);
    expect(c.success_url).toMatch(/\?done=1$/);
  });
  it('rx checkout success page says "preparing", not "box ships"', async () => {
    await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
    expect(sent.create.mock.calls[0][0].success_url).toMatch(/\?done=1&rx=1$/);
    const b = (await get({ done: '1', rx: '1' })).body;
    expect(b).toContain('preparing your refill');
    expect(b).not.toMatch(/box ships/);
    expect((await get({ done: '1' })).body).toContain('We will email you when your box ships.');
  });
  for (const missing of [['once', 'recurring'], ['recurring'], ['once']]) {
    it(`rx price ids missing (${missing.join('+')}, e.g. live catalog empty): friendly 200 page on GET and POST, no checkout`, async () => {
      auth.rxMissing = missing;
      const g = await get(link());
      expect(g.statusCode).toBe(200); expect(g.body).toContain('not available');
      const r = await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
      expect(r.statusCode).toBe(200); expect(r.body).toContain('not available');
      expect(sent.create).not.toHaveBeenCalled(); expect(sent.setShip).not.toHaveBeenCalled();
    });
  }
  it('rx on auto-ship already (no auto option): only the once price is needed', async () => {
    auth.value = rx({ mode: 'auto', subscriptionId: 'sub_1' }); auth.rxMissing = ['recurring'];
    const r = await post({ ...link(), mode: 'one', change: 'no', addr: 'no' });
    expect(r.statusCode).toBe(303);
  });
});

describe('GLP on demand: ambassador ref and special price', () => {
  const SP = { amountCents: 30000, onceId: 'price_sp_once', recurringId: 'price_sp_rec' };
  const glp = (o: any = {}) => ({ status: 'active', sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, refillsAuthorized: 8, refillsUsed: 0, expiresAt: '2999-01-01T00:00:00Z', mode: 'on-demand', partnerRef: 'AMB1', ...o });
  const good = () => ({
    price_sp_once: { active: true, currency: 'usd', unit_amount: 30000, recurring: null, metadata: { product: 'glp1-reta' } },
    price_sp_rec: { active: true, currency: 'usd', unit_amount: 30000, recurring: { interval: 'day', interval_count: 28 }, metadata: { product: 'glp1-reta' } },
  }) as Record<string, any>;
  const answers = { change: 'no', addr: 'no' };
  beforeEach(() => { auth.value = glp({ specialPrice: SP }); auth.prices = { ...good(), 'price_rx_glp1-reta_once': { unit_amount: 39500 }, 'price_rx_glp1-reta_recurring': { unit_amount: 39500 } }; sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/g' }); });

  it('both choices send the ref that order-handler credits (one box, and auto-ship on the subscription)', async () => {
    const expected = { kind: 'push-patch-refill', contactId: 'c1', encounterId: 'pp-1', skuIds: 'glp1-reta', partnerRef: 'AMB1', changeAnswer: 'no', fulfillment: 'manual', product: 'glp1-reta' };
    for (const mode of ['one', 'auto']) await post({ ...link(), mode, ...answers });
    const [one, auto] = sent.create.mock.calls.map((c) => c[0]);
    expect(one.metadata).toEqual({ ...expected, mode: 'one' });
    expect(auto.subscription_data.metadata).toEqual({ ...expected, mode: 'auto' });
  });
  it('special price: the page shows $300 and both checkouts charge the matching $300 prices', async () => {
    const b = (await get(link())).body;
    expect(b).toContain('$300 every 28 days'); expect(b).not.toContain('$395');
    await post({ ...link(), mode: 'one', ...answers }); await post({ ...link(), mode: 'auto', ...answers });
    expect(sent.create.mock.calls.map((c) => [c[0].mode, c[0].line_items])).toEqual([['payment', [{ price: 'price_sp_once', quantity: 1 }]], ['subscription', [{ price: 'price_sp_rec', quantity: 1 }]]]);
    expect(sent.create.mock.calls[0][1].idempotencyKey).toContain('price_sp_once'); // an earlier click at list price cannot collide
  });
  it('no special price: list price and list ids; the partner ref is part of the idempotency key', async () => {
    auth.value = glp();
    expect((await get(link())).body).toContain('$345 every 28 days'); // list minus the shared $50
    await post({ ...link(), mode: 'one', ...answers });
    expect(sent.create.mock.calls[0][0].line_items[0].price).toBe('price_rx_glp1-reta_once');
    expect(sent.create.mock.calls[0][1].idempotencyKey).toBe(`refill-pp-1-${future}-one-AMB1`);
    auth.value = glp({ partnerRef: undefined }); // credit-refills ran between two clicks: the params differ, so the key must too
    await post({ ...link(), mode: 'one', ...answers });
    expect(sent.create.mock.calls[1][1].idempotencyKey).toBe(`refill-pp-1-${future}-one`);
  });
  it.each([
    ['null', null, {}], ['not an object', 300, {}], ['no amount', { ...SP, amountCents: undefined }, {}], ['dollars typed as text', { ...SP, amountCents: '30000' }, {}], ['zero', { ...SP, amountCents: 0 }, {}],
    ['missing recurring id', { ...SP, recurringId: undefined }, {}], ['bad id', { ...SP, onceId: 'prod_1' }, {}],
    ['Stripe amount differs', SP, { price_sp_once: { unit_amount: 39500 } }], ['renewal amount differs', SP, { price_sp_rec: { unit_amount: 39500 } }],
    ['price switched off', SP, { price_sp_once: { active: false } }], ['wrong renewal interval', SP, { price_sp_rec: { recurring: { interval: 'month', interval_count: 1 } } }],
    ['one-time id is a subscription price', SP, { price_sp_once: { recurring: { interval: 'day', interval_count: 28 } } }], ['another product', SP, { price_sp_once: { metadata: { product: 'glp1-sema' } } }],
    ['price not in Stripe', SP, { price_sp_rec: 'missing' }],
  ])('bad special price (%s): clear message on GET and POST, nothing charged, never list price', async (_n, specialPrice, patch) => {
    auth.value = glp({ specialPrice });
    for (const [id, v] of Object.entries(patch as Record<string, any>)) auth.prices[id] = v === 'missing' ? v : { ...auth.prices[id], ...v };
    for (const r of [await get(link()), await post({ ...link(), mode: 'one', ...answers }), await post({ ...link(), mode: 'auto', ...answers })]) {
      expect(r.body).toContain('We need to check your refill price'); expect(r.body).toContain('Nothing was charged'); expect(r.body).not.toContain('$395');
    }
    expect(sent.create).not.toHaveBeenCalled(); expect(sent.setShip).not.toHaveBeenCalled();
  });
});

describe('GLP auto-ship reorder: $50 off every order', () => {
  const glp = (o: any = {}) => ({ status: 'active', sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, refillsAuthorized: 8, refillsUsed: 0, expiresAt: '2999-01-01T00:00:00Z', mode: 'on-demand', ...o });
  const answers = { change: 'no', addr: 'no' };
  beforeEach(() => { auth.value = glp(); auth.prices = { 'price_rx_glp1-reta_once': { unit_amount: 39500 }, 'price_rx_glp1-reta_recurring': { unit_amount: 39500 } }; sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/g' }); });

  it('page shows both prices, nothing pre-selected', async () => {
    const b = (await get(link())).body;
    expect(b).toContain('Auto-ship: $345 every 28 days ($50 off every order)');
    expect(b).toContain('Just one fill: $395');
    expect(b).not.toMatch(/<input type="radio"[^>]* checked/);
  });
  it('auto-ship puts the forever coupon on the subscription; the key changes with it', async () => {
    const r = await post({ ...link(), mode: 'auto', ...answers });
    expect(r.statusCode).toBe(303);
    const [p, o] = sent.create.mock.calls[0];
    expect(p.mode).toBe('subscription'); expect(p.discounts).toEqual([{ coupon: 'glp-autoship-50' }]);
    expect(p.line_items[0].price).toBe('price_rx_glp1-reta_recurring');
    expect(o.idempotencyKey).toContain('glp-autoship-50');
  });
  it('one fill has no coupon', async () => {
    await post({ ...link(), mode: 'one', ...answers });
    expect(sent.create.mock.calls[0][0].discounts).toBeUndefined();
    expect(sent.create.mock.calls[0][1].idempotencyKey).not.toContain('glp-autoship');
  });
  it.each([['missing', 'missing'], ['not forever', { duration: 'once', valid: true, amount_off: 5000 }], ['wrong amount', { duration: 'forever', valid: true, amount_off: 2000 }], ['invalid', { duration: 'forever', valid: false, amount_off: 5000 }]])('coupon %s: no checkout, no address write, friendly page', async (_n, c) => {
    auth.coupon = c;
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await post({ ...link(), mode: 'auto', change: 'no', ...ADDR });
    expect(r.body).toContain('We need to check your refill price'); expect(r.body).toContain('Nothing was charged');
    expect(sent.create).not.toHaveBeenCalled(); expect(sent.setShip).not.toHaveBeenCalled();
    expect(spy.mock.calls.flat().join()).toContain('autoship-coupon-bad');
    spy.mockRestore();
  });
  it('coupon problem does not block a one-time fill', async () => {
    auth.coupon = 'missing';
    expect((await post({ ...link(), mode: 'one', ...answers })).statusCode).toBe(303);
  });
  it('special price: that price on both choices, never the coupon', async () => {
    const SP = { amountCents: 30000, onceId: 'price_sp_once', recurringId: 'price_sp_rec' };
    auth.value = glp({ specialPrice: SP });
    auth.prices.price_sp_once = { active: true, currency: 'usd', unit_amount: 30000, recurring: null, metadata: { product: 'glp1-reta' } };
    auth.prices.price_sp_rec = { active: true, currency: 'usd', unit_amount: 30000, recurring: { interval: 'day', interval_count: 28 }, metadata: { product: 'glp1-reta' } };
    const b = (await get(link())).body;
    expect(b).toContain('$300 every 28 days'); expect(b).toContain('Just one fill: $300'); expect(b).not.toContain('off every order'); expect(b).not.toMatch(/<input type="radio"[^>]* checked/);
    auth.coupon = 'missing';
    await post({ ...link(), mode: 'auto', ...answers });
    expect(sent.create.mock.calls[0][0].discounts).toBeUndefined();
    expect(sent.create.mock.calls[0][0].line_items[0].price).toBe('price_sp_rec');
  });
  it('already on auto-ship: only one fill offered, pre-selected', async () => {
    auth.value = glp({ mode: 'auto', subscriptionId: 'sub_1' });
    const b = (await get(link())).body;
    expect(b).not.toContain('Auto-ship every'); expect(b).toMatch(/<input type="radio"[^>]* checked/);
  });
  it('Gut-Brain Rx and Push Patch never get a coupon and keep auto-ship pre-selected', async () => {
    auth.value = { ...glp(), sku: 'gut-brain-rx', product: 'gut-brain-rx' };
    expect((await get(link())).body).toContain('Auto-ship every 30 days (recommended)');
    await post({ ...link(), mode: 'auto', ...answers });
    auth.value = { ...glp(), sku: 'push-patch-wolverine', product: undefined, fulfillment: undefined, intervalDays: undefined };
    await post({ ...link(), mode: 'auto', ...answers });
    for (const c of sent.create.mock.calls) expect(c[0].discounts).toBeUndefined();
  });
});

describe('Push Patch reorder auto-ship: $100 off every order', () => {
  const pp = (o: any = {}) => ({ ...active(), partnerRef: undefined, ...o });
  const answers = { change: 'no', addr: 'no' };
  const CHECKED = /<input type="radio"[^>]* checked/;
  beforeEach(() => { auth.coupon = { duration: 'forever', valid: true, amount_off: 10000 }; sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/p' }); });

  it('no partner: both prices shown, nothing pre-selected', async () => {
    auth.value = pp();
    const b = (await get(link())).body;
    expect(b).toContain('Auto-ship every 6 weeks: $550 every 6 weeks, $100 off every order');
    expect(b).toContain('Just one box: $650');
    expect(b).not.toMatch(CHECKED);
  });
  it('auto-ship carries the $100 forever coupon on the subscription; key changes with it; one box has none', async () => {
    auth.value = pp();
    await post({ ...link(), mode: 'auto', ...answers }); await post({ ...link(), mode: 'one', ...answers });
    const [auto, one] = sent.create.mock.calls;
    expect(auto[0].discounts).toEqual([{ coupon: 'patch-autoship-100' }]);
    expect(auto[0].line_items[0].price).toBe('price_refill_push-patch-wolverine');
    expect(auto[1].idempotencyKey).toContain('patch-autoship-100');
    expect(one[0].discounts).toBeUndefined();
  });
  it.each([['missing', 'missing'], ['not forever', { duration: 'once', valid: true, amount_off: 10000 }], ['a $50 coupon', { duration: 'forever', valid: true, amount_off: 5000 }]])('coupon %s: no checkout, friendly page', async (_n, c) => {
    auth.value = pp(); auth.coupon = c;
    const r = await post({ ...link(), mode: 'auto', ...answers });
    expect(r.body).toContain('We need to check your refill price'); expect(sent.create).not.toHaveBeenCalled();
  });
  it('ambassador: same as no partner', async () => {
    auth.value = pp({ partnerRef: 'ANN' }); auth.promoRows = [{ code: 'ANN', active: true, metadata: { partner: 'true', type: 'ambassador' } }];
    expect((await get(link())).body).toContain('$100 off every order');
    await post({ ...link(), mode: 'auto', ...answers });
    expect(sent.create.mock.calls[0][0].discounts).toEqual([{ coupon: 'patch-autoship-100' }]);
  });
  it('non-ambassador partner (Heritage) or an unknown code: exactly as today (pre-selected, list auto price, no coupon)', async () => {
    for (const rows of [[{ code: 'HERITAGE', active: true, metadata: { partner: 'true' } }], []]) {
      auth.value = pp({ partnerRef: 'HERITAGE' }); auth.promoRows = rows; sent.create.mockClear();
      const b = (await get(link())).body;
      expect(b).toContain('$650 per box'); expect(b).toContain('Auto-ship every 6 weeks (recommended)'); expect(b).toMatch(CHECKED);
      await post({ ...link(), mode: 'auto', ...answers });
      expect(sent.create.mock.calls[0][0].discounts).toBeUndefined();
    }
  });
  it('special price: exactly as today, never the coupon', async () => {
    const SP = { amountCents: 50000, onceId: 'price_sp_once', recurringId: 'price_sp_rec' };
    auth.value = pp({ specialPrice: SP });
    auth.prices.price_sp_once = { active: true, currency: 'usd', unit_amount: 50000, recurring: null, metadata: { product: 'push-patch-wolverine' } };
    auth.prices.price_sp_rec = { active: true, currency: 'usd', unit_amount: 50000, recurring: { interval: 'day', interval_count: 42 }, metadata: { product: 'push-patch-wolverine' } };
    const b = (await get(link())).body;
    expect(b).toContain('$500 per box'); expect(b).toMatch(CHECKED); expect(b).not.toContain('off every order');
    await post({ ...link(), mode: 'auto', ...answers });
    expect(sent.create.mock.calls[0][0].discounts).toBeUndefined();
  });
  it('a Stripe error on the partner lookup: nothing charged, friendly page', async () => {
    auth.value = pp({ partnerRef: 'ANN' }); auth.promoErr = true;
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await post({ ...link(), mode: 'auto', ...answers });
    expect(r.body).toContain('Nothing was charged'); expect(sent.create).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('already on auto-ship: only one box, no discount text', async () => {
    auth.value = pp({ mode: 'auto', subscriptionId: 'sub_1' });
    const b = (await get(link())).body;
    expect(b).not.toContain('Auto-ship every'); expect(b).toContain('$650 per box');
  });
});

describe('GLP stack reorder', () => {
  const stack = (product: string, o: any = {}) => ({ status: 'active', sku: product, product, fulfillment: 'manual', intervalDays: 28, refillsAuthorized: 8, refillsUsed: 0, expiresAt: '2999-01-01T00:00:00Z', mode: 'on-demand', ...o });
  const TESA = 'glp1-sema-tesa', SUPER = 'glp1-reta-super';
  const answers = { change: 'no', addr: 'no' };
  const coupon = (amount_off: number) => ({ duration: 'forever', valid: true, amount_off });
  beforeEach(() => {
    auth.prices = { [`price_rx_${TESA}_once`]: { unit_amount: 59900 }, [`price_rx_${SUPER}_once`]: { unit_amount: 114900 } };
    sent.create.mockResolvedValue({ url: 'https://checkout.stripe.com/s' });
  });
  it.each([[TESA, '$524', '$75', '$599'], [SUPER, '$1,049', '$100', '$1,149']])('%s: both prices with its own discount, nothing pre-selected', async (product, auto, off, one) => {
    auth.value = stack(product);
    const b = (await get(link())).body;
    expect(b).toContain(`Auto-ship: ${auto} every 28 days (${off} off every order)`);
    expect(b).toContain(`Just one fill: ${one}`);
    expect(b).not.toMatch(/<input type="radio"[^>]* checked/);
    expect(b).toContain('compounded, not FDA-approved');
    expect(b).not.toMatch(/retatrutide|genesis/i);
  });
  it.each([[TESA, 7500, 'glp-tesa-autoship-75'], [SUPER, 10000, 'glp-super-autoship-100']])('%s auto-ship: its own forever coupon; one fill has none', async (product, off, id) => {
    auth.value = stack(product, { partnerRef: 'ANN' }); auth.coupon = coupon(off);
    await post({ ...link(), mode: 'auto', ...answers }); await post({ ...link(), mode: 'one', ...answers });
    const [auto, one] = sent.create.mock.calls;
    expect(auto[0].discounts).toEqual([{ coupon: id }]);
    expect(auto[0].line_items[0].price).toBe(`price_rx_${product}_recurring`);
    expect(auto[0].subscription_data.metadata).toMatchObject({ product, skuIds: product, partnerRef: 'ANN' });
    expect(auto[1].idempotencyKey).toContain(id);
    expect(one[0].discounts).toBeUndefined();
  });
  it('the plain GLP $50 coupon amount is not good enough for a stack: nothing charged', async () => {
    auth.value = stack(TESA); auth.coupon = coupon(5000);
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect((await post({ ...link(), mode: 'auto', ...answers })).body).toContain('We need to check your refill price');
    expect(sent.create).not.toHaveBeenCalled(); spy.mockRestore();
  });
  // Box 1 was the first order, so the next box is refillsUsed + 2. Patch sets go in boxes 1, 2, 4, 5, 7, 8...
  it.each([[0, true], [1, false], [2, true], [3, true], [4, false]])('super, %i refills used: patch set in the next box = %s', async (refillsUsed, has) => {
    auth.value = stack(SUPER, { refillsUsed });
    const b = (await get(link())).body;
    expect(b.includes('Your next box: GLP-3 · Reta, tesamorelin and a Metabolic Push Patch set.')).toBe(has);
    expect(b.includes('Your next box: GLP-3 · Reta and tesamorelin. No patch set in this box: two sets cover 12 weeks.')).toBe(!has);
  });
  it('refills granted again: the box count goes on from the earlier ones', async () => {
    for (const [refillsUsed, has] of [[0, false], [1, true]] as const) { // base 1: boxes 1 and 2 went out, next is 3, then 4
      auth.value = stack(SUPER, { boxBase: 1, refillsUsed });
      expect((await get(link())).body.includes('No patch set in this box')).toBe(!has);
    }
  });
  it('no next-box or compounded line on a tesa stack box list, a plain GLP or Gut-Brain Rx', async () => {
    auth.value = stack(TESA);
    expect((await get(link())).body).not.toContain('Your next box:');
    for (const p of ['glp1-reta', 'gut-brain-rx']) { auth.value = stack(p); expect((await get(link())).body).not.toMatch(/Your next box:|compounded/); }
  });
});
