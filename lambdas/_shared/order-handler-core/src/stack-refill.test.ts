// GLP stack refills end to end through the real decision-core rules; only storage, Stripe, the patch order and the mail sender are faked.
import { describe, it, expect, vi, beforeEach } from 'vitest';
const h = vi.hoisted(() => ({ getAuth: vi.fn(), claim: vi.fn(), record: vi.fn(), order: vi.fn(), stamp: vi.fn(), patient: [] as any[] }));
vi.mock('../node_modules/@my4mlife/push-patch-decision-core/src/genesis-order', () => ({ sendGenesisOrder: h.order }));
vi.mock('../node_modules/@my4mlife/push-patch-decision-core/src/patch-stamp', () => ({ stampPatchOrder: h.stamp }));
vi.mock('../node_modules/@my4mlife/push-patch-decision-core/src/mailer', () => ({ send: async (m: any) => { h.patient.push(m); } }));
vi.mock('@my4mlife/push-patch-decision-core', async (orig) => ({ ...(await orig<object>()), claimRefillSlot: h.claim, getRefillAuth: h.getAuth, setRefillAuthFields: vi.fn(), recordShipment: h.record }));
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: vi.fn() }));
import { handleRefillInvoice, handleRefillSession } from './push-patch-refill.js';

const AMB = { code: 'AMB1', active: true, metadata: { partner: 'true', type: 'ambassador', commission: '100', commissionGlp1: '50', commissionTesa: '25', email: 'amb@x.com' } };
const SHIP = { name: 'Paul M', line1: '1 Main', line2: '', city: 'Austin', state: 'TX', postalCode: '78701' };
const DOSE = '0.5 mg weekly + tesamorelin 2 mg nightly';
let orders: Map<string, any>; let tj: any[]; let used: number; let encounters: any[]; let subsUpdate: any; let stuck = false; let failBox = false;
const ddb = { send: vi.fn(async (c: any) => {
  const n = c.constructor.name, i = c.input;
  if (n === 'PutCommand' && i.TableName === 'Orders') { if (orders.has(i.Item.orderId)) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); orders.set(i.Item.orderId, i.Item); return {}; }
  if (n === 'PutCommand') { encounters.push(i.Item); return {}; }
  if (n === 'UpdateCommand' && i.ConditionExpression) { if (!stuck) throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); return { Attributes: orders.get(i.Key.orderId) }; }
  if (n === 'UpdateCommand' && i.TableName === 'Orders') { // SET a = :a, ... REMOVE b
    if (failBox && /boxNumber/.test(i.UpdateExpression)) throw new Error('x');
    const row = orders.get(i.Key.orderId), [set, rm] = i.UpdateExpression.split(' REMOVE ');
    for (const m of set.matchAll(/(\w+) = (:\w+)/g)) row[m[1]] = i.ExpressionAttributeValues[m[2]]; for (const k of rm?.split(', ') ?? []) delete row[k]; return {};
  }
  if (n === 'GetCommand' && i.Key.sk?.startsWith('encounter#rx-rf-')) return { Item: encounters.find((e) => e.sk === i.Key.sk) };
  if (n === 'GetCommand') return { Item: i.TableName === 'Contact' ? { email: 'p@example.com', firstName: 'Paul' } : { demographics: { firstName: 'Paul', lastName: 'M', phone: '555' } } };
  return {};
}) };
const deps = (livemode = true): any => ({ ddb, livemode, emailFn: 'f', lambda: { send: async (c: any) => { tj.push(JSON.parse(Buffer.from(c.input.Payload).toString())); return {}; } },
  stripe: { subscriptions: { update: subsUpdate }, promotionCodes: { list: async () => ({ data: [AMB] }) } } });
const invoice = (sku: string, id: string) => ({ id, amount_paid: 99900, currency: 'usd', subscription: 'sub_1', billing_reason: 'subscription_cycle', customer_email: 'p@example.com',
  subscription_details: { metadata: { kind: 'approval-charge', lane: 'glp1', contactId: 'c1', encounterId: 'g1-cs_1', skuIds: sku, fulfillment: 'manual', product: sku, partnerRef: 'AMB1' } } });
