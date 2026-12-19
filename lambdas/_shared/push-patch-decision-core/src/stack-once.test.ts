// A super stack approved through the real decide()/settle path: both doses needed, and one patch order however often it is retried.
import { describe, it, expect, beforeEach, vi } from 'vitest';
const h = vi.hoisted(() => ({ order: vi.fn(), charge: vi.fn(), mails: [] as any[], item: {} as any, failTo: undefined as RegExp | undefined }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
// A tiny one-item table: understands the few conditions this path uses.
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  GetCommand: class { constructor(public input: any) {} }, UpdateCommand: class { u = true; constructor(public input: any) {} }, PutCommand: class { constructor(public input: any) {} },
  DynamoDBDocumentClient: { from: () => ({ send: async (c: any) => {
    if (!c.u) return { Item: c.input.Key?.sk === 'record' ? { demographics: { firstName: 'Jane', lastName: 'Doe', email: 'j@example.com', phone: '1' } } : { ...h.item } };
    const { UpdateExpression: e, ConditionExpression: q = '', ExpressionAttributeValues: v } = c.input;
    const gone = [...q.matchAll(/attribute_not_exists\((\w+)\)/g)].some((m) => h.item[m[1]!] !== undefined);
    if (gone || (v[':from'] && h.item.state !== v[':from'])) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
    if (v[':to']) h.item.state = v[':to'];
    for (const m of e.matchAll(/(\w+) = (:\w+)/g)) if (m[1] !== 'state') h.item[m[1]] = v[m[2]];
    return {};
  } }) },
}));
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: async () => ({ checkout: { sessions: { retrieve: async () => ({ mode: 'setup', metadata: {} }) } }, subscriptions: { update: vi.fn() } }) }));
vi.mock('./signing-provider', () => ({ pickProvider: async () => ({ id: 'p', name: 'Signer' }) }));
vi.mock('./charge', () => ({ chargeApprovedOrder: h.charge }));
vi.mock('./record-sale-safely', () => ({ recordSaleSafely: async () => {} }));
vi.mock('./genesis-order', () => ({ sendGenesisOrder: h.order }));
vi.mock('./mailer', () => ({ send: async (m: any) => { if (h.failTo?.test(m.subject)) throw new Error('smtp'); h.mails.push(m); } }));
import { decide } from './decide';
import { settleApprovedCharge } from './decide-new-flow';

const ARGS = { contactId: 'c1', encounterId: 'g1-cs_1', decidedBy: 'physician-link', action: 'approve' as const };
const DOSE = '2.5 mg weekly + tesamorelin 2 mg nightly';
const charge = { amountCents: 99900, invoiceId: 'in_1', subscriptionId: 'sub_1' };
const tj = () => h.mails.filter((m) => m.to === 'drtj@my4mlife.com');
const item = (sku: string, o: any = {}) => ({ lane: 'glp1', state: 'sent-to-provider', sku, sessionId: 'cs_1', stripeMode: 'live', paymentFlow: 'charge-on-approval',
  shipTo: { name: 'Jane Doe', line1: '1 A St', city: 'Dallas', state: 'TX', postalCode: '75201' }, quote: { lane: 'glp1', skuId: sku, autoShip: true, listCents: 109900, amountCents: 99900, renewalCents: 99900 }, ...o });

beforeEach(() => { h.mails.length = 0; h.item = item('glp1-tirzep-super'); h.order.mockReset().mockResolvedValue({ to: 'g', toGenesis: true }); h.charge.mockReset().mockResolvedValue({ kind: 'paid', ...charge }); });

describe('dose gate in decide()', () => {
  it.each([['new flow', {}], ['old flow', { paymentFlow: undefined }]])('%s: a stack without both doses is not approved, charged or sent', async (_n, o) => {
    for (const dose of [undefined, '2.5 mg', '2.5 mg + tesamorelin']) {
      h.item = item('glp1-tirzep-super', o);
      expect(await decide({ ...ARGS, ...(dose ? { dose } : {}) })).toMatchObject({ kind: 'dose-required', message: expect.stringMatching(/both/) });
      expect(h.item.state).toBe('sent-to-provider');
    }
    expect(h.charge).not.toHaveBeenCalled(); expect(h.order).not.toHaveBeenCalled(); expect(h.mails).toEqual([]);
  });
});

