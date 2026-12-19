import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  claim: vi.fn(), getAuth: vi.fn(), setFields: vi.fn(), record: vi.fn(), sendOrder: vi.fn(), stamp: vi.fn(),
  shipped: vi.fn(), notice: vi.fn(), failed: vi.fn(), upsert: vi.fn(), preparing: vi.fn(), buildOrder: vi.fn(),
}));
vi.mock('@my4mlife/push-patch-decision-core', async () => ({
  ...(await vi.importActual<object>('../node_modules/@my4mlife/push-patch-decision-core/src/partner-credit')), // the real commission rule
  claimRefillSlot: h.claim, getRefillAuth: h.getAuth, setRefillAuthFields: h.setFields, recordShipment: h.record,
  sendGenesisOrder: h.sendOrder, stampGenesisSent: h.stamp, resolveShip: (s: unknown) => s,
  blendFor: () => ({ name: 'Enhanced Glow' }),
  rxProduct: (id?: string) => (id === 'gut-brain-rx' ? { name: 'Gut-Brain Rx', intervalDays: 30, fulfillment: 'manual' }
    : id === 'glp1-sema' ? { name: 'GLP-1 · Sema (semaglutide)', intervalDays: 28, fulfillment: 'manual' } : undefined),
  sendRefillPreparing: h.preparing, buildManualRefillOrderEmail: h.buildOrder,
  sendRefillShipped: h.shipped, sendRefillNotice: h.notice, sendRefillPaymentFailed: h.failed,
}));
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: h.upsert }));

import { handleRefillInvoice, handleRefillSession, isRefillInvoice } from './push-patch-refill.js';

const SHIP = { name: 'Paul', address: { line1: '1 Main', line2: '', city: 'Austin', state: 'TX', postal_code: '78701' } }; // resolveShip is mocked as identity
const orders = new Set<string>();
const puts: Array<{ table: string; item: any }> = [];
const lambdaSend = vi.fn().mockResolvedValue({});
const ddb = {
  send: vi.fn(async (cmd: any) => {
    const n = cmd.constructor.name; const i = cmd.input;
    if (n === 'PutCommand') {
      if (i.TableName === 'Orders') {
        if (orders.has(i.Item.orderId)) { const e: any = new Error('x'); e.name = 'ConditionalCheckFailedException'; throw e; }
        orders.add(i.Item.orderId);
      }
      puts.push({ table: i.TableName, item: i.Item });
      return {};
    }
    if (n === 'DeleteCommand') { orders.delete(i.Key.orderId); return {}; }
    if (n === 'GetCommand') {
      if (i.TableName === 'Contact') return { Item: { contactId: 'c1', email: 'p@example.com', firstName: 'Paul' } };
      if (i.Key.sk === 'record') return { Item: { demographics: { firstName: 'Paul', lastName: 'M', phone: '555', email: 'p@example.com' } } };
    }
    return {};
  }),
};
const subsUpdate = vi.fn().mockResolvedValue({});
const PARTNER1 = { code: 'PARTNER1', active: true, metadata: { partner: 'true', commission: '150', email: 'owner@x.com' } };
const promoList = vi.fn();
const stripe: any = { subscriptions: { update: subsUpdate }, promotionCodes: { list: promoList } };
const deps = () => ({ stripe, ddb: ddb as any, lambda: { send: lambdaSend } as any, emailFn: 'email-fn', livemode: true });

const meta = { kind: 'push-patch-refill', contactId: 'c1', encounterId: 'pp-cs_1', skuIds: 'push-patch-glow', partnerRef: 'PARTNER1', mode: 'auto' };
const invoice = (o: any = {}) => ({
  id: 'in_1', amount_paid: 65000, currency: 'usd', customer: 'cus_1', subscription: 'sub_1', billing_reason: 'subscription_cycle',
  payment_intent: 'pi_1', hosted_invoice_url: 'https://pay.example/in_1', customer_email: 'p@example.com',
  subscription_details: { metadata: meta }, ...o,
});
const auth = (o: any = {}) => ({ refillsAuthorized: 8, refillsUsed: 1, sku: 'push-patch-glow', expiresAt: '2027-11-15T00:00:00.000Z', mode: 'auto', status: 'active', ...o });

beforeEach(() => {
  vi.clearAllMocks(); orders.clear(); puts.length = 0;
  promoList.mockReset().mockResolvedValue({ data: [PARTNER1] });
  h.getAuth.mockResolvedValue({ auth: auth(), encounter: { shipTo: SHIP, sku: 'push-patch-glow', signedByName: 'Dr X' } });
  h.claim.mockResolvedValue({ ok: true, refillNumber: 1, auth: auth() });
  h.sendOrder.mockResolvedValue({ to: 'g@x.com', toGenesis: true });
  h.stamp.mockResolvedValue(undefined); h.shipped.mockResolvedValue(undefined); h.notice.mockResolvedValue(undefined);
  h.failed.mockResolvedValue(undefined); h.preparing.mockResolvedValue(undefined);
  h.buildOrder.mockReturnValue({ subject: '[ACTION NEEDED] Place pharmacy order: Paul M., Gut-Brain Rx refill 1 of 2', text: 'ORDER TEXT\nline2', html: '<p>ORDER</p>' }); h.upsert.mockResolvedValue(undefined); h.setFields.mockResolvedValue(undefined); h.record.mockResolvedValue(undefined);
});

