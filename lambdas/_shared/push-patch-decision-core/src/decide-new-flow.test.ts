// Charge-on-approval decisions (encounter.paymentFlow === 'charge-on-approval'). Collaborators are mocked.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const ddbSend = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSend(...a) }) },
  GetCommand: class { __t = 'Get'; constructor(public input: any) {} },
  UpdateCommand: class { __t = 'Update'; constructor(public input: any) {} },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
const retrieve = vi.fn(); const subCancel = vi.fn(); const subUpdate = vi.fn(); const getStripeClient = vi.fn();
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
const m = vi.hoisted(() => ({ sendApprovedCharged: vi.fn(), sendDeclinedNothingCharged: vi.fn(), sendCardFailed: vi.fn(), sendDeclined: vi.fn(), sendGlp1Declined: vi.fn(), alertTj: vi.fn() }));
vi.mock('./emails', () => m);
const sendFreeBookOnce = vi.fn();
vi.mock('./free-book', () => ({ sendFreeBookOnce: (...a: any[]) => sendFreeBookOnce(...a) }));

import { decide } from './decide';
import { settleApprovedCharge, handleChargeFailure } from './decide-new-flow';

const ARGS = { contactId: 'c1', encounterId: 'pp-cs_1', decidedBy: 'admin:tj' };
const quote = (o: any = {}) => ({ lane: 'push-patch', skuId: 'push-patch-bpc-nad-ghk', amountCents: 45000, autoShip: false, ...o });
const encOf = (o: any = {}) => ({ lane: 'push-patch', state: 'sent-to-provider', sku: 'push-patch-bpc-nad-ghk', sessionId: 'cs_1', paymentFlow: 'charge-on-approval', stripeMode: 'test', quote: quote(), ...o });
let claimed: boolean; let stamped: boolean;
const seed = (enc: any, reject = false) => ddbSend.mockImplementation(async (cmd: any) => {
  if (cmd.__t === 'Get') return { Item: cmd.input.Key.sk === 'record' ? { demographics: { firstName: 'Jane', email: 'j@example.com' } } : { ...enc, state: claimed ? 'script-written' : enc.state, ...(stamped ? { genesisOrderSentAt: 'now' } : {}) } };
  if (reject) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
  claimed = true; return {};
});
const updates = () => ddbSend.mock.calls.map((c) => c[0]).filter((c) => c.__t === 'Update').map((c) => c.input);

