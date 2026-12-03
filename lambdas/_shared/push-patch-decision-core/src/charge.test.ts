import { describe, it, expect, beforeEach, vi } from 'vitest';

const getStripeClient = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: (...a: any[]) => getStripeClient(...a) }));

import { chargeApprovedOrder } from './charge';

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
  getStripeClient.mockReset(); item = enc(); updates = []; claimFails = false;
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
    },
    invoiceItems: { create: vi.fn(async () => ({ id: 'ii_1' })) },
    subscriptions: { create: vi.fn(async () => ({ id: 'sub_1', status: 'active', latest_invoice: { id: 'in_s', amount_paid: 37500 } })) },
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
    expect(vals).toEqual(expect.arrayContaining(['failed', 'overquote']));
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
});