describe('isRefillInvoice', () => {
  it('reads subscription_details.metadata, then parent.subscription_details.metadata', () => {
    expect(isRefillInvoice(invoice())).toBe(true);
    expect(isRefillInvoice({ parent: { subscription_details: { metadata: meta } } })).toBe(true);
    expect(isRefillInvoice({ subscription_details: { metadata: { kind: 'other' } } })).toBe(false);
    expect(isRefillInvoice({})).toBe(false);
  });
});

describe('invoice.paid', () => {
  it('ships once: order row, child encounter, Genesis, stamp, emails, LTV', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    const order = puts.find((p) => p.table === 'Orders')!.item;
    expect(order).toMatchObject({ orderId: 'in_1', contactId: 'c1', amountUSD: 650, sku: 'push-patch-glow', partnerRef: 'PARTNER1', partnerCode: 'PARTNER1', partnerCommissionUSD: 150, kind: 'push-patch-refill', refill: true });
    expect(h.claim).toHaveBeenCalledWith('c1', 'pp-cs_1', expect.any(Date));
    const enc = puts.find((p) => p.table === 'PatientRecords')!.item;
    expect(enc).toMatchObject({ sk: 'encounter#pp-rf-in_1', state: 'script-written', lane: 'push-patch', refillOf: 'pp-cs_1', refillNumber: 1, sku: 'push-patch-glow', shipTo: SHIP, paymentIntentId: 'pi_1' });
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(h.sendOrder.mock.calls[0][0]).toMatchObject({ sessionId: 'in_1', sku: 'push-patch-glow', ship: SHIP, name: 'Paul M', lastName: 'M', phone: '555' });
    expect(h.stamp).toHaveBeenCalledWith('c1', 'pp-rf-in_1', 'g@x.com', true);
    expect(h.shipped).toHaveBeenCalledWith(expect.objectContaining({ to: 'p@example.com', firstName: 'Paul', refillNumber: 1, refillsAuthorized: 8 }));
    expect(h.notice).toHaveBeenCalledTimes(1);
    expect(h.upsert).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ email: 'p@example.com', amountUSD: 650, stripeCustomerId: 'cus_1' }));
  });

  it('ships to refillAuth.shipTo when present, records it on the child encounter, flags TJ notice', async () => {
    const NEW = { name: 'Paul M', address: { line1: '9 New St', line2: '', city: 'Dallas', state: 'TX', postal_code: '75001' } }; // identity-mocked resolveShip
    h.getAuth.mockResolvedValue({ auth: auth({ shipTo: NEW, shipToUpdatedAt: '2026-11-20T00:00:00.000Z' }), encounter: { shipTo: SHIP, sku: 'push-patch-glow', signedByName: 'Dr X' } });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder.mock.calls[0][0].ship).toEqual(NEW);
    expect(puts.find((p) => p.table === 'PatientRecords')!.item.shipTo).toEqual(NEW);
    expect(h.notice).toHaveBeenCalledWith(expect.objectContaining({ shipToUpdatedAt: '2026-11-20T00:00:00.000Z' }));
  });
  it('falls back to the parent shipTo and sends no address flag', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder.mock.calls[0][0].ship).toEqual(SHIP);
    expect(h.notice.mock.calls[0][0].shipToUpdatedAt).toBeUndefined();
  });
  it('never logs address text', async () => {
    const spy = vi.spyOn(console, 'log'); const err = vi.spyOn(console, 'error');
    h.getAuth.mockResolvedValue({ auth: auth({ shipTo: { name: 'Paul M', address: { line1: '9 New St', city: 'Dallas', state: 'TX', postal_code: '75001' } }, shipToUpdatedAt: 'x' }), encounter: { shipTo: SHIP } });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(JSON.stringify([...spy.mock.calls, ...err.mock.calls])).not.toMatch(/New St|75001|Dallas/);
  });

  it('replay does not ship twice', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(h.claim).toHaveBeenCalledTimes(1);
    expect(h.upsert).toHaveBeenCalledTimes(1);
  });

  it('ignores zero-amount and non-refill invoices', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ amount_paid: 0 }));
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ subscription_details: { metadata: { kind: 'x' } } }));
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(orders.size).toBe(0);
  });

  it('subscription_create stores subscriptionId and sets no cancel_at (Stripe would prorate the last box)', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: 'subscription_create', lines: { data: [{ period: { end: Date.parse('2027-01-01T00:00:00Z') / 1000 } }] } }));
    expect(h.setFields).toHaveBeenCalledWith('c1', 'pp-cs_1', { subscriptionId: 'sub_1', mode: 'auto' });
    expect(subsUpdate).not.toHaveBeenCalled();
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
  });

  it('a renewal that would fall on/after expiresAt ends auto-ship at period end; this box still ships', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ lines: { data: [{ period: { end: Date.parse('2027-11-20T00:00:00Z') / 1000 } }] } }));
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(h.shipped.mock.calls[0][0].nextChargeDate).toBeUndefined();
  });

  it('cycle invoices inside the authorization do not touch the subscription', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ lines: { data: [{ period: { end: Date.parse('2027-01-01T00:00:00Z') / 1000 } }] } }));
    expect(subsUpdate).not.toHaveBeenCalled();
  });

  it('marks the Orders row with the outcome', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(puts.find((p) => p.table === 'Orders')!.item.refillStatus).toBe('processing');
    const upd = ddb.send.mock.calls.map((c: any) => c[0]).find((c: any) => c.constructor.name === 'UpdateCommand' && c.input.TableName === 'Orders');
    expect(upd.input.ExpressionAttributeValues[':s']).toBe('shipped');
  });

  it('replay of a row stuck in processing past the timeout alerts TJ once and ships nothing', async () => {
    orders.add('in_1');
    ddb.send.mockImplementationOnce(async () => { const e: any = new Error('x'); e.name = 'ConditionalCheckFailedException'; throw e; }) // Orders put
      .mockImplementationOnce(async () => ({})); // stuck-alert conditional update succeeds
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.claim).not.toHaveBeenCalled();
    expect(h.sendOrder).not.toHaveBeenCalled();
    const mail = JSON.parse(Buffer.from(lambdaSend.mock.calls[0][0].input.Payload).toString());
    expect(mail.subject).toMatch(/^\[ACTION NEEDED\] Push Patch refill may not have shipped/);
  });

  it('test mode (livemode false) never addresses Genesis', async () => {
    await handleRefillInvoice({ ...deps(), livemode: false }, 'invoice.paid', invoice());
    expect(h.sendOrder.mock.calls[0][0]).toMatchObject({ tjOnly: true, testOrder: true });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ id: 'in_2' }));
    expect(h.sendOrder.mock.calls[1][0].tjOnly).toBe(false);
  });

  it('no ship-to on the parent: nothing sent to Genesis, TJ told', async () => {
    h.getAuth.mockResolvedValue({ auth: auth(), encounter: { sku: 'push-patch-glow' } });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(h.shipped).not.toHaveBeenCalled();
    const mail = JSON.parse(Buffer.from(lambdaSend.mock.calls[0][0].input.Payload).toString());
    expect(mail.subject).toMatch(/NOT sent to Genesis/);
  });

  it('last slot taken cancels the subscription at period end', async () => {
    h.claim.mockResolvedValue({ ok: true, refillNumber: 8, auth: auth({ refillsUsed: 8, status: 'exhausted' }) });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
  });

  describe('last authorized refill: auto-ship ends BEFORE anything is sent', () => {
    const last = () => h.claim.mockResolvedValue({ ok: true, refillNumber: 8, auth: auth({ refillsUsed: 8, status: 'exhausted' }) });
    it('a failed Genesis send still leaves auto-ship ending (ended before the send)', async () => {
      last(); h.sendOrder.mockRejectedValue(new Error('genesis down'));
      await handleRefillInvoice(deps(), 'invoice.paid', invoice());
      expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
      expect(subsUpdate.mock.invocationCallOrder[0]).toBeLessThan(h.sendOrder.mock.invocationCallOrder[0]);
      expect(subsUpdate).toHaveBeenCalledTimes(1); // not a second time after the send
    });
    it('refills remaining: never ended early, even when the send fails', async () => {
      h.claim.mockResolvedValue({ ok: true, refillNumber: 3, auth: auth({ refillsUsed: 3, status: 'active' }) }); h.sendOrder.mockRejectedValue(new Error('x'));
      await handleRefillInvoice(deps(), 'invoice.paid', invoice());
      expect(subsUpdate).not.toHaveBeenCalled();
    });
    it('if ending it fails the owner is alerted and the box still ships', async () => {
      last(); subsUpdate.mockRejectedValueOnce(new Error('stripe')); const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await handleRefillInvoice(deps(), 'invoice.paid', invoice());
      const mails = lambdaSend.mock.calls.map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString()).subject);
      expect(mails.some((m: string) => /Auto-ship could not be ended/.test(m))).toBe(true);
      expect(h.sendOrder).toHaveBeenCalledTimes(1); spy.mockRestore();
    });
    it.each([['canceled', false], ['active', true]])('ending it is refused and the subscription is %s: owner alerted = %s', async (status, alerted) => {
      last(); subsUpdate.mockRejectedValueOnce(new Error('No such subscription')); const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      stripe.subscriptions.retrieve = vi.fn().mockResolvedValue({ status });
      try {
        await handleRefillInvoice(deps(), 'invoice.paid', invoice());
        const mails = lambdaSend.mock.calls.map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString()).subject);
        expect(mails.some((m: string) => /Auto-ship could not be ended/.test(m))).toBe(alerted);
        expect(h.sendOrder).toHaveBeenCalledTimes(1);
      } finally { delete stripe.subscriptions.retrieve; spy.mockRestore(); }
    });
    it('a duplicate of an already-processed renewal re-ensures the end, sends nothing twice', async () => {
      last();
      await handleRefillInvoice(deps(), 'invoice.paid', invoice());
      h.getAuth.mockResolvedValue({ auth: auth({ refillsUsed: 8, status: 'exhausted', mode: 'auto', subscriptionId: 'sub_1' }), encounter: { shipTo: SHIP } });
      subsUpdate.mockClear(); h.sendOrder.mockClear();
      await handleRefillInvoice(deps(), 'invoice.paid', invoice());
      expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
      expect(h.sendOrder).not.toHaveBeenCalled();
    });
    it('manual-pharmacy GLP renewal on its last slot: ended before the pharmacy email', async () => {
      last(); h.getAuth.mockResolvedValue({ auth: auth({ sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, mode: 'auto', subscriptionId: 'sub_1' }), encounter: { lane: 'glp1', shipTo: SHIP } });
      await handleRefillInvoice(deps(), 'invoice.paid', invoice({ subscription_details: { metadata: { kind: 'approval-charge', lane: 'glp1', contactId: 'c1', encounterId: 'pp-cs_1', skuIds: 'glp1-reta', fulfillment: 'manual', product: 'glp1-reta' } } }));
      expect(subsUpdate).toHaveBeenCalledTimes(1);
      expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
    });
  });

  it('exhausted: no Genesis, child encounter routed to provider, TJ told, subscription cancelled', async () => {
    h.claim.mockResolvedValue({ ok: false, reason: 'exhausted' });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(h.shipped).not.toHaveBeenCalled();
    const enc = puts.find((p) => p.table === 'PatientRecords')!.item;
    expect(enc).toMatchObject({ sk: 'encounter#pp-rf-in_1', state: 'sent-to-provider', refillOf: 'pp-cs_1', refillBlockedReason: 'exhausted' });
    const mail = JSON.parse(Buffer.from(lambdaSend.mock.calls[0][0].input.Payload).toString());
    expect(mail.to).toBe('drtj@my4mlife.com');
    expect(mail.subject + mail.html).toMatch(/payment received but refill authorization is used up\/expired/i);
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
  });

  it('expired: routed to provider, auto-ship ends at period end (no more charges without a box)', async () => {
    h.claim.mockResolvedValue({ ok: false, reason: 'expired' });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
    expect(puts.find((p) => p.table === 'PatientRecords')!.item.refillBlockedReason).toBe('expired');
  });

  it('Genesis failure sends an ACTION NEEDED notice and does not throw; patient not told it shipped', async () => {
    h.sendOrder.mockRejectedValue(new Error('boom'));
    await expect(handleRefillInvoice(deps(), 'invoice.paid', invoice())).resolves.toBeUndefined();
    const mail = JSON.parse(Buffer.from(lambdaSend.mock.calls[0][0].input.Payload).toString());
    expect(mail.subject).toMatch(/^\[ACTION NEEDED\]/);
    expect(h.shipped).not.toHaveBeenCalled();
  });

  it('email failures do not undo or throw after the Genesis send', async () => {
    h.shipped.mockRejectedValue(new Error('smtp')); h.notice.mockRejectedValue(new Error('smtp'));
    await expect(handleRefillInvoice(deps(), 'invoice.paid', invoice())).resolves.toBeUndefined();
    expect(h.stamp).toHaveBeenCalled();
  });

  it('a failure before the slot is claimed rolls back the Orders row so the retry can ship', async () => {
    h.claim.mockRejectedValueOnce(new Error('ddb down'));
    await expect(handleRefillInvoice(deps(), 'invoice.paid', invoice())).rejects.toThrow('ddb down');
    expect(orders.has('in_1')).toBe(false); // rolled back (delete command observed below)
  });
});