beforeEach(() => {
  vi.clearAllMocks(); claimed = false; stamped = false;
  getStripeClient.mockResolvedValue({ checkout: { sessions: { retrieve } }, subscriptions: { cancel: subCancel, update: subUpdate }, promotionCodes: { retrieve: vi.fn() } });
  retrieve.mockResolvedValue({ mode: 'setup', metadata: { partnerRef: 'ACME' } });
  pickProvider.mockResolvedValue({ id: 'molina', name: 'Oscar Molina' });
  chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 40000, invoiceId: 'in_1' });
  recordSale.mockResolvedValue({ newOrder: true });
  buildCardUpdateUrl.mockResolvedValue('https://u.example/?t=abc');
  fulfillPushPatch.mockImplementation(() => { stamped = true; return [Promise.resolve()]; }); fulfillGlp1.mockImplementation(() => { stamped = true; return [Promise.resolve()]; });
  grantRefills.mockResolvedValue(undefined);
  for (const f of Object.values(m)) f.mockResolvedValue(undefined);
  sendFreeBookOnce.mockResolvedValue('skipped');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('new flow: patch auto-ship', () => {
  const patchAuto = (o: any = {}) => encOf({ quote: quote({ autoShip: true, intervalDays: 42, listCents: 65000, amountCents: 55000, renewalCents: 55000, offerId: 'patch-autoship-100', ...o }) });
  beforeEach(() => { subUpdate.mockResolvedValue({}); chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 55000, invoiceId: 'in_p', subscriptionId: 'sub_p' }); });
  it('grants auto refills with the subscription id, fulfils once, emails the auto-ship price every 42 days', async () => {
    seed(patchAuto());
    expect(await decide({ ...ARGS, action: 'approve', refills: 3 })).toMatchObject({ kind: 'approved', charge: 'paid' });
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ refillsAuthorized: 3, mode: 'auto', subscriptionId: 'sub_p', sku: 'push-patch-bpc-nad-ghk' });
    expect(grantRefills.mock.calls[0][2].fulfillment).toBeUndefined(); // Genesis, not the manual pharmacy lane
    expect(fulfillPushPatch).toHaveBeenCalledTimes(1);
    expect(m.sendApprovedCharged).toHaveBeenCalledWith('j@example.com', 'Jane', 'push-patch-bpc-nad-ghk', 55000, { autoShip: true, intervalDays: 42, renewalCents: 55000, autoShipPrice: true });
    expect(subUpdate).not.toHaveBeenCalled(); expect(m.alertTj).not.toHaveBeenCalled();
  });
  it('approved with zero refills: the subscription is set to end at period end, never billed for a set that cannot ship', async () => {
    seed(patchAuto());
    await decide({ ...ARGS, action: 'approve', refills: 0 });
    expect(grantRefills).not.toHaveBeenCalled();
    expect(subUpdate).toHaveBeenCalledWith('sub_p', { cancel_at_period_end: true });
    expect(m.sendApprovedCharged.mock.calls[0][4]).toMatchObject({ autoShip: false, singleOrder: true }); // never promises a next order
    expect(m.alertTj).not.toHaveBeenCalled(); // zero refills is the physician's choice
  });
  it('refill grant failure: ended, patient told single order, owner alerted even though ending succeeded', async () => {
    seed(patchAuto()); grantRefills.mockRejectedValue(new Error('no'));
    await decide({ ...ARGS, action: 'approve' });
    expect(subUpdate).toHaveBeenCalledWith('sub_p', { cancel_at_period_end: true });
    expect(m.sendApprovedCharged.mock.calls[0][4]).toMatchObject({ autoShip: false, singleOrder: true });
    expect(m.alertTj).toHaveBeenCalledWith(expect.stringContaining('Auto-ship ended'), expect.stringContaining('auto-ship was ended'), true);
  });
  it('GLP auto-ship gets the same treatment on a failed grant', async () => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema', quote: quote({ lane: 'glp1', skuId: 'glp1-sema', autoShip: true }) }));
    chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 27500, invoiceId: 'in_g', subscriptionId: 'sub_g' }); grantRefills.mockRejectedValue(new Error('no'));
    await decide({ ...ARGS, action: 'approve', dose: '0.25 mg' });
    expect(subUpdate).toHaveBeenCalledWith('sub_g', { cancel_at_period_end: true });
    expect(m.sendApprovedCharged.mock.calls[0][4]).toMatchObject({ autoShip: false, singleOrder: true });
  });
  it('failing to end it alerts the owner', async () => {
    seed(patchAuto()); subUpdate.mockRejectedValue(new Error('stripe')); 
    await decide({ ...ARGS, action: 'approve', refills: 0 });
    expect(m.alertTj).toHaveBeenCalledWith(expect.stringContaining('Auto-ship could not be ended'), expect.any(String), true);
    expect(m.sendApprovedCharged.mock.calls[0][4]).toEqual(expect.objectContaining({ autoShip: false })); // not ended: promise nothing
    expect(m.sendApprovedCharged.mock.calls[0][4].singleOrder).toBeUndefined();
  });
  it('one-set patch orders never touch a subscription', async () => {
    seed(encOf()); await decide({ ...ARGS, action: 'approve', refills: 0 });
    expect(subUpdate).not.toHaveBeenCalled();
  });
});

