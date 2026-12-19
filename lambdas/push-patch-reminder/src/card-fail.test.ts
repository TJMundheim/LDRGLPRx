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

let existing: ReturnType<typeof vi.fn>, ddbSend: ReturnType<typeof vi.fn>, d: CardFailDeps, stripe: any;
const updates = (all = false) => ddbSend.mock.calls.map((c) => c[0]).filter((c) => c.constructor.name === 'UpdateCommand').map((c) => c.input).filter((i) => all || !String(i.UpdateExpression).startsWith('ADD sweepFailCount'));

function setup(rows: any[], opts: { updateErr?: (i: any) => unknown } = {}) {
  ddbSend = vi.fn(async (c: any) => {
    const n = c.constructor.name;
    if (n === 'ScanCommand') return { Items: rows };
    if (n === 'GetCommand') return { Item: { demographics: { email: 'p@example.com', firstName: 'Sam' } } };
    const err = opts.updateErr?.(c.input);
    if (err) throw err;
    return {};
  });
  stripe = { invoices: { retrieve: vi.fn(), voidInvoice: vi.fn(async () => ({})), del: vi.fn(async () => ({})) }, subscriptions: { cancel: vi.fn(async () => ({})) } };
  existing = vi.fn(async () => ({ state: 'none' }));
  d = {
    ddb: { send: ddbSend }, now: () => NOW, stripeFor: vi.fn(async () => stripe),
    buildUrl: vi.fn(async () => 'https://card.example/?t=tok'),
    sendReminder: vi.fn(async () => {}), sendClosed: vi.fn(async () => {}),
    settle: vi.fn(async () => ({ mailOk: true, fulfilled: true })) as any, handleFailure: vi.fn(async () => true),
    findExisting: existing as any, alert: vi.fn(async () => {}),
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
  it.each(['closed', 'not-charged'])('skips %s', async (s) => {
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
    setup([stuck({ updatedAt: ago(10 * MIN) })]);
    await sweepCardFail(d);
    expect(existing).not.toHaveBeenCalled();
    expect(updates()).toHaveLength(0);
  });
  it('paid -> paid + settle, using the full encounter incl. sk', async () => {
    setup([stuck({ stripeMode: 'test' })]);
    existing.mockResolvedValue({ state: 'paid', amountCents: 24900, invoiceId: 'in_1' });
    const r = await sweepCardFail(d);
    expect(d.stripeFor).toHaveBeenCalledWith('test');
    expect(existing.mock.calls[0][1].sk).toBe('encounter#e1');
    const u = updates()[0];
    expect(u.ExpressionAttributeValues[':paid']).toBe('paid');
    expect(u.ConditionExpression).toContain('chargeStatus');
    expect(d.settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { kind: 'paid', amountCents: 24900, invoiceId: 'in_1' } });
    expect(r.reconciledPaid).toBe(1);
  });
  it('subscription paid carries subscriptionId', async () => {
    setup([stuck()]);
    existing.mockResolvedValue({ state: 'paid', amountCents: 37500, invoiceId: 'in_9', subscriptionId: 'sub_1' });
    await sweepCardFail(d);
    expect(d.settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { kind: 'paid', amountCents: 37500, invoiceId: 'in_9', subscriptionId: 'sub_1' } });
  });
  it('unpaid with a card decline -> failed + card email', async () => {
    setup([stuck()]);
    existing.mockResolvedValue({ state: 'payable', invoiceId: 'in_1', draft: false, totalCents: 24900 });
    stripe.invoices.retrieve.mockResolvedValue({ payment_intent: { last_payment_error: { type: 'card_error' } } });
    const r = await sweepCardFail(d);
    expect(updates()[0].ExpressionAttributeValues[':failed']).toBe('failed');
    expect(d.handleFailure).toHaveBeenCalled();
    expect(r.reconciledFailed).toBe(1);
  });
  it('unpaid without a card decline -> needs-review + TJ alert, no patient email', async () => {
    setup([stuck()]);
    existing.mockResolvedValue({ state: 'payable', invoiceId: 'in_1', draft: true, totalCents: 24900 });
    stripe.invoices.retrieve.mockResolvedValue({ payment_intent: null });
    await sweepCardFail(d);
    expect(updates()[0].ExpressionAttributeValues[':nr']).toBe('needs-review');
    expect(d.alert).toHaveBeenCalledTimes(1);
    expect(d.handleFailure).not.toHaveBeenCalled();
    expect(d.settle).not.toHaveBeenCalled();
  });
  it('nothing in Stripe -> needs-review + one TJ alert, no patient email', async () => {
    setup([stuck()]);
    await sweepCardFail(d);
    const u = updates()[0];
    expect(u.ExpressionAttributeValues[':nr']).toBe('needs-review');
    expect(u.ExpressionAttributeValues[':why']).toBe('no-stripe-charge-found');
    expect(d.alert).toHaveBeenCalledTimes(1);
    expect(d.handleFailure).not.toHaveBeenCalled();
  });
  it('needs-review alert failure puts it back to charging and counts a failure', async () => {
    setup([stuck()]);
    (d.alert as any).mockRejectedValue(new Error('ses'));
    const r = await sweepCardFail(d);
    expect(r.failed).toBe(1);
    expect(updates().some((u) => u.ExpressionAttributeValues?.[':charging'] === 'charging' && u.ExpressionAttributeValues?.[':seen'] === stuck().updatedAt)).toBe(true);
  });
  it('paid reconcile saves invoice and subscription ids', async () => {
    setup([stuck()]);
    existing.mockResolvedValue({ state: 'paid', amountCents: 100, invoiceId: 'in_2', subscriptionId: 'sub_2' });
    await sweepCardFail(d);
    const u = updates()[0];
    expect(u.UpdateExpression).toContain('chargeInvoiceId = :inv'); expect(u.UpdateExpression).toContain('chargeSubscriptionId = :sub');
    expect(u.ExpressionAttributeValues[':inv']).toBe('in_2'); expect(u.ExpressionAttributeValues[':sub']).toBe('sub_2');
  });
  it('lost conditional update does nothing further', async () => {
    setup([stuck()], { updateErr: () => ccf });
    existing.mockResolvedValue({ state: 'paid', amountCents: 100 });
    await sweepCardFail(d);
    expect(d.settle).not.toHaveBeenCalled();
  });
  it('Stripe read error leaves it charging', async () => {
    setup([stuck()]);
    existing.mockRejectedValue(new Error('net'));
    const r = await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
    expect(r.failed).toBe(1);
  });
});