describe('invoice.payment_failed', () => {
  it('later retry attempts send nothing (first failure already emailed)', async () => {
    await handleRefillInvoice(deps(), 'invoice.payment_failed', invoice({ amount_paid: 0, attempt_count: 2 }));
    expect(h.failed).not.toHaveBeenCalled();
    expect(lambdaSend).not.toHaveBeenCalled();
  });

  it('emails the patient the hosted invoice url and tells TJ; nothing else', async () => {
    await handleRefillInvoice(deps(), 'invoice.payment_failed', invoice({ amount_paid: 0 }));
    expect(h.failed).toHaveBeenCalledWith({ to: 'p@example.com', firstName: 'Paul', hostedInvoiceUrl: 'https://pay.example/in_1' });
    expect(lambdaSend).toHaveBeenCalledTimes(1);
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(orders.size).toBe(0);
  });
});

describe('checkout.session.completed (kind refill)', () => {
  const session = (o: any = {}) => ({ id: 'cs_9', mode: 'payment', payment_status: 'paid', amount_total: 65000, currency: 'usd', customer: 'cus_1',
    payment_intent: 'pi_9', customer_details: { email: 'p@example.com' }, metadata: { ...meta, mode: 'one' }, ...o });

  it('one box: fulfils with orderId = session id', async () => {
    await handleRefillSession(deps(), session());
    expect(puts.find((p) => p.table === 'Orders')!.item.orderId).toBe('cs_9');
    expect(puts.find((p) => p.table === 'PatientRecords')!.item.sk).toBe('encounter#pp-rf-cs_9');
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(subsUpdate).not.toHaveBeenCalled();
    await handleRefillSession(deps(), session());
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
  });

  it('one box: records the shipment on the parent with reminders on; auto-ship invoice records with reminders off', async () => {
    await handleRefillSession(deps(), session());
    expect(h.record).toHaveBeenCalledWith('c1', 'pp-cs_1', expect.any(Date), true);
    h.record.mockClear();
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(h.record).toHaveBeenCalledWith('c1', 'pp-cs_1', expect.any(Date), false);
  });

  it('a failed record-shipment never blocks the shipped email', async () => {
    h.record.mockRejectedValue(new Error('x'));
    await handleRefillSession(deps(), session());
    expect(h.shipped).toHaveBeenCalledTimes(1);
  });

  it('unpaid one-box session does nothing', async () => {
    await handleRefillSession(deps(), session({ payment_status: 'unpaid' }));
    expect(orders.size).toBe(0);
    expect(h.sendOrder).not.toHaveBeenCalled();
  });

  it('subscription mode: upserts Contact + stores subscription, writes NO Orders row, ships nothing', async () => {
    await handleRefillSession(deps(), session({ mode: 'subscription', subscription: 'sub_1', metadata: { ...meta } }));
    expect(h.upsert).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ email: 'p@example.com', stripeCustomerId: 'cus_1' }));
    expect(h.upsert.mock.calls[0][1].amountUSD).toBeUndefined();
    expect(h.setFields).toHaveBeenCalledWith('c1', 'pp-cs_1', { mode: 'auto', subscriptionId: 'sub_1' });
    expect(puts.find((p) => p.table === 'Orders')).toBeUndefined();
    expect(h.sendOrder).not.toHaveBeenCalled();
  });
});


