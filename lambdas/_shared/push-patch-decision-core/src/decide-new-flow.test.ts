// Charge-on-approval decisions (encounter.paymentFlow === 'charge-on-approval'). Collaborators are mocked.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const ddbSend = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSend(...a) }) },
  GetCommand: class { __t = 'Get'; constructor(public input: any) {} },
  UpdateCommand: class { __t = 'Update'; constructor(public input: any) {} },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
const retrieve = vi.fn(); const subCancel = vi.fn(); const getStripeClient = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: (...a: any[]) => getStripeClient(...a) }));
const pickProvider = vi.fn();
vi.mock('./signing-provider', () => ({ pickProvider: (...a: any[]) => pickProvider(...a) }));
const chargeApprovedOrder = vi.fn(); const recordSale = vi.fn(); const buildCardUpdateUrl = vi.fn();
vi.mock('./charge', () => ({ chargeApprovedOrder: (...a: any[]) => chargeApprovedOrder(...a) }));
vi.mock('./record-sale', () => ({ recordSale: (...a: any[]) => recordSale(...a) }));
vi.mock('./card-update-link', () => ({ buildCardUpdateUrl: (...a: any[]) => buildCardUpdateUrl(...a) }));
const fulfillPushPatch = vi.fn(); const fulfillGlp1 = vi.fn(); const grantRefills = vi.fn();
vi.mock('./fulfill', () => ({ fulfillPushPatch: (...a: any[]) => fulfillPushPatch(...a), fulfillGlp1: (...a: any[]) => fulfillGlp1(...a), stampGenesisSent: vi.fn() }));
vi.mock('./refill-auth', async (orig) => ({ ...(await orig<any>()), grantRefills: (...a: any[]) => grantRefills(...a) }));
const m = vi.hoisted(() => ({ sendApprovedCharged: vi.fn(), sendDeclinedNothingCharged: vi.fn(), sendCardFailed: vi.fn(), sendDeclined: vi.fn(), sendGlp1Declined: vi.fn() }));
vi.mock('./emails', () => m);

import { decide } from './decide';
import { settleApprovedCharge, handleChargeFailure } from './decide-new-flow';

const ARGS = { contactId: 'c1', encounterId: 'pp-cs_1', decidedBy: 'admin:tj' };
const quote = (o: any = {}) => ({ lane: 'push-patch', skuId: 'push-patch-bpc-nad-ghk', amountCents: 45000, autoShip: false, ...o });
const encOf = (o: any = {}) => ({ lane: 'push-patch', state: 'sent-to-provider', sku: 'push-patch-bpc-nad-ghk', sessionId: 'cs_1', paymentFlow: 'charge-on-approval', stripeMode: 'test', quote: quote(), ...o });
let claimed: boolean;
const seed = (enc: any, reject = false) => ddbSend.mockImplementation(async (cmd: any) => {
  if (cmd.__t === 'Get') return { Item: cmd.input.Key.sk === 'record' ? { demographics: { firstName: 'Jane', email: 'j@example.com' } } : { ...enc, state: claimed ? 'script-written' : enc.state } };
  if (reject) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
  claimed = true; return {};
});
const updates = () => ddbSend.mock.calls.map((c) => c[0]).filter((c) => c.__t === 'Update').map((c) => c.input);