describe('one patch order', () => {
  it('approve, a second approve, and later settle passes: one patch order, one pharmacy email, whole dose stored', async () => {
    expect(await decide({ ...ARGS, dose: DOSE })).toEqual({ kind: 'approved', mailOk: true, charge: 'paid' });
    expect((await decide({ ...ARGS, dose: DOSE })).kind).toBe('already-decided');
    for (let i = 0; i < 2; i++) expect(await settleApprovedCharge({ contactId: 'c1', encounterId: 'g1-cs_1', charge })).toEqual({ mailOk: true, fulfilled: true });
    expect(h.order).toHaveBeenCalledTimes(1); expect(tj()).toHaveLength(1);
    expect(h.item.dose).toBe(DOSE); expect(tj()[0].text).toContain(`Dose: ${DOSE}\n`);
    expect(h.item.refillAuth).toMatchObject({ product: 'glp1-tirzep-super', mode: 'auto', subscriptionId: 'sub_1', intervalDays: 28 });
  });
  it('two settle passes at the same moment: the claim lets one through', async () => {
    h.item = item('glp1-tirzep-super', { state: 'script-written', dose: DOSE, signedByName: 'Signer' });
    await Promise.all([1, 2, 3].map(() => settleApprovedCharge({ contactId: 'c1', encounterId: 'g1-cs_1', charge })));
    expect(h.order).toHaveBeenCalledTimes(1); expect(tj()).toHaveLength(1);
  });
  it('a pass that died after the patch order never sends it again', async () => {
    h.item = item('glp1-tirzep-super', { state: 'script-written', dose: DOSE, fulfilClaimedAt: new Date().toISOString() });
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'g1-cs_1', charge });
    expect(h.order).not.toHaveBeenCalled();
  });
  it('a run that died: the alert lists product, box 1, contents and dose', async () => {
    h.item = item('glp1-tirzep-super', { state: 'script-written', dose: DOSE, fulfilClaimedAt: new Date(Date.now() - 31 * 60000).toISOString() });
    await settleApprovedCharge({ contactId: 'c1', encounterId: 'g1-cs_1', charge });
    expect(tj()).toHaveLength(1); expect(tj()[0].subject).toContain('Order may not have been placed');
    for (const x of ['Super Stack with GLP-2', 'Box 1 contents:', 'Metabolic Push Patch set: may not have been sent', `Dose on file: ${DOSE}`]) expect(tj()[0].text).toContain(x);
    expect(tj()[0].text).not.toContain('Jane');
  });
  it('a failed pharmacy email: same details in the alert; a plain GLP alert has none', async () => {
    for (const [sku, has] of [['glp1-tirzep-super', true], ['glp1-tirzep', false]] as const) {
      h.mails.length = 0; h.item = item(sku, { state: 'script-written', dose: DOSE }); h.failTo = /Place pharmacy order/;
      await settleApprovedCharge({ contactId: 'c1', encounterId: 'g1-cs_1', charge }); h.failTo = undefined;
      const a = tj().find((m) => m.subject.includes('Charged order not completed')); expect(a.text.includes('Box 1 contents:')).toBe(has); expect(a.text.includes('Dose on file')).toBe(has);
    }
  });
  it('a failed patch order still completes the approval and tells TJ', async () => {
    h.order.mockRejectedValue(new Error('down')); const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await decide({ ...ARGS, dose: DOSE })).toEqual({ kind: 'approved', mailOk: true, charge: 'paid' }); spy.mockRestore();
    expect(tj()[0].text).toContain('may not have been sent'); expect(h.item.genesisOrderSentAt).toBeTruthy();
  });
});