describe('manual pharmacy lane (Gut-Brain Rx)', () => {
  const RXSHIP = { name: 'Paul Mxx', line1: '1 Main', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' };
  const rxMeta = { kind: 'push-patch-refill', contactId: 'c1', encounterId: 'abc-123', skuIds: 'gut-brain-rx', mode: 'auto', fulfillment: 'manual', product: 'gut-brain-rx' };
  const rxAuth = (o: any = {}) => ({ refillsAuthorized: 2, refillsUsed: 0, sku: 'gut-brain-rx', product: 'gut-brain-rx', fulfillment: 'manual', intervalDays: 30, expiresAt: '2027-11-15T00:00:00.000Z', mode: 'auto', status: 'active', ...o });
  const rxInvoice = (o: any = {}) => invoice({ amount_paid: 12500, subscription_details: { metadata: rxMeta }, ...o });
  const tjMails = () => lambdaSend.mock.calls.map((c: any) => JSON.parse(Buffer.from(c[0].input.Payload).toString()));
  beforeEach(() => {
    h.getAuth.mockResolvedValue({ auth: rxAuth(), encounter: { lane: 'leaky-gut', state: 'fulfilled', shipTo: RXSHIP } });
    h.claim.mockResolvedValue({ ok: true, refillNumber: 1, auth: rxAuth({ refillsUsed: 1 }) });
  });

  it('writes rx-rf child encounter in pharmacy-order-pending, sends NO Genesis email', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(puts.find((p) => p.table === 'Orders')!.item).toMatchObject({ orderId: 'in_1', sku: 'gut-brain-rx', kind: 'push-patch-refill', fulfillment: 'manual', amountUSD: 125 });
    const enc = puts.find((p) => p.table === 'PatientRecords')!.item;
    expect(enc).toMatchObject({ sk: 'encounter#rx-rf-in_1', encounterId: 'rx-rf-in_1', state: 'pharmacy-order-pending', lane: 'leaky-gut', refillOf: 'abc-123', refillNumber: 1, shipTo: RXSHIP });
    expect(enc.sk.startsWith('encounter#pp-')).toBe(false); // Novo tracking reader ignores it
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(h.stamp).not.toHaveBeenCalled();
    expect(h.shipped).not.toHaveBeenCalled();
    expect(h.notice).not.toHaveBeenCalled();
  });

  it('emails TJ the ACTION NEEDED order (name, phone, address, product) through the email-sender lambda', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(h.buildOrder).toHaveBeenCalledWith({ productName: 'Gut-Brain Rx', firstName: 'Paul', lastName: 'M', phone: '555', refillNumber: 1, refillsAuthorized: 2, ref: 'in_1', shipTo: RXSHIP });
    const m = tjMails()[0];
    expect(m).toMatchObject({ kind: 'info', to: 'drtj@my4mlife.com', subject: '[ACTION NEEDED] Place pharmacy order: Paul M., Gut-Brain Rx refill 1 of 2', text: 'ORDER TEXT\nline2', html: '<p>ORDER</p>' });
  });

  it('patient gets the "preparing" email (no tracking promised), with the next charge date on auto-ship', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice({ lines: { data: [{ period: { end: Date.parse('2027-01-01T00:00:00Z') / 1000 } }] } }));
    expect(h.preparing).toHaveBeenCalledWith({ to: 'p@example.com', firstName: 'Paul', productName: 'Gut-Brain Rx', refillNumber: 1, refillsAuthorized: 2, nextChargeDate: 'January 1, 2027' });
  });

  it('ships to refillAuth.shipTo when present', async () => {
    const NEW = { name: 'P M', line1: '9 New', line2: '', city: 'Dallas', state: 'TX', postalCode: '75001' };
    h.getAuth.mockResolvedValue({ auth: rxAuth({ shipTo: NEW, shipToUpdatedAt: 'x' }), encounter: { lane: 'leaky-gut', state: 'fulfilled' } }); // parent has no shipTo
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(h.buildOrder.mock.calls[0][0].shipTo).toEqual(NEW);
    expect(puts.find((p) => p.table === 'PatientRecords')!.item.shipTo).toEqual(NEW);
  });

  it('no address anywhere: TJ is told (flagged), patient is not told it is being prepared', async () => {
    h.getAuth.mockResolvedValue({ auth: rxAuth(), encounter: { lane: 'leaky-gut', state: 'fulfilled' } });
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(h.buildOrder.mock.calls[0][0].shipTo).toBeUndefined();
    expect(tjMails()).toHaveLength(1);
    expect(h.preparing).not.toHaveBeenCalled();
    const upd = ddb.send.mock.calls.map((c: any) => c[0]).find((c: any) => c.constructor.name === 'UpdateCommand' && c.input.TableName === 'Orders');
    expect(upd.input.ExpressionAttributeValues[':s']).toBe('no-ship-to');
  });

  it('records the shipment with the 30-day interval: one fill schedules reminders, auto-ship does not', async () => {
    await handleRefillSession(deps(), { id: 'cs_9', mode: 'payment', payment_status: 'paid', amount_total: 12500, currency: 'usd', customer: 'cus_1', payment_intent: 'pi_9',
      customer_details: { email: 'p@example.com' }, metadata: { ...rxMeta, mode: 'one' } });
    expect(h.record).toHaveBeenCalledWith('c1', 'abc-123', expect.any(Date), true, 30);
    h.record.mockClear();
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice({ id: 'in_2' }));
    expect(h.record).toHaveBeenCalledWith('c1', 'abc-123', expect.any(Date), false, 30);
  });

  it('last slot cancels the subscription at period end (unchanged); renewal past expiry too', async () => {
    h.claim.mockResolvedValue({ ok: true, refillNumber: 2, auth: rxAuth({ refillsUsed: 2, status: 'exhausted' }) });
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
    expect(h.preparing.mock.calls[0][0].nextChargeDate).toBeUndefined();
  });

  it('exhausted: routed to provider, no pharmacy order email, TJ routed notice, subscription cancelled', async () => {
    h.claim.mockResolvedValue({ ok: false, reason: 'exhausted' });
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(h.buildOrder).not.toHaveBeenCalled();
    expect(h.preparing).not.toHaveBeenCalled();
    expect(puts.find((p) => p.table === 'PatientRecords')!.item).toMatchObject({ sk: 'encounter#rx-rf-in_1', state: 'sent-to-provider', refillBlockedReason: 'exhausted' });
    expect(tjMails()[0].subject).toMatch(/^\[ACTION NEEDED\].*not shipped/);
    expect(tjMails()[0].text).not.toMatch(/Genesis/);
    expect(subsUpdate).toHaveBeenCalledWith('sub_1', { cancel_at_period_end: true });
  });

  it('replay does not double-order', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(h.buildOrder).toHaveBeenCalledTimes(1);
    expect(h.claim).toHaveBeenCalledTimes(1);
    expect(h.preparing).toHaveBeenCalledTimes(1);
  });

  it('test mode: TJ subject is prefixed [TEST]', async () => {
    await handleRefillInvoice({ ...deps(), livemode: false }, 'invoice.paid', rxInvoice());
    expect(tjMails()[0].subject).toBe('[TEST] [ACTION NEEDED] Place pharmacy order: Paul M., Gut-Brain Rx refill 1 of 2');
  });

  it('a failed TJ email is recorded as an outcome, never thrown', async () => {
    lambdaSend.mockRejectedValue(new Error('lambda down'));
    await expect(handleRefillInvoice(deps(), 'invoice.paid', rxInvoice())).resolves.toBeUndefined();
    const upd = ddb.send.mock.calls.map((c: any) => c[0]).find((c: any) => c.constructor.name === 'UpdateCommand' && c.input.TableName === 'Orders');
    expect(upd.input.ExpressionAttributeValues[':s']).toBe('tj-mail-failed');
    lambdaSend.mockResolvedValue({});
  });

  it('logs carry outcome codes only: no name, phone, address or product ingredients', async () => {
    const log = vi.spyOn(console, 'log'); const err = vi.spyOn(console, 'error');
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(JSON.stringify([...log.mock.calls, ...err.mock.calls])).not.toMatch(/Paul|Mxx|555|Main|Austin|78701|bpc|glutamine|aloe/i);
  });

  it('child encounter category is rx-refill, never the parent category (care-coordinator lookups must not see it)', async () => {
    h.getAuth.mockResolvedValue({ auth: rxAuth(), encounter: { lane: 'leaky-gut', category: 'care-coordinator', state: 'fulfilled', shipTo: RXSHIP } });
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(puts.find((p) => p.table === 'PatientRecords')!.item).toMatchObject({ lane: 'leaky-gut', category: 'rx-refill' });
  });

  it('no auth on the parent: metadata still routes it as rx-rf (never a pp-rf push-patch child), no Genesis', async () => {
    h.getAuth.mockResolvedValue(null);
    h.claim.mockResolvedValue({ ok: false, reason: 'inactive' });
    await handleRefillInvoice(deps(), 'invoice.paid', rxInvoice());
    expect(puts.find((p) => p.table === 'PatientRecords')!.item).toMatchObject({ sk: 'encounter#rx-rf-in_1', state: 'sent-to-provider', lane: 'rx-refill', category: 'rx-refill' });
    expect(tjMails()[0].text).toContain('the pharmacy');
    expect(h.sendOrder).not.toHaveBeenCalled();
  });

  it('payment failed: product-named patient email, Rx TJ notice', async () => {
    await handleRefillInvoice(deps(), 'invoice.payment_failed', rxInvoice({ attempt_count: 1 }));
    expect(h.failed).toHaveBeenCalledWith({ to: 'p@example.com', firstName: 'Paul', hostedInvoiceUrl: 'https://pay.example/in_1', productName: 'Gut-Brain Rx' });
    expect(tjMails()[0].subject).toBe('Rx refill payment failed (in_1)');
  });

  it('Push Patch payment failed is unchanged (no productName, Push Patch TJ subject)', async () => {
    await handleRefillInvoice(deps(), 'invoice.payment_failed', invoice({ attempt_count: 1 }));
    expect(h.failed).toHaveBeenCalledWith({ to: 'p@example.com', firstName: 'Paul', hostedInvoiceUrl: 'https://pay.example/in_1' });
    expect(tjMails()[0]).toMatchObject({ subject: 'Push Patch refill payment failed (in_1)', text: 'Refill payment failed for contact c1. The patient was emailed the invoice link. Nothing shipped.' });
  });

  it('Push Patch invoices are unchanged: pp-rf prefix, Genesis order, 4-arg recordShipment, no manual builders', async () => {
    h.getAuth.mockResolvedValue({ auth: auth(), encounter: { shipTo: SHIP, sku: 'push-patch-glow', signedByName: 'Dr X' } });
    h.claim.mockResolvedValue({ ok: true, refillNumber: 1, auth: auth() });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice());
    expect(puts.find((p) => p.table === 'PatientRecords')!.item).toMatchObject({ sk: 'encounter#pp-rf-in_1', state: 'script-written', lane: 'push-patch', category: 'push-patch' });
    expect(puts.find((p) => p.table === 'Orders')!.item.fulfillment).toBeUndefined();
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
    expect(h.record.mock.calls[0]).toHaveLength(4);
    expect(h.buildOrder).not.toHaveBeenCalled();
    expect(h.preparing).not.toHaveBeenCalled();
  });
});