beforeEach(() => {
  vi.clearAllMocks(); claimed = false;
  getStripeClient.mockResolvedValue({ checkout: { sessions: { retrieve } }, subscriptions: { cancel: subCancel }, promotionCodes: { retrieve: vi.fn() } });
  retrieve.mockResolvedValue({ mode: 'setup', metadata: { partnerRef: 'ACME' } });
  pickProvider.mockResolvedValue({ id: 'molina', name: 'Oscar Molina' });
  chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 40000, invoiceId: 'in_1' });
  recordSale.mockResolvedValue({ newOrder: true });
  buildCardUpdateUrl.mockResolvedValue('https://u.example/?t=abc');
  fulfillPushPatch.mockReturnValue([Promise.resolve()]); fulfillGlp1.mockReturnValue([Promise.resolve()]);
  grantRefills.mockResolvedValue(undefined);
  for (const f of Object.values(m)) f.mockResolvedValue(undefined);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('new flow: approve', () => {
  it('claims script-written, charges, records the sale, grants refills, fulfils, emails the amount', async () => {
    seed(encOf());
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'paid' });
    expect(getStripeClient).toHaveBeenCalledWith({ modeOverride: 'test' });
    expect(updates()[0].ExpressionAttributeValues).toMatchObject({ ':from': 'sent-to-provider', ':to': 'script-written', ':decidedBy': 'admin:tj', ':signedByProviderId': 'molina' });
    expect(chargeApprovedOrder).toHaveBeenCalledWith({ contactId: 'c1', encounterId: 'pp-cs_1' });
    expect(recordSale).toHaveBeenCalledWith(expect.objectContaining({ contactId: 'c1', encounterId: 'pp-cs_1', email: 'j@example.com', firstName: 'Jane', charge: expect.objectContaining({ amountCents: 40000, invoiceId: 'in_1' }) }));
    expect(recordSale.mock.invocationCallOrder[0]).toBeLessThan(fulfillPushPatch.mock.invocationCallOrder[0]);
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ refillsAuthorized: 8, partnerRef: 'ACME', mode: 'on-demand' });
    expect(fulfillPushPatch).toHaveBeenCalledWith(expect.objectContaining({ granted: true }));
    expect(m.sendApprovedCharged).toHaveBeenCalledWith('j@example.com', 'Jane', 'push-patch-bpc-nad-ghk', 40000, expect.objectContaining({ autoShip: false }));
    expect(m.sendCardFailed).not.toHaveBeenCalled();
  });

  it('GLP-1 auto-ship: refills are auto with the charge subscriptionId; autoShip derives from the quote', async () => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema', quote: quote({ lane: 'glp1', skuId: 'glp1-sema', autoShip: true }) }));
    chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 37500, invoiceId: 'in_2', subscriptionId: 'sub_9' });
    expect(await decide({ ...ARGS, action: 'approve', dose: '0.25 mg' })).toMatchObject({ kind: 'approved', charge: 'paid' });
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ mode: 'auto', subscriptionId: 'sub_9' });
    const ctx = fulfillGlp1.mock.calls[0][0];
    expect(ctx.session.metadata.autoShip).toBe('true');
    expect(ctx.dose).toBe('0.25 mg');
    expect(m.sendApprovedCharged).toHaveBeenCalledWith('j@example.com', 'Jane', 'glp1-sema', 37500, expect.objectContaining({ autoShip: true }));
  });

  it('GLP-1 without a dose: dose-required, no claim, no charge', async () => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema' }));
    expect((await decide({ ...ARGS, action: 'approve' })).kind).toBe('dose-required');
    expect(updates()).toHaveLength(0); expect(chargeApprovedOrder).not.toHaveBeenCalled();
  });

  it('card failed: no fulfil, no refills, no recordSale, card-failed email with the update link', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'failed', reason: 'card_declined', message: 'x' });
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'failed' });
    expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(grantRefills).not.toHaveBeenCalled(); expect(recordSale).not.toHaveBeenCalled();
    expect(updates().some((u) => /genesisOrderSentAt/.test(u.UpdateExpression))).toBe(false);
    expect(buildCardUpdateUrl).toHaveBeenCalledWith('c1', 'pp-cs_1', expect.any(Number));
    expect(m.sendCardFailed).toHaveBeenCalledWith('j@example.com', 'Jane', 'push-patch-bpc-nad-ghk', 45000, 'https://u.example/?t=abc');
    expect(m.sendApprovedCharged).not.toHaveBeenCalled();
  });

  it('card failed and the update link cannot be built: approval stands, loud log, no email', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'failed', reason: 'card_declined', message: 'x' });
    buildCardUpdateUrl.mockRejectedValue(new Error('CARD_UPDATE_BASE_URL unset'));
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: false, charge: 'failed' });
    expect(m.sendCardFailed).not.toHaveBeenCalled(); expect(console.error).toHaveBeenCalled();
  });

  it('overquote: nothing charged, no customer card email, no fulfil, logged loudly', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'overquote', totalCents: 99000 });
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'overquote' });
    expect(m.sendCardFailed).not.toHaveBeenCalled(); expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(recordSale).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });

  it('already (double click / second admin): already-decided, nothing else', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'already', chargeStatus: 'charging' });
    expect((await decide({ ...ARGS, action: 'approve' })).kind).toBe('already-decided');
    expect(recordSale).not.toHaveBeenCalled(); expect(fulfillPushPatch).not.toHaveBeenCalled();
  });

  it('lost claim: already-decided, no charge', async () => {
    seed(encOf(), true);
    expect((await decide({ ...ARGS, action: 'approve' })).kind).toBe('already-decided');
    expect(chargeApprovedOrder).not.toHaveBeenCalled();
  });

  it('a recordSale failure never blocks fulfilment', async () => {
    seed(encOf());
    recordSale.mockRejectedValue(new Error('boom'));
    expect(await decide({ ...ARGS, action: 'approve' })).toMatchObject({ kind: 'approved', charge: 'paid' });
    expect(fulfillPushPatch).toHaveBeenCalled();
  });
});