const setup = (sku: string, parent: any = {}, more: any = {}) => {
  const auth = () => ({ ...more, refillsAuthorized: 8, refillsUsed: used, sku, product: sku, fulfillment: 'manual', intervalDays: 28, expiresAt: '2099-01-01T00:00:00.000Z', mode: 'auto', status: used >= 8 ? 'exhausted' : 'active', subscriptionId: 'sub_1', partnerRef: 'AMB1' });
  h.getAuth.mockImplementation(async () => ({ auth: auth(), encounter: { lane: 'glp1', shipTo: SHIP, dose: DOSE, signedByName: 'Signer', health: { tesa: { ghUse: true } }, ...parent } }));
  h.claim.mockReset().mockImplementation(async () => (used >= 8 ? { ok: false, reason: 'exhausted' } : { ok: true, refillNumber: ++used, auth: auth() }));
};
beforeEach(() => { stuck = false; failBox = false; orders = new Map(); tj = []; encounters = []; used = 0; h.patient.length = 0; subsUpdate = vi.fn().mockResolvedValue({}); h.order.mockReset().mockResolvedValue({ to: 'g', toGenesis: true }); h.stamp.mockReset().mockResolvedValue(undefined); h.record.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('super stack renewals', () => {
  it('boxes 2 to 9: patch orders in 2, 4, 5, 7, 8; credit, box number, contents and patient copy follow; the last one ends auto-ship', async () => {
    setup('glp1-sema-super');
    for (let b = 2; b <= 9; b++) await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', `in_${b}`));
    const rows = [...orders.values()];
    expect(rows.map((r) => r.boxNumber)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(rows.map((r) => r.partnerCommissionUSD)).toEqual([175, 75, 175, 175, 75, 175, 175, 75]);
    expect(h.order.mock.calls.map((c) => c[0].sessionId)).toEqual(['in_2', 'in_4', 'in_5', 'in_7', 'in_8']);
    expect(tj.map((m) => /order SENT to Genesis/.test(m.text))).toEqual([true, false, true, true, false, true, true, false]);
    expect(tj.map((m) => /No patch set in this box \(two sets cover 12 weeks\)/.test(m.text))).toEqual([false, true, false, false, true, false, false, true]);
    expect(h.patient.map((m) => /pacemaker/.test(m.text))).toEqual([true, false, true, true, false, true, true, false]);
    expect(subsUpdate.mock.calls).toEqual([['sub_1', { cancel_at_period_end: true }]]);
    expect(encounters.map((e) => [e.state, e.lane, e.sk])[0]).toEqual(['pharmacy-order-pending', 'glp1', 'encounter#rx-rf-in_2']);
  });
  it('the order is the normal patch form with no health answers or medicine; TJ gets the contents and the whole dose', async () => {
    setup('glp1-sema-super'); await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(h.order.mock.calls[0][0]).toMatchObject({ sku: 'push-patch-nad-motsc-ghk', clinicianName: 'Signer', name: 'Paul M', lastName: 'M', phone: '555', tjOnly: false, testOrder: false, ship: { name: 'Paul M', address: { line1: '1 Main' } } });
    expect(JSON.stringify(h.order.mock.calls)).not.toMatch(/tesamorelin|ghUse|sema/i);
    expect(tj[0].text).toContain('Box 2 contents:\n- GLP-1 · Sema (semaglutide)\n- Tesamorelin\n- Metabolic Push Patch set: order SENT to Genesis');
    expect(tj[0].text).toContain(`Dose: ${DOSE} (as approved)`); expect(tj[0].text).not.toMatch(/ghUse/);
    expect(h.patient[0].text).toContain('Metabolic Push Patch set'); expect(`${h.patient[0].text}${h.patient[0].html}`).not.toMatch(/genesis/i);
  });
  it('granted again after box 3: boxes go on at 4, with the same patch pattern, pay and wording', async () => {
    setup('glp1-sema-super', {}, { boxBase: 2 });
    for (let b = 4; b <= 7; b++) await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', `in_${b}`));
    expect([...orders.values()].map((r) => [r.boxNumber, r.partnerCommissionUSD])).toEqual([[4, 175], [5, 175], [6, 75], [7, 175]]);
    expect(h.order.mock.calls.map((c) => c[0].sessionId)).toEqual(['in_4', 'in_5', 'in_7']);
    expect(tj.map((m) => /Box (\d+) contents/.exec(m.text)?.[1])).toEqual(['4', '5', '6', '7']);
    expect(h.patient.map((m) => /pacemaker/.test(m.text))).toEqual([true, true, false, true]);
  });
  it('a box with a patch set stamps its own encounter for tracking; a box without one does not', async () => {
    setup('glp1-sema-super'); for (const id of ['in_2', 'in_3']) await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', id));
    expect(h.stamp.mock.calls).toEqual([['c1', 'rx-rf-in_2', 'in_2']]);
  });
  it('a replayed event sends nothing twice', async () => {
    setup('glp1-sema-super'); for (let i = 0; i < 3; i++) await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(h.order).toHaveBeenCalledTimes(1); expect(h.claim).toHaveBeenCalledTimes(1); expect(tj).toHaveLength(1);
  });
  it.each([['throws', () => h.order.mockRejectedValue(new Error('x')), {}, 'may not have been sent. Check your copy of the Genesis email'], ['only reached TJ', () => h.order.mockResolvedValue({ to: 'tj', toGenesis: false }), {}, 'NOT sent, place by hand']])('a patch order that %s: pharmacy email says what is known, shipment recorded, patient emailed', async (_n, arrange, parent, says) => {
    setup('glp1-sema-super', parent); arrange(); await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(tj).toHaveLength(1); expect(tj[0].text).toContain(says); expect(h.record).toHaveBeenCalled(); expect(h.patient).toHaveLength(1);
  });
  it('no address: no patch order, TJ told both', async () => {
    setup('glp1-sema-super', { shipTo: undefined }); await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(h.order).not.toHaveBeenCalled(); expect(tj[0].text).toMatch(/NOT sent, place by hand[\s\S]*NO ADDRESS ON FILE/);
  });
  it('Stripe test mode: the form is TJ only', async () => {
    setup('glp1-sema-super'); h.order.mockResolvedValue({ to: 'tj', toGenesis: false }); await handleRefillInvoice(deps(false), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(h.order.mock.calls[0][0]).toMatchObject({ tjOnly: true, testOrder: true }); expect(tj[0].text).toContain('test mode'); expect(tj[0].subject).toMatch(/^\[TEST\]/);
  });
  it('one-box reorder session: same box rule', async () => {
    setup('glp1-sema-super'); used = 2;
    await handleRefillSession(deps(), { id: 'cs_4', mode: 'payment', payment_status: 'paid', amount_total: 104900, customer_details: { email: 'p@example.com' }, metadata: { ...invoice('glp1-sema-super', 'x').subscription_details.metadata, kind: 'push-patch-refill' } });
    expect(orders.get('cs_4')).toMatchObject({ boxNumber: 4, partnerCommissionUSD: 175 }); expect(h.order).toHaveBeenCalledTimes(1);
  });
});

describe('box and credit come from the claimed refill', () => {
  const credit = (id: string) => { const r = orders.get(id); return [r.boxNumber, r.partnerCommissionUSD, r.partnerCode, r.partnerCreditPending]; };
  it('two refills paid at the same moment: box 2 with the patch pay, box 3 without', async () => {
    setup('glp1-sema-super');
    await Promise.all(['in_a', 'in_b'].map((id) => handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', id))));
    expect(['in_a', 'in_b'].map(credit).sort()).toEqual([[2, 175, 'AMB1', undefined], [3, 75, 'AMB1', undefined]]);
    expect(h.order).toHaveBeenCalledTimes(1);
    expect(encounters.map((e) => e.boxNumber).sort()).toEqual([2, 3]);
  });
  it('that write fails: the row stays flagged, with no box and no amount, and the box still ships', async () => {
    setup('glp1-sema-super'); failBox = true; await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_2'));
    expect(credit('in_2')).toEqual([undefined, undefined, undefined, true]); expect(orders.get('in_2')).toMatchObject({ partnerRef: 'AMB1', refillStatus: 'pharmacy-order-pending' }); expect(h.order).toHaveBeenCalledTimes(1);
  });
  it('nothing left to ship (routed to the provider): flagged, no amount, no box', async () => {
    setup('glp1-sema-super'); used = 8; await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema-super', 'in_x'));
    expect(credit('in_x')).toEqual([undefined, undefined, undefined, true]); expect(orders.get('in_x').refillStatus).toBe('routed'); expect(h.order).not.toHaveBeenCalled();
  });
  it('a plain GLP that is routed keeps its credit as today', async () => {
    setup('glp1-sema', { dose: '0.5 mg' }); used = 8; await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema', 'in_x'));
    expect(orders.get('in_x')).toMatchObject({ partnerCommissionUSD: 50, refillStatus: 'routed' }); expect(orders.get('in_x')).not.toHaveProperty('partnerCreditPending');
  });
});

describe('alerts say what to place', () => {
  const replay = async (sku: string, id: string) => { stuck = true; await handleRefillInvoice(deps(), 'invoice.paid', invoice(sku, id)); return tj.at(-1); };
  it('error after payment: product, box, contents, dose', async () => {
    setup('glp1-sema-super'); used = 1; const d = deps();
    d.ddb = { send: async (c: any) => { if (c.constructor.name === 'GetCommand' && c.input.TableName === 'Contact') throw new Error('x'); return ddb.send(c); } };
    await handleRefillInvoice(d, 'invoice.paid', invoice('glp1-sema-super', 'in_3'));
    const m = tj[0]; expect(m.subject).toContain('refill error after payment');
    for (const x of ['Super Stack with GLP-1', 'Box 3 contents:', '- No patch set in this box', `Dose on file: ${DOSE}`]) expect(m.text).toContain(x);
    expect(m.text).not.toContain('Genesis'); expect(m.html).toContain('<br>- Tesamorelin');
  });
  it('run that died: box from the Orders row, else from the refill encounter, else not guessed', async () => {
    setup('glp1-sema-super'); const row = { orderId: 'in_9', refillStatus: 'processing' };
    orders.set('in_9', { ...row, boxNumber: 4 }); let m = await replay('glp1-sema-super', 'in_9');
    expect(m.subject).toContain('may not have shipped'); expect(m.text).toContain('Box 4 contents:'); expect(m.text).toContain('may not have been sent. Check your copy of the Genesis email'); expect(m.text).toContain(`Dose on file: ${DOSE}`);
    orders.set('in_9', { ...row }); encounters.push({ sk: 'encounter#rx-rf-in_9', boxNumber: 6 }); m = await replay('glp1-sema-super', 'in_9');
    expect(m.text).toContain('Box 6 contents:'); expect(m.text).toContain('No patch set in this box');
    orders.set('in_9', { ...row }); encounters.length = 0; m = await replay('glp1-sema-super', 'in_9');
    expect(m.text).toContain('Box number: not known'); expect(m.text).not.toMatch(/Box \d/);
  });
  it('a plain GLP alert is word for word what it was', async () => {
    setup('glp1-sema', { dose: '0.5 mg' }); orders.set('in_9', { orderId: 'in_9', refillStatus: 'processing' }); const m = await replay('glp1-sema', 'in_9');
    expect(m.text).toBe('A paid refill started processing but did not finish. Check encounter rx-rf-in_9 for contact c1; you may not have received the pharmacy-order email, so place the order manually if missing.');
    expect(m.html).toBe(`<p>${m.text}</p>`);
  });
});

describe('other refills', () => {
  it('tesamorelin stack: $75, box number, contents, never a patch', async () => {
    setup('glp1-reta-tesa'); await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-reta-tesa', 'in_2'));
    expect(orders.get('in_2')).toMatchObject({ boxNumber: 2, partnerCommissionUSD: 75 }); expect(h.order).not.toHaveBeenCalled();
    expect(tj[0].text).toContain('Box 2 contents:\n- GLP-3 · Reta\n- Tesamorelin\n\n'); expect(h.patient[0].text).not.toMatch(/patch/i);
  });
  it('plain GLP: no box number, no contents, $50', async () => {
    setup('glp1-sema', { dose: '0.5 mg' }); await handleRefillInvoice(deps(), 'invoice.paid', invoice('glp1-sema', 'in_2'));
    expect(orders.get('in_2')).not.toHaveProperty('boxNumber'); expect(orders.get('in_2').partnerCommissionUSD).toBe(50);
    expect(tj[0].text).not.toMatch(/contents/); expect(h.patient[0].text).not.toMatch(/What is in your box/);
  });
});