describe('GLP-1 subscription invoices', () => {
  const g1meta = { kind: 'push-patch-refill', lane: 'glp1', contactId: 'c1', encounterId: 'g1-cs_1', skuIds: 'glp1-sema', fulfillment: 'manual', product: 'glp1-sema' };
  it('subscription_create invoice (the first payment) is not a refill', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: 'subscription_create', subscription_details: { metadata: g1meta } }));
    expect(h.claim).not.toHaveBeenCalled();
    expect(puts.filter((p) => p.table === 'Orders')).toHaveLength(0);
  });
  it('renewal invoice goes down the manual rx-rf path, never Genesis', async () => {
    h.getAuth.mockResolvedValue({ auth: auth({ sku: 'glp1-sema', product: 'glp1-sema', fulfillment: 'manual' }), encounter: { shipTo: SHIP, lane: 'glp1' } });
    h.claim.mockResolvedValue({ ok: true, refillNumber: 1, auth: auth({ product: 'glp1-sema', fulfillment: 'manual' }) });
    h.buildOrder.mockReturnValue({ subject: 's', text: 't', html: 'h' });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ subscription_details: { metadata: g1meta } }));
    expect(h.sendOrder).not.toHaveBeenCalled();
    const enc = puts.find((p) => p.table === 'PatientRecords')!.item;
    expect(enc.encounterId).toBe('rx-rf-in_1');
    expect(enc.state).toBe('pharmacy-order-pending');
  });
});

