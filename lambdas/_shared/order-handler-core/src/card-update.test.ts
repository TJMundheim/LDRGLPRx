import { describe, it, expect, vi, beforeEach } from 'vitest';

const { charge, settle, fail, alert } = vi.hoisted(() => ({ charge: vi.fn(), settle: vi.fn(), fail: vi.fn(), alert: vi.fn() }));
vi.mock('@my4mlife/push-patch-decision-core', () => ({ chargeApprovedOrder: charge, settleApprovedCharge: settle, handleChargeFailure: fail, alertTj: alert }));

import { handleCardUpdate } from './card-update.js';

const session = { id: 'cs_1', mode: 'setup', setup_intent: 'seti_1', metadata: { kind: 'card-update', contactId: 'c1', encounterId: 'e1' } };
const mk = (status = 'failed', extra: Record<string, unknown> = {}) => {
  const ddb = { send: vi.fn(async (cmd: any) => (cmd.input?.UpdateExpression ? {} : { Item: { paymentFlow: 'charge-on-approval', chargeStatus: status, stripeCustomerId: 'cus_1', paymentMethodId: 'pm_old', ...extra } })) };
  const stripe = { setupIntents: { retrieve: vi.fn(async () => ({ payment_method: 'pm_new' })) }, customers: { update: vi.fn(async () => ({})) } };
  return { ddb, stripe };
};
const updates = (ddb: any) => ddb.send.mock.calls.map((c: any) => c[0].input).filter((i: any) => i.UpdateExpression);

beforeEach(() => { vi.clearAllMocks(); settle.mockResolvedValue(true); alert.mockResolvedValue(undefined); fail.mockResolvedValue(true); });

describe('handleCardUpdate', () => {
  it('saves the new card, sets it as default, charges, and settles when paid', async () => {
    const { ddb, stripe } = mk();
    charge.mockResolvedValue({ kind: 'paid', amountCents: 45000, invoiceId: 'in_1' });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('paid');
    expect(stripe.setupIntents.retrieve).toHaveBeenCalledWith('seti_1');
    expect(stripe.customers.update).toHaveBeenCalledWith('cus_1', { invoice_settings: { default_payment_method: 'pm_new' } });
    expect(updates(ddb)[0].ExpressionAttributeValues[':pm']).toBe('pm_new');
    expect(charge).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1' });
    expect(settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { amountCents: 45000, invoiceId: 'in_1' } });
    expect(fail).not.toHaveBeenCalled();
  });
  it('re-sends the update link when the new card also fails', async () => {
    const { ddb, stripe } = mk();
    charge.mockResolvedValue({ kind: 'failed', reason: 'card_declined', message: 'x' });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('failed');
    expect(fail).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', reason: 'card_declined' });
    expect(settle).not.toHaveBeenCalled();
  });
  it('is replay-safe: an encounter that is not failed is left alone', async () => {
    const { ddb, stripe } = mk('paid', { genesisOrderSentAt: 'x' });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(charge).not.toHaveBeenCalled();
    expect(stripe.customers.update).not.toHaveBeenCalled();
    expect(updates(ddb)).toHaveLength(0);
  });
  it('does nothing when the charger reports already', async () => {
    const { ddb, stripe } = mk();
    charge.mockResolvedValue({ kind: 'already', chargeStatus: 'paid' });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(settle).not.toHaveBeenCalled(); expect(fail).not.toHaveBeenCalled();
  });
  it('skips a session with no ids or no payment method', async () => {
    const { ddb, stripe } = mk();
    expect(await handleCardUpdate({ ddb, stripe, session: { ...session, metadata: { kind: 'card-update' } } })).toBe('skipped');
    stripe.setupIntents.retrieve.mockResolvedValueOnce({ payment_method: null as any });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('skipped');
    expect(charge).not.toHaveBeenCalled();
  });
  it.each([['pending', 'pending'], ['needs-review', 'review'], ['overquote', 'review']])('charger %s: nothing more is done', async (kind, out) => {
    const { ddb, stripe } = mk();
    charge.mockResolvedValue({ kind, message: 'm', reason: 'r', totalCents: 1 });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe(out);
    expect(settle).not.toHaveBeenCalled(); expect(fail).not.toHaveBeenCalled();
  });
  it('needs-review encounter is left alone', async () => {
    const { ddb, stripe } = mk('needs-review');
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(charge).not.toHaveBeenCalled();
  });
  it('paid but never fulfilled (settle threw earlier): re-runs settle, does not charge', async () => {
    const { ddb, stripe } = mk('paid', { chargedCents: 45000, chargeInvoiceId: 'in_7', chargedAt: new Date(Date.now() - 5 * 60_000).toISOString() });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('paid');
    expect(settle).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'e1', charge: { amountCents: 45000, invoiceId: 'in_7' } });
    expect(charge).not.toHaveBeenCalled();
  });
  it('paid and fulfilled: nothing', async () => {
    const { ddb, stripe } = mk('paid', { genesisOrderSentAt: 'x' });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(settle).not.toHaveBeenCalled();
  });
  it('paid, unfulfilled, charged under 2 minutes ago: leaves it to the in-flight settle', async () => {
    const { ddb, stripe } = mk('paid', { chargedAt: new Date(Date.now() - 30_000).toISOString() });
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(settle).not.toHaveBeenCalled();
  });
  it.each(['closed', 'needs-review'])('card saved on a %s order: alerts TJ once, charges nothing', async (st) => {
    const { ddb, stripe } = mk(st);
    expect(await handleCardUpdate({ ddb, stripe, session })).toBe('already');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toContain('[ACTION NEEDED] Patient updated their card on a closed/needs-review order');
    expect(alert.mock.calls[0][1]).toContain('c1'); expect(alert.mock.calls[0][1]).toContain('e1'); expect(alert.mock.calls[0][1]).toContain(st);
    expect(charge).not.toHaveBeenCalled();
  });
  it('same session replayed: no second alert', async () => {
    const { ddb, stripe } = mk('closed');
    const orig = ddb.send.getMockImplementation()!;
    ddb.send.mockImplementation(async (c: any) => { if (c.input?.UpdateExpression) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); return orig(c); });
    await handleCardUpdate({ ddb, stripe, session });
    expect(alert).not.toHaveBeenCalled();
  });
  it('failed alert removes the stamp and throws so a retry alerts again', async () => {
    const { ddb, stripe } = mk('closed');
    alert.mockRejectedValue(new Error('ses'));
    await expect(handleCardUpdate({ ddb, stripe, session })).rejects.toThrow('ses');
    expect(updates(ddb).some((u: any) => String(u.UpdateExpression).startsWith('REMOVE'))).toBe(true);
  });
});