describe('new flow: approve', () => {
  it('claims script-written, charges, records the sale, grants refills, fulfils, emails the amount', async () => {
    seed(encOf());
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'paid' });
    expect(getStripeClient).toHaveBeenCalledWith({ modeOverride: 'test' });
    expect(updates()[0].ExpressionAttributeValues).toMatchObject({ ':from': 'sent-to-provider', ':to': 'script-written', ':decidedBy': 'admin:tj', ':signedByProviderId': 'molina', ':approvedRefills': 8 });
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

  it.each([['first-order price', 27500, 32500], ['one price', 32500, 32500], ['older saved quote', 37500, 37500]])('the approval email gets the renewal price from the quote: %s', async (_n, amountCents, listCents) => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema', quote: quote({ lane: 'glp1', skuId: 'glp1-sema', autoShip: true, listCents, amountCents }) }));
    chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents, invoiceId: 'in_2', subscriptionId: 'sub_9' });
    await decide({ ...ARGS, action: 'approve', dose: '0.25 mg' });
    expect(m.sendApprovedCharged).toHaveBeenCalledWith('j@example.com', 'Jane', 'glp1-sema', amountCents, { autoShip: true, intervalDays: 28, renewalCents: listCents, autoShipPrice: false });
  });
  it('a $50 auto-ship quote: the email gets its renewal price and says auto-ship price', async () => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema', quote: quote({ lane: 'glp1', skuId: 'glp1-sema', autoShip: true, listCents: 32500, amountCents: 27500, renewalCents: 27500 }) }));
    chargeApprovedOrder.mockResolvedValue({ kind: 'paid', amountCents: 27500, invoiceId: 'in_2', subscriptionId: 'sub_9' });
    await decide({ ...ARGS, action: 'approve', dose: '0.25 mg' });
    expect(m.sendApprovedCharged).toHaveBeenCalledWith('j@example.com', 'Jane', 'glp1-sema', 27500, { autoShip: true, intervalDays: 28, renewalCents: 27500, autoShipPrice: true });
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

  it('recordSale fails twice: one retry, an alert with ids only, and fulfilment continues', async () => {
    seed(encOf({ stripeMode: 'live' }));
    recordSale.mockRejectedValue(new Error('boom'));
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'paid' });
    expect(recordSale).toHaveBeenCalledTimes(2);
    expect(fulfillPushPatch).toHaveBeenCalled(); expect(m.sendApprovedCharged).toHaveBeenCalledTimes(1);
    expect(m.alertTj).toHaveBeenCalledTimes(1);
    const [subject, text, testMode] = m.alertTj.mock.calls[0];
    expect(subject).toMatch(/ACTION NEEDED.*not recorded/);
    for (const id of ['Contact: c1', 'Encounter: pp-cs_1', 'Invoice: in_1', 'record-order --contact c1 --encounter pp-cs_1 --mode live --apply']) expect(text).toContain(id);
    expect(`${subject}${text}`).not.toMatch(/Jane|example\.com/);
    expect(testMode).toBe(false);
  });

  it('recordSale works on the second try: no alert', async () => {
    seed(encOf());
    recordSale.mockRejectedValueOnce(new Error('blip'));
    await decide({ ...ARGS, action: 'approve' });
    expect(recordSale).toHaveBeenCalledTimes(2); expect(recordSale.mock.calls[1]).toEqual(recordSale.mock.calls[0]);
    expect(m.alertTj).not.toHaveBeenCalled();
  });

  it('a failing record alert never blocks fulfilment either', async () => {
    seed(encOf());
    recordSale.mockRejectedValue(new Error('boom')); m.alertTj.mockRejectedValue(new Error('mail down'));
    expect(await decide({ ...ARGS, action: 'approve' })).toMatchObject({ kind: 'approved', charge: 'paid' });
    expect(fulfillPushPatch).toHaveBeenCalled();
  });
});