describe('GLP-1 renewal: TJ order email', () => {
  const g1meta = { kind: 'push-patch-refill', lane: 'glp1', contactId: 'c1', encounterId: 'g1-cs_1', skuIds: 'glp1-sema', fulfillment: 'manual', product: 'glp1-sema' };
  it('carries the physician-approved dose from the parent encounter so TJ can reorder', async () => {
    h.getAuth.mockResolvedValue({ auth: auth({ sku: 'glp1-sema', product: 'glp1-sema', fulfillment: 'manual', intervalDays: 28 }), encounter: { shipTo: SHIP, lane: 'glp1', dose: '0.5 mg' } });
    h.claim.mockResolvedValue({ ok: true, refillNumber: 1, auth: auth({ product: 'glp1-sema', fulfillment: 'manual', intervalDays: 28 }) });
    h.buildOrder.mockReturnValue({ subject: 's', text: 't', html: 'h' });
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: 'subscription_cycle', subscription_details: { metadata: g1meta } }));
    expect(h.buildOrder).toHaveBeenCalledWith(expect.objectContaining({ productName: 'GLP-1 · Sema (semaglutide)', dose: '0.5 mg' }));
    expect(h.sendOrder).not.toHaveBeenCalled();
  });
});

describe('approval-charge invoices (charge on approval)', () => {
  const acMeta = { kind: 'approval-charge', contactId: 'c1', encounterId: 'pp-cs_1', skuIds: 'push-patch-glow', mode: 'auto' };
  const mailCount = () => lambdaSend.mock.calls.length;
  const nothingWritten = () => {
    expect(ddb.send).not.toHaveBeenCalled();
    expect(h.sendOrder).not.toHaveBeenCalled();
    expect(h.claim).not.toHaveBeenCalled();
    expect(h.failed).not.toHaveBeenCalled();
    expect(mailCount()).toBe(0);
  };
  it.each(['subscription_create', 'manual', undefined])('invoice.paid with kind approval-charge and billing_reason %s is ignored', async (br) => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: br, subscription_details: { metadata: acMeta } }));
    nothingWritten();
  });
  it('invoice.payment_failed with kind approval-charge (not a renewal) is ignored: no writes, no email', async () => {
    await handleRefillInvoice(deps(), 'invoice.payment_failed', invoice({ billing_reason: 'manual', amount_paid: 0, attempt_count: 1, subscription_details: undefined, metadata: { kind: 'approval-charge' } }));
    nothingWritten();
  });
  it('kind read from parent.subscription_details.metadata is ignored too', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: 'subscription_create', subscription_details: undefined, parent: { subscription_details: { metadata: acMeta } } }));
    nothingWritten();
  });
  it('a subscription_cycle renewal of an approval-charge subscription reaches the refill logic', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ billing_reason: 'subscription_cycle', subscription_details: { metadata: acMeta } }));
    expect(h.claim).toHaveBeenCalledWith('c1', 'pp-cs_1', expect.any(Date));
    expect(h.sendOrder).toHaveBeenCalledTimes(1);
  });
});

