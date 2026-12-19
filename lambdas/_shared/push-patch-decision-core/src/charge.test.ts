import { describe, it, expect, beforeEach, vi } from 'vitest';

const getStripeClient = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: (...a: any[]) => getStripeClient(...a) }));

const alertTj = vi.fn();
vi.mock('./emails', () => ({ alertTj: (...a: any[]) => alertTj(...a) }));

import { chargeApprovedOrder, findExistingCharge } from './charge';

const ccf = () => Object.assign(new Error('cond'), { name: 'ConditionalCheckFailedException' });
const stripeErr = (code: string, type = 'StripeCardError', message = 'nope') => Object.assign(new Error(message), { type, code });

const ppQuote = { lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'test', priceId: 'price_pp', listCents: 70000, amountCents: 45000, autoShip: false, promotionCodeId: 'promo_1', promoCode: 'X' };
const glQuote = { lane: 'glp1', skuId: 'sema', mode: 'test', priceId: 'price_gl', listCents: 37500, amountCents: 37500, autoShip: true, intervalDays: 28 };
const enc = (o: any = {}) => ({ contactId: 'c1', sk: 'encounter#e1', paymentFlow: 'charge-on-approval', chargeStatus: 'awaiting-approval', stripeMode: 'test', stripeCustomerId: 'cus_1', paymentMethodId: 'pm_1', quote: ppQuote, ...o });

let ddb: { send: any }; let stripe: any; let item: any; let updates: any[]; let claimFails: boolean;
const now = () => new Date('2026-12-03T12:00:00Z');
const run = (extra: any = {}) => chargeApprovedOrder({ contactId: 'c1', encounterId: 'e1', deps: { stripe, ddb, now, ...extra } });
const upd = (frag: string) => updates.find((u) => u.UpdateExpression.includes(frag));
const claim = () => updates.find((u) => u.ConditionExpression?.includes('chargeStatus'));

beforeEach(() => {
  getStripeClient.mockReset(); alertTj.mockReset(); alertTj.mockResolvedValue(undefined); item = enc(); updates = []; claimFails = false;
  ddb = { send: vi.fn(async (c: any) => {
    const n = c.constructor.name;
    if (n === 'GetCommand') return { Item: item };
    if (n === 'UpdateCommand') {
      updates.push(c.input);
      if (c.input.ConditionExpression?.includes('chargeStatus')) {
        if (claimFails) throw ccf();
        return { Attributes: { chargeAttempt: (item.chargeAttempt ?? 0) + 1 } };
      }
      return {};
    }
    throw new Error('unexpected ' + n);
  }) };
  stripe = {
    invoices: {
      create: vi.fn(async () => ({ id: 'in_1' })),
      finalizeInvoice: vi.fn(async () => ({ id: 'in_1', total: 45000, status: 'open' })),
      pay: vi.fn(async () => ({ id: 'in_1', status: 'paid', amount_paid: 45000 })),
      voidInvoice: vi.fn(async () => ({})),
      retrieve: vi.fn(async () => ({ id: 'in_old', status: 'open', total: 45000 })),
      list: vi.fn(async () => ({ data: [] })),
      createPreview: vi.fn(async () => ({ total: 37500 })),
    },
    coupons: { retrieve: vi.fn(async () => ({ id: 'glp-autoship-50', duration: 'forever', valid: true, amount_off: 5000 })) },
    invoiceItems: { create: vi.fn(async () => ({ id: 'ii_1' })) },
    subscriptions: { list: vi.fn(async () => ({ data: [] })), create: vi.fn(async () => ({ id: 'sub_1', status: 'active', latest_invoice: { id: 'in_s', amount_paid: 37500 } })) },
  };
});

