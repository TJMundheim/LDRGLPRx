import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: vi.fn() }));
vi.mock('@aws-sdk/lib-dynamodb', () => {
  class ScanCommand { constructor(public input: any) {} }
  class GetCommand { constructor(public input: any) {} }
  class UpdateCommand { constructor(public input: any) {} }
  return { ScanCommand, GetCommand, UpdateCommand, QueryCommand: class {}, PutCommand: class {}, TransactWriteCommand: class {}, DynamoDBDocumentClient: { from: () => ({ send: vi.fn() }) } };
});

import { sweepCardFail, type CardFailDeps } from './card-fail';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const DAY = 86_400_000, MIN = 60_000;
const base = { contactId: 'c1', sk: 'encounter#e1', sku: 'push-patch-x', paymentFlow: 'charge-on-approval', quote: { amountCents: 24900 }, stripeMode: 'live' };

let ddbSend: ReturnType<typeof vi.fn>, d: CardFailDeps, stripe: any;
const updates = () => ddbSend.mock.calls.map((c) => c[0]).filter((c) => c.constructor.name === 'UpdateCommand').map((c) => c.input);

function setup(rows: any[], opts: { updateErr?: (i: any) => unknown } = {}) {
  ddbSend = vi.fn(async (c: any) => {
    const n = c.constructor.name;
    if (n === 'ScanCommand') return { Items: rows };
    if (n === 'GetCommand') return { Item: { demographics: { email: 'p@example.com', firstName: 'Sam' } } };
    const err = opts.updateErr?.(c.input);
    if (err) throw err;
    return {};
  });
  stripe = { invoices: { retrieve: vi.fn() }, subscriptions: { retrieve: vi.fn() } };
  d = {
    ddb: { send: ddbSend }, now: () => NOW, stripeFor: vi.fn(async () => stripe),
    buildUrl: vi.fn(async () => 'https://card.example/?t=tok'),
    sendReminder: vi.fn(async () => {}), sendClosed: vi.fn(async () => {}),
    settle: vi.fn(async () => true), handleFailure: vi.fn(async () => true),
  };
}
const ccf = Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('failed-card reminders', () => {
  it('scans only charge-on-approval failed/charging', async () => {
    setup([]);
    await sweepCardFail(d);
    const f = ddbSend.mock.calls[0][0].input.FilterExpression;
    expect(f).toContain('paymentFlow');
    expect(f).toContain('chargeStatus');
  });
  it('day 1 sends reminder with a fresh url and stamps', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(DAY + MIN) }]);
    const r = await sweepCardFail(d);
    expect(d.buildUrl).toHaveBeenCalledWith('c1', 'e1', NOW.getTime());
    expect(d.sendReminder).toHaveBeenCalledWith('p@example.com', 'Sam', 'push-patch-x', 24900, 'https://card.example/?t=tok', 1);
    expect(updates().some((u) => String(u.UpdateExpression).includes('cardFailRemindedDay1At'))).toBe(true);
    expect(r.reminded).toBe(1);
  });
  it('under a day does nothing', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(DAY - MIN) }]);
    await sweepCardFail(d);
    expect(d.sendReminder).not.toHaveBeenCalled();
  });
  it('day 1 already stamped is not re-sent', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(2 * DAY), cardFailRemindedDay1At: ago(DAY) }]);
    await sweepCardFail(d);
    expect(d.sendReminder).not.toHaveBeenCalled();
  });
  it('day 3 sends day-3 reminder', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(3 * DAY + MIN), cardFailRemindedDay1At: ago(2 * DAY) }]);
    await sweepCardFail(d);
    expect(d.sendReminder).toHaveBeenCalledTimes(1);
    expect((d.sendReminder as any).mock.calls[0][5]).toBe(3);
  });
  it('lost conditional stamp means no send', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(2 * DAY) }], { updateErr: () => ccf });
    await sweepCardFail(d);
    expect(d.sendReminder).not.toHaveBeenCalled();
  });
  it('email failure releases the stamp so tomorrow retries', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(2 * DAY) }]);
    (d.sendReminder as any).mockRejectedValue(new Error('smtp'));
    const r = await sweepCardFail(d);
    expect(r.failed).toBe(1);
    const u = updates();
    expect(u[u.length - 1].UpdateExpression).toMatch(/REMOVE.*cardFailRemindedDay1At/);
  });
  it('7 days closes and sends closed, no reminder', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(7 * DAY + MIN) }]);
    const r = await sweepCardFail(d);
    const u = updates()[0];
    expect(u.ExpressionAttributeValues[':closed']).toBe('closed');
    expect(u.ConditionExpression).toContain('chargeStatus');
    expect(d.sendClosed).toHaveBeenCalledWith('p@example.com', 'Sam', 'push-patch-x');
    expect(d.sendReminder).not.toHaveBeenCalled();
    expect(r.closed).toBe(1);
  });
  it('lost close race sends nothing', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(8 * DAY) }], { updateErr: () => ccf });
    await sweepCardFail(d);
    expect(d.sendClosed).not.toHaveBeenCalled();
  });
  it.each(['paid', 'closed', 'not-charged', 'awaiting-approval'])('skips %s', async (s) => {
    setup([{ ...base, chargeStatus: s, chargeFailedAt: ago(9 * DAY) }]);
    await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
  });
  it('skips legacy (non charge-on-approval) encounters', async () => {
    setup([{ ...base, paymentFlow: undefined, chargeStatus: 'failed', chargeFailedAt: ago(9 * DAY) }]);
    await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
  });
  it('one bad encounter does not stop the rest', async () => {
    setup([{ ...base, chargeStatus: 'failed', chargeFailedAt: ago(2 * DAY) }, { ...base, contactId: 'c2', chargeStatus: 'failed', chargeFailedAt: ago(2 * DAY) }]);
    (d.buildUrl as any).mockRejectedValueOnce(new Error('no key'));
    const r = await sweepCardFail(d);
    expect(r.failed).toBe(1);
    expect(r.reminded).toBe(1);
  });
});