describe('ambassador credit on refills', () => {
  const AMB = (o: any = {}, m: any = {}) => ({ code: 'AMB1', active: true, ...o, metadata: { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', email: 'amb@x.com', ...m } });
  // Exactly what lambdas/push-patch-refill/src/checkout.ts writes for an on-demand GLP patient (asserted in its handler.test.ts).
  const page = (mode: 'one' | 'auto') => ({ kind: 'push-patch-refill', contactId: 'c1', encounterId: 'g1-1', skuIds: 'glp1-reta', partnerRef: 'AMB1', changeAnswer: 'no', mode, fulfillment: 'manual', product: 'glp1-reta' });
  const box = (o: any = {}) => ({ id: 'cs_7', mode: 'payment', payment_status: 'paid', amount_total: 39500, currency: 'usd', customer: 'cus_1', payment_intent: 'pi_7', customer_details: { email: 'p@example.com' }, metadata: page('one'), ...o });
  const cycle = (o: any = {}, m: any = {}) => invoice({ amount_paid: 39500, subscription_details: { metadata: { ...page('auto'), ...m } }, ...o });
  const row = (id = 'in_1') => puts.find((p) => p.table === 'Orders' && p.item.orderId === id)!.item;
  beforeEach(() => {
    promoList.mockResolvedValue({ data: [AMB()] });
    h.getAuth.mockResolvedValue({ auth: auth({ sku: 'glp1-reta', product: 'glp1-reta', fulfillment: 'manual', intervalDays: 28, partnerRef: 'AMB1' }), encounter: { lane: 'glp1', shipTo: SHIP } });
  });

  it('one-box refill from the refill page: $50', async () => {
    await handleRefillSession(deps(), box());
    expect(row('cs_7')).toMatchObject({ partnerRef: 'AMB1', partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('a patient who switches to auto-ship on the refill page: $50 on the first box and on every renewal', async () => {
    await handleRefillSession(deps(), box({ mode: 'subscription', subscription: 'sub_1', metadata: page('auto') })); // checkout: no row
    expect(puts.filter((p) => p.table === 'Orders')).toHaveLength(0);
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_a', billing_reason: 'subscription_create' }));
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_b' }));
    for (const id of ['in_a', 'in_b']) expect(row(id)).toMatchObject({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('renewal of an approval-charge subscription: $50', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({}, { kind: 'approval-charge', lane: 'glp1' }));
    expect(row()).toMatchObject({ partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('renewal of a Push Patch auto-ship (charge on approval): Genesis lane, the paid $550, ambassador $100, first invoice ignored', async () => {
    const meta = { kind: 'approval-charge', lane: 'push-patch', contactId: 'c1', encounterId: 'pp-cs_1', skuIds: 'push-patch-glow', partnerRef: 'AMB1' }; // what charge.ts writes: no fulfillment/product
    h.getAuth.mockResolvedValue({ auth: auth({ sku: 'push-patch-glow', mode: 'auto', subscriptionId: 'sub_1', partnerRef: 'AMB1' }), encounter: { lane: 'push-patch', shipTo: SHIP } });
    const before = puts.length;
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ id: 'in_first', billing_reason: 'subscription_create', amount_paid: 55000, subscription_details: { metadata: meta } }));
    expect(puts.length).toBe(before); expect(h.sendOrder).not.toHaveBeenCalled(); // set one is fulfilled by the approval, not by its invoice
    await handleRefillInvoice(deps(), 'invoice.paid', invoice({ id: 'in_r1', billing_reason: 'subscription_cycle', amount_paid: 55000, subscription_details: { metadata: meta } }));
    expect(row('in_r1')).toMatchObject({ amountUSD: 550, partnerCode: 'AMB1', partnerCommissionUSD: 100, refill: true });
    expect(h.sendOrder).toHaveBeenCalledTimes(1); // Genesis, not the manual pharmacy lane
    expect(h.claim).toHaveBeenCalledTimes(1);
  });
  it('checkout metadata without a ref falls back to the ref on the refill authorization', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({}, { partnerRef: undefined }));
    expect(row()).toMatchObject({ partnerRef: 'AMB1', partnerCode: 'AMB1', partnerCommissionUSD: 50 });
  });
  it('patch refill $100; HERITAGE GLP refill $0; inactive code $0; own order $0', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_p' }, { skuIds: 'push-patch-glow' }));
    promoList.mockResolvedValue({ data: [{ code: 'HERITAGE', active: true, metadata: { partner: 'true', commission: '200', clientDiscount: '0' } }] });
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_h' }, { partnerRef: 'HERITAGE' }));
    promoList.mockResolvedValue({ data: [AMB({ active: false })] });
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_off' }));
    promoList.mockResolvedValue({ data: [AMB({}, { email: 'P@Example.com' })] });
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_own' }));
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({ id: 'in_own2', customer_email: null })); // email read from the Contact
    expect(['in_p', 'in_h', 'in_off', 'in_own', 'in_own2'].map((id) => [row(id).partnerCode, row(id).partnerCommissionUSD])).toEqual([['AMB1', 100], ['HERITAGE', 0], ['AMB1', 0], ['AMB1', 0], ['AMB1', 0]]);
  });
  it('a Stripe lookup failure still fulfils, and flags the row', async () => {
    promoList.mockRejectedValue(new Error('down'));
    await handleRefillSession(deps(), box());
    expect(h.claim).toHaveBeenCalledTimes(1);
    expect(row('cs_7')).toMatchObject({ partnerRef: 'AMB1', partnerCreditPending: true });
    expect(row('cs_7')).not.toHaveProperty('partnerCode');
  });
  it('a replayed event writes one row and one commission', async () => {
    await handleRefillInvoice(deps(), 'invoice.paid', cycle());
    await handleRefillInvoice(deps(), 'invoice.paid', cycle());
    expect(puts.filter((p) => p.table === 'Orders')).toHaveLength(1);
  });
  it('no ref anywhere: no partner fields and no Stripe lookup', async () => {
    h.getAuth.mockResolvedValue({ auth: auth(), encounter: { shipTo: SHIP } });
    await handleRefillInvoice(deps(), 'invoice.paid', cycle({}, { partnerRef: undefined }));
    expect(Object.keys(row()).filter((k) => k.startsWith('partner'))).toEqual([]);
    expect(promoList).not.toHaveBeenCalled();
  });
});