describe('settleApprovedCharge / handleChargeFailure (reused by retry + reconcile)', () => {
  const paid = { amountCents: 40000, invoiceId: 'in_1' };
  it('second pass after fulfilment: records sale (idempotent) but no fulfil, no email, no new grant', async () => {
    seed(encOf({ state: 'script-written', genesisOrderSentAt: 'x', refillAuth: { a: 1 }, signedByName: 'Oscar Molina' }));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toEqual({ mailOk: true, fulfilled: true });
    expect(recordSale).toHaveBeenCalledTimes(1);
    expect(grantRefills).not.toHaveBeenCalled(); expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(m.sendApprovedCharged).not.toHaveBeenCalled();
  });
  it('first pass from a retry: fulfils, grants with the stored provider, emails the amount', async () => {
    seed(encOf({ state: 'script-written', signedByName: 'Oscar Molina', signedByProviderId: 'molina' }));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toEqual({ mailOk: true, fulfilled: true });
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

describe('reviewer fixes: pending / needs-review / refills / alerts', () => {
  const paid = { amountCents: 40000, invoiceId: 'in_1' };
  it('approval stores the physician-chosen refill count in the approval transition', async () => {
    seed(encOf());
    await decide({ ...ARGS, action: 'approve', refills: 3 });
    expect(updates()[0].ExpressionAttributeValues).toMatchObject({ ':approvedRefills': 3 });
    expect(updates()[0].UpdateExpression).toMatch(/approvedRefills/);
  });
  it('approval with 0 refills stores 0 (not the default)', async () => {
    seed(encOf());
    await decide({ ...ARGS, action: 'approve', refills: 0 });
    expect(updates()[0].ExpressionAttributeValues).toMatchObject({ ':approvedRefills': 0 });
  });
  it('settle without an explicit arg uses enc.approvedRefills (card-update / reconcile path)', async () => {
    seed(encOf({ state: 'script-written', approvedRefills: 3 }));
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid });
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ refillsAuthorized: 3 });
  });
  it('settle with approvedRefills 0 grants nothing', async () => {
    seed(encOf({ state: 'script-written', approvedRefills: 0 }));
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid });
    expect(grantRefills).not.toHaveBeenCalled();
  });
  it('settle: explicit arg beats stored; legacy encounter without the field falls back to 8', async () => {
    seed(encOf({ state: 'script-written', approvedRefills: 3 }));
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid, refills: 5 });
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ refillsAuthorized: 5 });
    grantRefills.mockClear(); stamped = false;
    seed(encOf({ state: 'script-written' }));
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid });
    expect(grantRefills.mock.calls[0][2]).toMatchObject({ refillsAuthorized: 8 });
  });
  it('pending: approval stands, nothing fulfilled, no card email, no alert', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'pending', message: 'timeout' });
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'pending' });
    expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(recordSale).not.toHaveBeenCalled();
    expect(m.sendCardFailed).not.toHaveBeenCalled(); expect(m.sendApprovedCharged).not.toHaveBeenCalled();
  });
  it('needs-review: patient not emailed, nothing fulfilled', async () => {
    seed(encOf());
    chargeApprovedOrder.mockResolvedValue({ kind: 'needs-review', reason: 'stripe-rejected' });
    expect(await decide({ ...ARGS, action: 'approve' })).toEqual({ kind: 'approved', mailOk: true, charge: 'needs-review' });
    expect(m.sendCardFailed).not.toHaveBeenCalled(); expect(m.sendApprovedCharged).not.toHaveBeenCalled(); expect(fulfillPushPatch).not.toHaveBeenCalled();
  });
  it('settle: fulfilment did not complete -> structured result and an ACTION NEEDED alert with ids only', async () => {
    seed(encOf({ state: 'script-written' }));
    fulfillPushPatch.mockReturnValue([Promise.reject(new Error('genesis down'))]);
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toEqual({ mailOk: false, fulfilled: false });
    expect(m.alertTj).toHaveBeenCalledTimes(1);
    const [subject, text, test] = m.alertTj.mock.calls[0];
    expect(subject).toBe('[ACTION NEEDED] Charged order not completed');
    expect(text).toContain('c1'); expect(text).toContain('pp-cs_1'); expect(text).not.toContain('Jane'); expect(text).not.toContain('j@example.com');
    expect(test).toBe(true);
  });
  it('settle: fulfilled but a mail failed -> mailOk false and an alert', async () => {
    seed(encOf({ state: 'script-written' }));
    m.sendApprovedCharged.mockRejectedValue(new Error('smtp'));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toEqual({ mailOk: false, fulfilled: true });
    expect(m.alertTj).toHaveBeenCalledTimes(1);
  });
  it('settle: happy path sends no alert', async () => {
    seed(encOf({ state: 'script-written' }));
    expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid })).toEqual({ mailOk: true, fulfilled: true });
    expect(m.alertTj).not.toHaveBeenCalled();
  });
});