describe('close at day 7 checks Stripe first', () => {
  const old = () => ({ ...base, chargeStatus: 'failed', chargeFailedAt: ago(8 * DAY) });
  it('paid in Stripe -> settle, not closed', async () => {
    setup([old()]);
    existing.mockResolvedValue({ state: 'paid', amountCents: 24900, invoiceId: 'in_1' });
    await sweepCardFail(d);
    expect(updates()[0].ExpressionAttributeValues[':paid']).toBe('paid');
    expect(d.settle).toHaveBeenCalled();
    expect(d.sendClosed).not.toHaveBeenCalled();
  });
  it('paid at close saves the ids', async () => {
    setup([old()]);
    existing.mockResolvedValue({ state: 'paid', amountCents: 24900, invoiceId: 'in_1', subscriptionId: 'sub_1' });
    await sweepCardFail(d);
    expect(updates()[0].ExpressionAttributeValues[':inv']).toBe('in_1');
    expect(updates()[0].ExpressionAttributeValues[':sub']).toBe('sub_1');
  });
  it('open invoice is voided before closing', async () => {
    setup([old()]);
    existing.mockResolvedValue({ state: 'payable', invoiceId: 'in_1', draft: false, totalCents: 24900 });
    await sweepCardFail(d);
    expect(stripe.invoices.voidInvoice).toHaveBeenCalledWith('in_1');
    expect(updates()[0].ExpressionAttributeValues[':closed']).toBe('closed');
  });
  it('draft invoice is deleted; incomplete subscription is cancelled', async () => {
    setup([old()]);
    existing.mockResolvedValue({ state: 'payable', invoiceId: 'in_d', draft: true, totalCents: 1, subscriptionId: 'sub_9' });
    await sweepCardFail(d);
    expect(stripe.invoices.del).toHaveBeenCalledWith('in_d');
    expect(stripe.invoices.voidInvoice).not.toHaveBeenCalled();
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_9');
  });
  it('a Stripe void error leaves it failed (no closed update, no email)', async () => {
    setup([old()]);
    existing.mockResolvedValue({ state: 'payable', invoiceId: 'in_1', draft: false, totalCents: 1 });
    stripe.invoices.voidInvoice.mockRejectedValue(new Error('stripe'));
    await sweepCardFail(d);
    expect(updates().some((u) => u.ExpressionAttributeValues?.[':closed'])).toBe(false);
    expect(d.sendClosed).not.toHaveBeenCalled();
  });
  it('Stripe lookup error does not close', async () => {
    setup([old()]);
    existing.mockRejectedValue(new Error('net'));
    await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
  });
});