describe('chargeApprovedOrder', () => {
  it('throws when not charge-on-approval', async () => {
    item = enc({ paymentFlow: undefined });
    await expect(run()).rejects.toThrow();
  });

  it('returns already when the claim condition fails', async () => {
    claimFails = true; item = enc({ chargeStatus: 'paid' });
    expect(await run()).toEqual({ kind: 'already', chargeStatus: 'paid' });
    expect(stripe.invoices.create).not.toHaveBeenCalled();
  });

  it('claims awaiting-approval|failed -> charging and bumps attempt', async () => {
    await run();
    const c = claim();
    expect(c.ConditionExpression).toMatch(/IN/);
    expect(Object.values(c.ExpressionAttributeValues)).toEqual(expect.arrayContaining(['awaiting-approval', 'failed', 'charging']));
    expect(c.UpdateExpression).toMatch(/chargeAttempt/);
  });

  it('uses the encounter stripeMode for the client', async () => {
    item = enc({ stripeMode: 'live' }); getStripeClient.mockResolvedValue(stripe);
    await chargeApprovedOrder({ contactId: 'c1', encounterId: 'e1', deps: { ddb, now } });
    expect(getStripeClient).toHaveBeenCalledWith({ modeOverride: 'live' });
  });

  it('one-time with promo: invoice, item, finalize, pay, record', async () => {
    const r = await run();
    expect(r).toEqual({ kind: 'paid', amountCents: 45000, invoiceId: 'in_1' });
    const ic = stripe.invoices.create.mock.calls[0];
    expect(ic[0]).toMatchObject({ customer: 'cus_1', collection_method: 'charge_automatically', auto_advance: false, discounts: [{ promotion_code: 'promo_1' }],
      metadata: { kind: 'approval-charge', contactId: 'c1', encounterId: 'e1', skuIds: 'push-patch-nad-ghk' } });
    expect(ic[1]).toEqual({ idempotencyKey: 'approval:e1:1:invoice' });
    const ii = stripe.invoiceItems.create.mock.calls[0];
    expect(ii[0]).toMatchObject({ customer: 'cus_1', price: 'price_pp', invoice: 'in_1' });
    expect(ii[1]).toEqual({ idempotencyKey: 'approval:e1:1:item' });
    expect(stripe.invoices.pay).toHaveBeenCalledWith('in_1', { payment_method: 'pm_1', off_session: true }, { idempotencyKey: 'approval:e1:1:pay' });
    const p = upd('paid') ?? updates.find((u) => Object.values(u.ExpressionAttributeValues ?? {}).includes('paid'));
    const vals = Object.values(p.ExpressionAttributeValues);
    expect(vals).toEqual(expect.arrayContaining(['paid', 45000, 'in_1', now().toISOString()]));
  });

  it('no discounts key when quote has no promo', async () => {
    item = enc({ quote: { ...ppQuote, promotionCodeId: undefined, amountCents: 70000 } });
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_1', total: 70000 });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_1', status: 'paid', amount_paid: 70000 });
    await run();
    expect(stripe.invoices.create.mock.calls[0][0].discounts).toBeUndefined();
  });

  it('overquote: voids, charges nothing, marks failed overquote', async () => {
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_1', total: 70000 });
    const r = await run();
    expect(r).toEqual({ kind: 'overquote', totalCents: 70000 });
    expect(stripe.invoices.voidInvoice).toHaveBeenCalledWith('in_1');
    expect(stripe.invoices.pay).not.toHaveBeenCalled();
    const vals = updates.flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toEqual(expect.arrayContaining(['needs-review', 'overquote']));
    expect(updates.filter((u) => !u.ConditionExpression).flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}))).not.toContain('failed');
    expect(alertTj).toHaveBeenCalledWith(expect.stringContaining('ACTION NEEDED'), expect.stringContaining('e1'), true);
  });

  it('promo rejected: retries without discounts using a fixed-amount item, promoHonored', async () => {
    stripe.invoices.create.mockRejectedValueOnce(stripeErr('resource_missing', 'StripeInvalidRequestError', 'No such promotion code: promo_1'));
    const r = await run();
    expect(r).toMatchObject({ kind: 'paid', promoHonored: true });
    expect(stripe.invoices.create).toHaveBeenCalledTimes(2);
    expect(stripe.invoices.create.mock.calls[1][0].discounts).toBeUndefined();
    const ii = stripe.invoiceItems.create.mock.calls[0][0];
    expect(ii).toMatchObject({ amount: 45000, currency: 'usd' });
    expect(ii.price).toBeUndefined();
    const vals = updates.flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toContain(true);
  });

  it('GLP-1 auto-ship creates a subscription with refill metadata', async () => {
    item = enc({ quote: glQuote });
    const r = await run();
    expect(r).toEqual({ kind: 'paid', amountCents: 37500, invoiceId: 'in_s', subscriptionId: 'sub_1' });
    const [params, opts] = stripe.subscriptions.create.mock.calls[0];
    expect(params).toMatchObject({ customer: 'cus_1', items: [{ price: 'price_gl' }], default_payment_method: 'pm_1', off_session: true, payment_behavior: 'error_if_incomplete',
      metadata: { kind: 'approval-charge', contactId: 'c1', encounterId: 'e1', skuIds: 'sema', lane: 'glp1', fulfillment: 'manual', product: 'sema' } });
    expect(opts).toEqual({ idempotencyKey: 'approval:e1:1:subscription' });
    expect(stripe.invoices.create).not.toHaveBeenCalled();
  });

  // ---- first-order offers (coupon on the quote) ----
  const COUPON = [{ coupon: 'ny27-glp-50' }];
  const glOffer = { ...glQuote, skuId: 'glp1-sema', listCents: 32500, amountCents: 27500, offerId: 'ny27-glp-50', couponId: 'ny27-glp-50', partnerRef: 'ANN' };
  const ppOffer = { lane: 'push-patch', skuId: 'push-patch-nad-ghk', mode: 'test', priceId: 'price_pp', listCents: 70000, amountCents: 60000, autoShip: false, offerId: 'ny27-patch-100', couponId: 'ny27-patch-100', partnerRef: 'ANN' };
  const reviewed = () => {
    const vals = updates.filter((u) => !u.ConditionExpression).flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toContain('needs-review'); expect(vals).not.toContain('paid'); expect(alertTj).toHaveBeenCalled();
  };
  const paidSub = () => {
    stripe.invoices.createPreview.mockResolvedValue({ total: 27500 });
    stripe.subscriptions.create.mockResolvedValue({ id: 'sub_1', status: 'active', latest_invoice: { id: 'in_s', amount_paid: 27500 } });
  };

  it('offer on auto-ship: the coupon once, previewed first, amount equals the quote, partnerRef kept for renewals', async () => {
    item = enc({ quote: glOffer }); paidSub();
    expect(await run()).toMatchObject({ kind: 'paid', amountCents: 27500, subscriptionId: 'sub_1' });
    expect(stripe.invoices.createPreview).toHaveBeenCalledWith({ customer: 'cus_1', subscription_details: { items: [{ price: 'price_gl' }] }, discounts: COUPON });
    expect(stripe.invoices.createPreview.mock.invocationCallOrder[0]).toBeLessThan(stripe.subscriptions.create.mock.invocationCallOrder[0]);
    const p = stripe.subscriptions.create.mock.calls[0][0];
    expect(p.discounts).toEqual(COUPON);
    expect(p.items).toEqual([{ price: 'price_gl' }]); // full recurring price: only the once-coupon lowers the first invoice
    expect(p.metadata.partnerRef).toBe('ANN');
  });
  it('offer on a one-time order: the coupon once on the invoice, amount equals the quote', async () => {
    item = enc({ quote: ppOffer });
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_1', total: 60000 });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_1', status: 'paid', amount_paid: 60000 });
    expect(await run()).toEqual({ kind: 'paid', amountCents: 60000, invoiceId: 'in_1' });
    expect(stripe.invoices.create.mock.calls[0][0].discounts).toEqual([{ coupon: 'ny27-patch-100' }]);
    expect(stripe.invoiceItems.create.mock.calls[0][0].discounts).toBeUndefined();
  });
  it.each([['auto-ship', glOffer, 27500], ['one-time', { ...glOffer, autoShip: false }, 27500]])('approval after January 10 still honors the saved offer (%s)', async (_n, quote, cents) => {
    item = enc({ quote }); paidSub();
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_1', total: cents });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_1', status: 'paid', amount_paid: cents });
    expect(await run({ now: () => new Date('2027-01-20T12:00:00Z') })).toMatchObject({ kind: 'paid', amountCents: cents });
    const made = quote.autoShip ? stripe.subscriptions.create : stripe.invoices.create;
    expect(made.mock.calls[0][0].discounts).toEqual(COUPON);
  });
  it('one-time: a rejected coupon falls back to the flat quoted amount', async () => {
    item = enc({ quote: ppOffer });
    stripe.invoices.create.mockRejectedValueOnce(stripeErr('resource_missing', 'StripeInvalidRequestError', "No such coupon: 'ny27-patch-100'"));
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_1', total: 60000 });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_1', status: 'paid', amount_paid: 60000 });
    expect(await run()).toMatchObject({ kind: 'paid', amountCents: 60000, promoHonored: true });
    expect(stripe.invoices.create.mock.calls[1][0].discounts).toBeUndefined();
    expect(stripe.invoiceItems.create.mock.calls[0][0]).toMatchObject({ amount: 60000, currency: 'usd' });
  });
  it.each(['createPreview', 'create'])('auto-ship: a coupon rejected at %s goes to needs-review, never full price', async (step) => {
    item = enc({ quote: glOffer }); paidSub();
    const err = stripeErr('resource_missing', 'StripeInvalidRequestError', "No such coupon: 'ny27-glp-50'");
    (step === 'create' ? stripe.subscriptions.create : stripe.invoices.createPreview).mockRejectedValue(err);
    expect(await run()).toMatchObject({ kind: 'needs-review' });
    expect(stripe.subscriptions.create).toHaveBeenCalledTimes(step === 'create' ? 1 : 0);
    reviewed();
  });
  it.each([['coupon silently not applied', { total: 32500 }, 32500], ['no total returned', {}, NaN]])('auto-ship: %s -> no subscription, needs-review', async (_n, preview, totalCents) => {
    item = enc({ quote: glOffer }); stripe.invoices.createPreview.mockResolvedValue(preview);
    expect(await run()).toEqual({ kind: 'overquote', totalCents });
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    reviewed();
  });
  it('auto-ship: a reused open invoice above the quote is voided, not paid', async () => {
    item = enc({ quote: glOffer });
    stripe.subscriptions.list.mockResolvedValue({ data: [{ id: 'sub_i', status: 'incomplete', metadata: { kind: 'approval-charge', encounterId: 'e1' }, latest_invoice: { id: 'in_i', status: 'open', total: 32500 } }] });
    stripe.invoices.retrieve.mockResolvedValue({ id: 'in_i', status: 'open', total: 32500 });
    expect(await run()).toEqual({ kind: 'overquote', totalCents: 32500 });
    expect(stripe.invoices.voidInvoice).toHaveBeenCalledWith('in_i');
    expect(stripe.invoices.pay).not.toHaveBeenCalled();
    reviewed();
  });
  const glAuto = { ...glOffer, offerId: 'glp-autoship-50', couponId: 'glp-autoship-50', amountCents: 27500, renewalCents: 27500 };
  it('auto-ship $50 forever: coupon on the subscription itself, previewed, renewalCents verified against the coupon', async () => {
    item = enc({ quote: glAuto }); paidSub();
    expect(await run()).toMatchObject({ kind: 'paid', amountCents: 27500, subscriptionId: 'sub_1' });
    expect(stripe.coupons.retrieve).toHaveBeenCalledWith('glp-autoship-50');
    expect(stripe.subscriptions.create.mock.calls[0][0].discounts).toEqual([{ coupon: 'glp-autoship-50' }]);
    expect(stripe.invoices.createPreview).toHaveBeenCalledWith(expect.objectContaining({ discounts: [{ coupon: 'glp-autoship-50' }] }));
  });
  it.each([['not forever', { duration: 'once', valid: true, amount_off: 5000 }], ['wrong amount', { duration: 'forever', valid: true, amount_off: 10000 }], ['invalid', { duration: 'forever', valid: false, amount_off: 5000 }]])('auto-ship $50: a coupon that is %s goes to needs-review before any preview or charge', async (_n, c) => {
    item = enc({ quote: glAuto }); paidSub(); stripe.coupons.retrieve.mockResolvedValue(c);
    expect(await run()).toMatchObject({ kind: 'needs-review' });
    expect(stripe.invoices.createPreview).not.toHaveBeenCalled();
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    reviewed();
  });
  it('auto-ship $50: a missing coupon goes to needs-review, never full price', async () => {
    item = enc({ quote: glAuto }); paidSub();
    stripe.coupons.retrieve.mockRejectedValue(stripeErr('resource_missing', 'StripeInvalidRequestError', "No such coupon: 'glp-autoship-50'"));
    expect(await run()).toMatchObject({ kind: 'needs-review' });
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    reviewed();
  });
  const ppAuto = { ...ppQuote, promotionCodeId: undefined, promoCode: undefined, priceId: 'price_ppr', listCents: 65000, amountCents: 55000, renewalCents: 55000, autoShip: true, intervalDays: 42, offerId: 'patch-autoship-100', couponId: 'patch-autoship-100', partnerRef: 'ANN' };
  it('patch auto-ship: $100 forever coupon on the subscription, Genesis lane (no manual/product), partnerRef kept for renewals', async () => {
    item = enc({ quote: ppAuto }); stripe.invoices.createPreview.mockResolvedValue({ total: 55000 });
    stripe.subscriptions.create.mockResolvedValue({ id: 'sub_p', status: 'active', latest_invoice: { id: 'in_p', amount_paid: 55000 } });
    stripe.coupons.retrieve.mockResolvedValue({ duration: 'forever', valid: true, amount_off: 10000 });
    expect(await run()).toMatchObject({ kind: 'paid', amountCents: 55000, subscriptionId: 'sub_p' });
    const p = stripe.subscriptions.create.mock.calls[0][0];
    expect(p.discounts).toEqual([{ coupon: 'patch-autoship-100' }]);
    expect(p.items).toEqual([{ price: 'price_ppr' }]);
    expect(p.metadata).toMatchObject({ kind: 'approval-charge', lane: 'push-patch', skuIds: 'push-patch-nad-ghk', partnerRef: 'ANN' });
    expect(p.metadata.fulfillment).toBeUndefined(); expect(p.metadata.product).toBeUndefined();
  });
  it.each([['a $50 coupon', { duration: 'forever', valid: true, amount_off: 5000 }], ['not forever', { duration: 'once', valid: true, amount_off: 10000 }]])('patch auto-ship: %s goes to needs-review before any charge', async (_n, c) => {
    item = enc({ quote: ppAuto }); stripe.coupons.retrieve.mockResolvedValue(c);
    expect(await run()).toMatchObject({ kind: 'needs-review' });
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    reviewed();
  });
  it('auto-ship without an offer carries no discounts', async () => {
    item = enc({ quote: glQuote });
    await run();
    expect(stripe.subscriptions.create.mock.calls[0][0]).not.toHaveProperty('discounts');
  });

  it.each([
    ['card_declined', 'card_declined'],
    ['invoice_payment_intent_requires_action', 'requires_action'],
    ['authentication_required', 'requires_action'],
    ['processing_error', 'other'],
  ])('Stripe code %s -> %s and encounter failed', async (code, reason) => {
    stripe.invoices.pay.mockRejectedValue(stripeErr(code, 'StripeCardError', 'msg'));
    const r = await run();
    expect(r).toEqual({ kind: 'failed', reason, message: 'msg' });
    const vals = updates.flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toEqual(expect.arrayContaining(['failed', reason]));
    expect(updates.some((u) => u.UpdateExpression.includes('chargeFailedAt'))).toBe(true);
  });

  it('stores chargeInvoiceId after finalize', async () => {
    await run();
    expect(updates.some((u) => u.UpdateExpression.includes('chargeInvoiceId') && Object.values(u.ExpressionAttributeValues).includes('in_1'))).toBe(true);
  });

  it('retry reuses the open invoice with the new payment method and attempt key', async () => {
    item = enc({ chargeStatus: 'failed', chargeAttempt: 1, chargeInvoiceId: 'in_old', paymentMethodId: 'pm_new' });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_old', status: 'paid', amount_paid: 45000 });
    const r = await run();
    expect(r).toMatchObject({ kind: 'paid', invoiceId: 'in_old', amountCents: 45000 });
    expect(stripe.invoices.create).not.toHaveBeenCalled();
    expect(stripe.invoices.pay).toHaveBeenCalledWith('in_old', { payment_method: 'pm_new', off_session: true }, { idempotencyKey: 'approval:e1:2:pay' });
  });

  it('retry creates a fresh invoice when the old one is void', async () => {
    item = enc({ chargeStatus: 'failed', chargeAttempt: 1, chargeInvoiceId: 'in_old' });
    stripe.invoices.retrieve.mockResolvedValue({ id: 'in_old', status: 'void' });
    await run();
    expect(stripe.invoices.create).toHaveBeenCalled();
    expect(stripe.invoices.create.mock.calls[0][1]).toEqual({ idempotencyKey: 'approval:e1:2:invoice' });
  });

  it('non-Stripe errors propagate', async () => {
    stripe.invoices.pay.mockRejectedValue(Object.assign(new Error('ddb down'), { name: 'ProvisionedThroughputExceededException' }));
    await expect(run()).rejects.toThrow('ddb down');
  });

  // ---- reviewer fixes ----
  const subMeta = { kind: 'approval-charge', encounterId: 'e1' };
  it('GLP-1: an existing active approval subscription is reused, no second subscription (timeout recovery)', async () => {
    item = enc({ quote: glQuote });
    stripe.subscriptions.list.mockResolvedValue({ data: [{ id: 'sub_x', status: 'active', metadata: subMeta, latest_invoice: { id: 'in_x', amount_paid: 37500 } }] });
    const r = await run();
    expect(stripe.subscriptions.list).toHaveBeenCalledWith(expect.objectContaining({ customer: 'cus_1', status: 'all', limit: 20 }));
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    expect(r).toMatchObject({ kind: 'paid', amountCents: 37500, subscriptionId: 'sub_x', invoiceId: 'in_x' });
    const vals = updates.filter((u) => !u.ConditionExpression).flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toEqual(expect.arrayContaining(['paid', 'sub_x']));
  });
  it('GLP-1: an incomplete subscription of this encounter gets its latest invoice paid with the current card', async () => {
    item = enc({ quote: glQuote, chargeStatus: 'failed', chargeAttempt: 1 });
    stripe.subscriptions.list.mockResolvedValue({ data: [{ id: 'sub_i', status: 'incomplete', metadata: subMeta, latest_invoice: { id: 'in_i', status: 'open', total: 37500 } }] });
    stripe.invoices.retrieve.mockResolvedValue({ id: 'in_i', status: 'open', total: 37500 });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_i', status: 'paid', amount_paid: 37500 });
    const r = await run();
    expect(stripe.subscriptions.create).not.toHaveBeenCalled();
    expect(stripe.invoices.pay).toHaveBeenCalledWith('in_i', { payment_method: 'pm_1', off_session: true }, { idempotencyKey: 'approval:e1:2:pay' });
    expect(r).toMatchObject({ kind: 'paid', subscriptionId: 'sub_i', invoiceId: 'in_i', amountCents: 37500 });
  });
  it('GLP-1: canceled and other-encounter subscriptions are ignored', async () => {
    item = enc({ quote: glQuote });
    stripe.subscriptions.list.mockResolvedValue({ data: [
      { id: 'sub_c', status: 'canceled', metadata: subMeta }, { id: 'sub_e', status: 'incomplete_expired', metadata: subMeta },
      { id: 'sub_o', status: 'active', metadata: { kind: 'approval-charge', encounterId: 'other' } }] });
    await run();
    expect(stripe.subscriptions.create).toHaveBeenCalled();
  });
  it('one-time: a paid invoice of this encounter found by list is reused (no create)', async () => {
    stripe.invoices.list.mockResolvedValue({ data: [{ id: 'in_p', status: 'paid', total: 45000, amount_paid: 45000, metadata: subMeta }] });
    expect(await run()).toMatchObject({ kind: 'paid', invoiceId: 'in_p', amountCents: 45000 });
    expect(stripe.invoices.list).toHaveBeenCalledWith(expect.objectContaining({ customer: 'cus_1', limit: 20 }));
    expect(stripe.invoices.create).not.toHaveBeenCalled(); expect(stripe.invoices.pay).not.toHaveBeenCalled();
  });
  it('one-time: an open invoice found by list is paid, not recreated', async () => {
    stripe.invoices.list.mockResolvedValue({ data: [{ id: 'in_o', status: 'open', total: 45000, metadata: subMeta }] });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_o', status: 'paid', amount_paid: 45000 });
    expect(await run()).toMatchObject({ kind: 'paid', invoiceId: 'in_o' });
    expect(stripe.invoices.create).not.toHaveBeenCalled();
    expect(stripe.invoices.pay.mock.calls[0][0]).toBe('in_o');
  });
  it('one-time: a draft invoice found by list is finalized then paid', async () => {
    stripe.invoices.list.mockResolvedValue({ data: [{ id: 'in_d', status: 'draft', total: 45000, metadata: subMeta }] });
    stripe.invoices.finalizeInvoice.mockResolvedValue({ id: 'in_d', total: 45000, status: 'open' });
    stripe.invoices.pay.mockResolvedValue({ id: 'in_d', status: 'paid', amount_paid: 45000 });
    expect(await run()).toMatchObject({ kind: 'paid', invoiceId: 'in_d' });
    expect(stripe.invoices.finalizeInvoice).toHaveBeenCalledWith('in_d');
    expect(stripe.invoices.create).not.toHaveBeenCalled();
  });
  it('one-time: void and other-encounter invoices are ignored', async () => {
    stripe.invoices.list.mockResolvedValue({ data: [{ id: 'in_v', status: 'void', metadata: subMeta }, { id: 'in_z', status: 'paid', total: 1, amount_paid: 1, metadata: { kind: 'approval-charge', encounterId: 'zzz' } }] });
    await run();
    expect(stripe.invoices.create).toHaveBeenCalled();
  });
  it('findExistingCharge: none when nothing matches', async () => {
    expect(await findExistingCharge(stripe, enc())).toEqual({ state: 'none' });
  });
  it.each(['StripeConnectionError', 'StripeAPIError', 'StripeRateLimitError'])('%s on pay leaves chargeStatus charging and returns pending', async (type) => {
    stripe.invoices.pay.mockRejectedValue(stripeErr('x', type, 'timeout'));
    expect(await run()).toEqual({ kind: 'pending', message: 'timeout' });
    const vals = updates.filter((u) => !u.ConditionExpression).flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).not.toContain('failed'); expect(vals).not.toContain('needs-review');
    expect(alertTj).not.toHaveBeenCalled();
  });
  it('invalid price (StripeInvalidRequestError) is needs-review with an alert, not a card failure', async () => {
    stripe.invoices.create.mockRejectedValue(stripeErr('resource_missing', 'StripeInvalidRequestError', 'No such price'));
    const r = await run();
    expect(r).toMatchObject({ kind: 'needs-review' });
    const vals = updates.filter((u) => !u.ConditionExpression).flatMap((u) => Object.values(u.ExpressionAttributeValues ?? {}));
    expect(vals).toEqual(expect.arrayContaining(['needs-review'])); expect(vals).not.toContain('failed');
    expect(alertTj).toHaveBeenCalledWith(expect.stringContaining('ACTION NEEDED'), expect.stringContaining('e1'), true);
  });
  it('missing quote/customer after claim: needs-review, no Stripe call', async () => {
    item = enc({ quote: undefined });
    expect(await run()).toMatchObject({ kind: 'needs-review' });
    expect(stripe.invoices.create).not.toHaveBeenCalled();
    expect(alertTj).toHaveBeenCalled();
  });
  it('live mode alert has no [TEST] flag', async () => {
    item = enc({ stripeMode: 'live', quote: undefined }); getStripeClient.mockResolvedValue(stripe);
    await chargeApprovedOrder({ contactId: 'c1', encounterId: 'e1', deps: { ddb, now } });
    expect(alertTj.mock.calls[0][2]).toBe(false);
  });
});