describe('new flow: decline', () => {
  it.each([['push-patch', 'sendDeclinedNothingCharged'], ['glp1', 'sendDeclinedNothingCharged']])('%s: declined, not-charged, no refund fields, no Stripe, one email', async (lane, fn) => {
    seed(encOf({ lane }));
    expect(await decide({ ...ARGS, action: 'decline' })).toEqual({ kind: 'declined', mailOk: true, newFlow: true });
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

describe('N1 fulfilment claim + N3 card-failure alert', () => {
  const paid = { amountCents: 40000, invoiceId: 'in_1' };
  const settle = () => settleApprovedCharge({ contactId: 'c1', encounterId: 'pp-cs_1', charge: paid });
  const seedClaim = (enc: any, claimWins: boolean) => ddbSend.mockImplementation(async (cmd: any) => {
    if (cmd.__t === 'Get') return { Item: cmd.input.Key.sk === 'record' ? { demographics: { firstName: 'Jane', email: 'j@example.com' } } : enc };
    if (/fulfilClaimedAt/.test(cmd.input.UpdateExpression) && !claimWins) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
    return {};
  });
  it('claims fulfilment (conditional) before sending anything', async () => {
    seedClaim(encOf({ state: 'script-written' }), true);
    fulfillPushPatch.mockImplementation(() => { expect(updates().some((u) => /fulfilClaimedAt/.test(u.UpdateExpression) && /attribute_not_exists\(genesisOrderSentAt\)/.test(u.ConditionExpression))).toBe(true); return [Promise.resolve()]; });
    await settle(); expect(fulfillPushPatch).toHaveBeenCalledTimes(1);
  });
  it('claim lost, recent: no fulfil, no email, no alert', async () => {
    seedClaim(encOf({ state: 'script-written', fulfilClaimedAt: new Date().toISOString() }), false);
    expect(await settle()).toEqual({ mailOk: false, fulfilled: false });
    expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(m.sendApprovedCharged).not.toHaveBeenCalled(); expect(m.alertTj).not.toHaveBeenCalled();
  });
  it('claim lost, stale and unstamped: alerts TJ once (ids only), never resends', async () => {
    seedClaim(encOf({ state: 'script-written', fulfilClaimedAt: new Date(Date.now() - 31 * 60000).toISOString() }), false);
    expect(await settle()).toEqual({ mailOk: false, fulfilled: false });
    expect(fulfillPushPatch).not.toHaveBeenCalled(); expect(m.alertTj).toHaveBeenCalledTimes(1);
    const [subject, text] = m.alertTj.mock.calls[0];
    expect(subject).toBe('[ACTION NEEDED] Order may not have been placed — check Genesis/pharmacy before re-sending');
    expect(text).toContain('pp-cs_1'); expect(text).not.toContain('Jane');
  });
  it('claim lost but already stamped: fulfilled, no alert', async () => {
    seedClaim(encOf({ state: 'script-written', fulfilClaimedAt: 'x', genesisOrderSentAt: 'y' }), false);
    expect(await settle()).toEqual({ mailOk: true, fulfilled: true }); expect(fulfillPushPatch).not.toHaveBeenCalled();
  });
  it('incomplete-settle alert says it will not resend automatically', async () => {
    seed(encOf({ state: 'script-written' }));
    fulfillPushPatch.mockReturnValue([Promise.reject(new Error('genesis down'))]);
    await settle(); expect(m.alertTj.mock.calls[0][1]).toMatch(/will NOT resend/);
  });
  it('handleChargeFailure alerts TJ (ids only) when the patient cannot be emailed', async () => {
    seed(encOf()); buildCardUpdateUrl.mockRejectedValue(new Error('x'));
    expect(await handleChargeFailure({ contactId: 'c1', encounterId: 'pp-cs_1' })).toBe(false);
    expect(m.alertTj).toHaveBeenCalledTimes(1);
    expect(m.alertTj.mock.calls[0][0]).toBe('[ACTION NEEDED] Card failed but the patient could not be emailed');
    expect(m.alertTj.mock.calls[0][1]).not.toContain('j@example.com');
  });
});

describe('free e-book hook', () => {
  it('a paid approval hands the encounter and the buyer to the once-only sender; the order result is unchanged', async () => {
    seed(encOf({ lane: 'glp1', sku: 'glp1-sema', quote: quote({ lane: 'glp1', skuId: 'glp1-sema', freeBook: true }), dose: '0.25 mg' }));
    expect(await decide({ ...ARGS, encounterId: 'g1-cs_1', action: 'approve', dose: '0.25 mg' })).toMatchObject({ kind: 'approved', charge: 'paid' });
    expect(sendFreeBookOnce).toHaveBeenCalledTimes(1);
    expect(sendFreeBookOnce.mock.calls[0][0]).toMatchObject({ contactId: 'c1', email: 'j@example.com', firstName: 'Jane', enc: { quote: { freeBook: true } } });
  });
  it('a failed charge never reaches the sender', async () => {
    chargeApprovedOrder.mockResolvedValue({ kind: 'failed', reason: 'card_declined', message: 'x' });
    seed(encOf({ quote: quote({ freeBook: true }) }));
    await decide({ ...ARGS, action: 'approve' });
    expect(sendFreeBookOnce).not.toHaveBeenCalled();
  });
});