describe('needs-review is never touched; scan excludes it', () => {
  it('skips needs-review rows', async () => {
    setup([{ ...base, chargeStatus: 'needs-review', chargeFailedAt: ago(9 * DAY) }]);
    await sweepCardFail(d);
    expect(updates()).toHaveLength(0);
    expect(ddbSend.mock.calls[0][0].input.FilterExpression).not.toContain('needs-review');
  });
});

describe('paid but unfulfilled', () => {
  const paid = (o: any = {}) => ({ ...base, chargeStatus: 'paid', chargedAt: ago(31 * MIN), chargedCents: 24900, chargeInvoiceId: 'in_1', ...o });
  it('under 30 minutes: leave it', async () => {
    setup([paid({ chargedAt: ago(10 * MIN) })]);
    await sweepCardFail(d);
    expect(d.settle).not.toHaveBeenCalled();
  });
  it('re-settles; fulfilled -> no alert', async () => {
    setup([paid()]);
    const r = await sweepCardFail(d);
    expect(d.settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { amountCents: 24900, invoiceId: 'in_1' } });
    expect(d.alert).not.toHaveBeenCalled();
    expect(r.settled).toBe(1);
  });
  it('still unfulfilled: a stack alert lists product, box 1, contents and dose; a plain order alert is unchanged', async () => {
    for (const [o, has] of [[{ sku: 'glp1-sema-super', dose: '0.5 mg weekly + tesamorelin 2 mg nightly' }, true], [{ sku: 'glp1-sema', dose: '0.5 mg' }, false]] as const) {
      setup([paid(o)]); (d.settle as any).mockResolvedValue({ mailOk: true, fulfilled: false }); await sweepCardFail(d);
      const text = (d.alert as any).mock.calls[0][1];
      if (!has) { expect(text).toBe('A paid order is still not fulfilled after a retry.\n\nContact: c1\nEncounter: e1'); continue; }
      for (const x of ['Super Stack with GLP-1', 'Box 1 contents:', 'Metabolic Push Patch set: may not have been sent', 'Dose on file: 0.5 mg weekly + tesamorelin 2 mg nightly']) expect(text).toContain(x);
    }
    expect(ddbSend.mock.calls[0][0].input.ProjectionExpression).toMatch(/\bdose\b/);
  });
  it('still unfulfilled -> alerts once and stamps settleAlertedAt', async () => {
    setup([paid()]);
    (d.settle as any).mockResolvedValue({ mailOk: true, fulfilled: false });
    await sweepCardFail(d);
    expect(updates()[0].UpdateExpression).toContain('settleAlertedAt');
    expect(d.alert).toHaveBeenCalledTimes(1);
  });
  it('already alerted -> not retried', async () => {
    setup([paid({ settleAlertedAt: ago(MIN) })]);
    await sweepCardFail(d);
    expect(d.settle).not.toHaveBeenCalled();
  });
  it('lost stamp race -> no second alert', async () => {
    setup([paid()], { updateErr: () => ccf });
    (d.settle as any).mockResolvedValue({ mailOk: false, fulfilled: false });
    await sweepCardFail(d);
    expect(d.alert).not.toHaveBeenCalled();
  });
});