describe('stuck charging reconcile', () => {
  const stuck = (o: any = {}) => ({ ...base, chargeStatus: 'charging', updatedAt: ago(16 * MIN), ...o });
  it('ignores charging under 15 minutes', async () => {
    setup([stuck({ updatedAt: ago(10 * MIN), chargeInvoiceId: 'in_1' })]);
    await sweepCardFail(d);
    expect(stripe.invoices.retrieve).not.toHaveBeenCalled();
    expect(updates()).toHaveLength(0);
  });
  it('paid invoice -> paid + settle', async () => {
    setup([stuck({ chargeInvoiceId: 'in_1', stripeMode: 'test' })]);
    stripe.invoices.retrieve.mockResolvedValue({ status: 'paid', amount_paid: 24900, total: 24900 });
    const r = await sweepCardFail(d);
    expect(d.stripeFor).toHaveBeenCalledWith('test');
    const u = updates()[0];
    expect(u.ExpressionAttributeValues[':paid']).toBe('paid');
    expect(u.ConditionExpression).toContain('chargeStatus');
    expect(d.settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { kind: 'paid', amountCents: 24900, invoiceId: 'in_1' } });
    expect(r.reconciledPaid).toBe(1);
  });
  it('open invoice -> failed + handleChargeFailure', async () => {
    setup([stuck({ chargeInvoiceId: 'in_1' })]);
    stripe.invoices.retrieve.mockResolvedValue({ status: 'open' });
    const r = await sweepCardFail(d);
    expect(updates()[0].ExpressionAttributeValues[':failed']).toBe('failed');
    expect(d.handleFailure).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', reason: expect.any(String) });
    expect(d.settle).not.toHaveBeenCalled();
    expect(r.reconciledFailed).toBe(1);
  });
  it('active subscription -> paid + settle with subscriptionId', async () => {
    setup([stuck({ chargeSubscriptionId: 'sub_1' })]);
    stripe.subscriptions.retrieve.mockResolvedValue({ status: 'active', latest_invoice: { id: 'in_9', amount_paid: 37500 } });
    await sweepCardFail(d);
    expect(d.settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { kind: 'paid', amountCents: 37500, invoiceId: 'in_9', subscriptionId: 'sub_1' } });
  });
  it('incomplete subscription -> failed', async () => {
    setup([stuck({ chargeSubscriptionId: 'sub_1' })]);
    stripe.subscriptions.retrieve.mockResolvedValue({ status: 'incomplete' });
    await sweepCardFail(d);
    expect(d.handleFailure).toHaveBeenCalled();
  });
  it('no ids -> failed without calling Stripe', async () => {
    setup([stuck()]);
    await sweepCardFail(d);
    expect(stripe.invoices.retrieve).not.toHaveBeenCalled();
    expect(d.handleFailure).toHaveBeenCalled();
  });
  it('lost conditional update does nothing further', async () => {
    setup([stuck({ chargeInvoiceId: 'in_1' })], { updateErr: () => ccf });
    stripe.invoices.retrieve.mockResolvedValue({ status: 'paid', amount_paid: 100 });
    await sweepCardFail(d);
    expect(d.settle).not.toHaveBeenCalled();
  });
  it('Stripe read error leaves it charging', async () => {
    setup([stuck({ chargeInvoiceId: 'in_1' })]);
    stripe.invoices.retrieve.mockRejectedValue(new Error('net'));
    const r = await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
    expect(r.failed).toBe(1);
  });
});