describe('settleApprovedCharge / handleChargeFailure (reused by retry + reconcile)', () => {
  const paid = { amountCents: 40000, invoiceId: 'in_1' };
  it('second pass after fulfilment: records sale (idempotent) but no fulfil, no email, no new grant', async () => {
    seed(encOf({ state: 'script-written', genesisOrderSentAt: 'x', refillAuth: { a: 1 }, signedByName: 'Oscar Molina' }));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toBe(true);
    expect(recordSale).toHaveBeenCalledTimes(1);
    expect(grantRefills).not.toHaveBeenCalled(); expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(m.sendApprovedCharged).not.toHaveBeenCalled();
  });
  it('first pass from a retry: fulfils, grants with the stored provider, emails the amount', async () => {
    seed(encOf({ state: 'script-written', signedByName: 'Oscar Molina', signedByProviderId: 'molina' }));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toBe(true);
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ authorizedBy: 'Oscar Molina', signedByProviderId: 'molina' });
    expect(fulfillPushPatch).toHaveBeenCalled(); expect(m.sendApprovedCharged).toHaveBeenCalledTimes(1);
  });
  it('handleChargeFailure emails the update link; false when the link fails', async () => {
    seed(encOf());
    expect(await handleChargeFailure({ contactId: 'c1', encounterId: 'pp-cs_1', reason: 'card_declined' })).toBe(true);
    expect(m.sendCardFailed).toHaveBeenCalled();
    buildCardUpdateUrl.mockRejectedValue(new Error('x'));
    expect(await handleChargeFailure({ contactId: 'c1', encounterId: 'pp-cs_1' })).toBe(false);
  });
});

describe('new flow: decline', () => {
  it.each([['push-patch', 'sendDeclinedNothingCharged'], ['glp1', 'sendDeclinedNothingCharged']])('%s: declined, not-charged, no refund fields, no Stripe, one email', async (lane, fn) => {
    seed(encOf({ lane }));
    expect(await decide({ ...ARGS, action: 'decline' })).toEqual({ kind: 'declined', mailOk: true });
    const u = updates()[0];
    expect(u.ExpressionAttributeValues).toMatchObject({ ':to': 'declined', ':chargeStatus': 'not-charged', ':decidedBy': 'admin:tj' });
    expect(u.UpdateExpression).not.toMatch(/refund/i);
    expect(getStripeClient).not.toHaveBeenCalled(); expect(chargeApprovedOrder).not.toHaveBeenCalled();
    expect((m as any)[fn]).toHaveBeenCalledWith('j@example.com', 'Jane', 'push-patch-bpc-nad-ghk');
    expect(m.sendDeclined).not.toHaveBeenCalled(); expect(m.sendGlp1Declined).not.toHaveBeenCalled();
  });
});

describe('legacy encounter (no paymentFlow)', () => {
  it('decline still queues the refund and uses the legacy email', async () => {
    seed(encOf({ paymentFlow: undefined, quote: undefined }));
    expect(await decide({ ...ARGS, action: 'decline' })).toEqual({ kind: 'declined', mailOk: true });
    expect(updates()[0].ExpressionAttributeValues).toMatchObject({ ':refundStatus': 'pending' });
    expect(m.sendDeclined).toHaveBeenCalled(); expect(chargeApprovedOrder).not.toHaveBeenCalled();
  });
});