describe('approved but never charged', () => {
  const stuckA = (o: any = {}) => ({ ...base, chargeStatus: 'awaiting-approval', state: 'script-written', decidedAt: ago(16 * MIN), ...o });
  it('alerts once, stamps chargeStuckAlertedAt, never charges', async () => {
    setup([stuckA()]);
    await sweepCardFail(d);
    expect(updates()[0].UpdateExpression).toContain('chargeStuckAlertedAt');
    expect(d.alert).toHaveBeenCalledTimes(1);
  });
  it('under 15 minutes or already alerted: nothing', async () => {
    setup([stuckA({ decidedAt: ago(5 * MIN) }), stuckA({ contactId: 'c2', chargeStuckAlertedAt: ago(MIN) })]);
    await sweepCardFail(d);
    expect(d.alert).not.toHaveBeenCalled();
  });
});

describe('silent retries become alerts', () => {
  const paid = (o: any = {}) => ({ ...base, chargeStatus: 'paid', chargedAt: ago(31 * MIN), chargedCents: 24900, ...o });
  it('settle throwing increments sweepFailCount; below 4 no alert', async () => {
    setup([paid()]);
    (d.settle as any).mockRejectedValue(new Error('boom'));
    const send = ddbSend.getMockImplementation()!;
    ddbSend.mockImplementation(async (c: any) => (String(c.input?.UpdateExpression).startsWith('ADD sweepFailCount') ? { Attributes: { sweepFailCount: 3 } } : send(c)));
    await sweepCardFail(d);
    expect(updates(true).some((u) => String(u.UpdateExpression).startsWith('ADD sweepFailCount'))).toBe(true);
    expect(d.alert).not.toHaveBeenCalled();
  });
  it('reaching 4 alerts TJ once and stamps sweepFailAlertedAt', async () => {
    setup([paid()]);
    (d.settle as any).mockRejectedValue(new Error('boom'));
    const send = ddbSend.getMockImplementation()!;
    ddbSend.mockImplementation(async (c: any) => (String(c.input?.UpdateExpression).startsWith('ADD sweepFailCount') ? { Attributes: { sweepFailCount: 4 } } : send(c)));
    await sweepCardFail(d);
    expect(d.alert).toHaveBeenCalledTimes(1);
    expect(updates().some((u) => String(u.UpdateExpression).includes('sweepFailAlertedAt'))).toBe(true);
  });
  it('an alert send failure removes the stamp (not swallowed)', async () => {
    setup([paid()]);
    (d.settle as any).mockResolvedValue({ mailOk: true, fulfilled: false });
    (d.alert as any).mockRejectedValue(new Error('ses'));
    const r = await sweepCardFail(d);
    expect(r.failed).toBe(1);
    expect(updates().some((u) => /REMOVE settleAlertedAt/.test(String(u.UpdateExpression)))).toBe(true);
  });
  it('approval-stuck alert failure removes the stamp', async () => {
    setup([{ ...base, chargeStatus: 'awaiting-approval', state: 'script-written', decidedAt: ago(16 * MIN) }]);
    (d.alert as any).mockRejectedValue(new Error('ses'));
    await sweepCardFail(d);
    expect(updates().some((u) => /REMOVE chargeStuckAlertedAt/.test(String(u.UpdateExpression)))).toBe(true);
  });
});
