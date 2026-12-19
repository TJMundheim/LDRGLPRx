// Super stack patch order on first orders: which boxes, once only, and a failed send never stops the pharmacy email or the record.
import { describe, it, expect, vi, beforeEach } from 'vitest';
const h = vi.hoisted(() => ({ order: vi.fn(), glp: vi.fn(), welcome: vi.fn(), ship: vi.fn(), updates: [] as any[], failStamp: false }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({ DynamoDBDocumentClient: { from: () => ({ send: async (c: any) => { if (h.failStamp && /patchOrderAt/.test(c.i.UpdateExpression)) throw new Error('x'); h.updates.push(c.i); return {}; } }) }, UpdateCommand: class { constructor(public i: any) {} } }));
vi.mock('./emails', () => ({ sendWelcome: async () => {}, sendGlp1Welcome: h.welcome, sendGlp1OrderEmail: h.glp }));
vi.mock('./genesis-order', () => ({ sendGenesisOrder: h.order }));
vi.mock('./refill-auth', () => ({ recordShipment: h.ship }));
import { fulfillGlp1 } from './fulfill';
import { sendStackPatch } from './stack-box';

const SHIP = { name: 'A B', line1: '1 Main', city: 'Austin', state: 'TX', postalCode: '78701' };
const ctx = (sku: string, enc: any = {}, o: any = {}) => ({ contactId: 'c', encounterId: 'g1-cs_1', enc: { stripeMode: 'live', sessionId: 'cs_1', shipTo: SHIP, health: { tesa: { ghUse: true }, patch: { woundOrScar: false } }, ...enc },
  demo: { email: 'a@b.c', firstName: 'A', lastName: 'B', phone: '555' }, session: { metadata: { autoShip: 'true' } }, sku, granted: true, providerName: 'Signer', dose: '0.5 mg weekly + tesamorelin 2 mg nightly', ...o });
const run = (c: any) => Promise.allSettled(fulfillGlp1(c));
beforeEach(() => { h.updates.length = 0; h.order.mockReset().mockResolvedValue({ to: 'x', toGenesis: true }); for (const f of [h.glp, h.welcome, h.ship]) f.mockReset().mockResolvedValue(undefined); });

describe('fulfillGlp1 on a stack', () => {
  it('super stack: one normal patch order, then TJ email with the box contents, then the stamp and shipment', async () => {
    await run(ctx('glp1-sema-super'));
    expect(h.order).toHaveBeenCalledTimes(1);
    const sentOrder = h.order.mock.calls[0][0];
    expect(sentOrder).toMatchObject({ sku: 'push-patch-nad-motsc-ghk', sessionId: 'cs_1', clinicianName: 'Signer', name: 'A B', lastName: 'B', phone: '555', tjOnly: false, testOrder: false, ship: { name: 'A B', address: { line1: '1 Main' } } });
    expect(JSON.stringify(sentOrder)).not.toMatch(/tesamorelin|ghUse|woundOrScar|semaglutide/i); // the patch supplier learns nothing about the rest of the stack
    expect(h.order.mock.invocationCallOrder[0]).toBeLessThan(h.glp.mock.invocationCallOrder[0]!);
    expect(h.glp.mock.calls[0][0]).toMatchObject({ productName: 'Super Stack with GLP-1 · Sema (semaglutide)', autoShip: true, dose: '0.5 mg weekly + tesamorelin 2 mg nightly' });
    expect(h.glp.mock.calls[0][0].contents).toContain('order SENT to Genesis');
    expect(JSON.stringify(h.glp.mock.calls[0][0])).not.toMatch(/ghUse|woundOrScar/);
    expect(h.updates.some((u) => /genesisOrderSentAt/.test(u.UpdateExpression))).toBe(true);
    expect(h.ship).toHaveBeenCalledWith('c', 'g1-cs_1', expect.any(Date), false, 28);
  });
  it('the encounter is stamped with the patch order before it goes out, so its tracking can be matched', async () => {
    const stamps = () => h.updates.filter((u) => /patchOrderAt/.test(u.UpdateExpression));
    let before = -1; h.order.mockImplementation(async () => { before = stamps().length; return { to: 'x', toGenesis: true }; });
    await run(ctx('glp1-sema-super')); expect(before).toBe(1);
    expect(stamps()).toEqual([expect.objectContaining({ Key: { contactId: 'c', sk: 'encounter#g1-cs_1' }, ExpressionAttributeValues: { ':at': expect.any(String), ':ref': 'cs_1' } })]);
    expect(h.order.mock.calls[0][0]).not.toHaveProperty('contactId'); // the patch order itself is unchanged
    h.updates.length = 0; await run(ctx('glp1-sema-super', { shipTo: undefined })); expect(stamps()).toHaveLength(1); // TJ places it by hand: tracking still comes
    h.updates.length = 0; await run(ctx('glp1-sema-super', { stripeMode: 'test' })); await run(ctx('glp1-sema-tesa')); await run(ctx('glp1-sema')); expect(stamps()).toEqual([]);
  });
  it('a failed stamp never stops the patch order or the pharmacy email', async () => {
    h.failStamp = true; const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await run(ctx('glp1-sema-super')); h.failStamp = false; spy.mockRestore();
    expect(h.order).toHaveBeenCalledTimes(1); expect(h.glp.mock.calls[0][0].contents).toContain('order SENT to Genesis');
  });
  it('Stripe test mode: the form goes to TJ only and the email says so', async () => {
    h.order.mockResolvedValue({ to: 'drtj@my4mlife.com', toGenesis: false });
    await run(ctx('glp1-sema-super', { stripeMode: 'test' }));
    expect(h.order.mock.calls[0][0]).toMatchObject({ tjOnly: true, testOrder: true }); expect(h.glp.mock.calls[0][0].contents).toContain('test mode');
  });
  it.each([
    ['the send throws, so it may have gone out', () => h.order.mockRejectedValue(new Error('timeout')), {}, 'may not have been sent. Check your copy of the Genesis email before placing it'], ['practice info is missing, so it went to TJ instead', () => h.order.mockResolvedValue({ to: 'tj', toGenesis: false }), {}, 'NOT sent, place by hand'],
    ['there is no address', () => {}, { shipTo: undefined }, 'NOT sent, place by hand'],
  ])('%s: TJ is told what is known, and the pharmacy email, stamp and shipment still happen', async (_n, arrange, enc, says) => {
    arrange(); const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await run(ctx('glp1-sema-super', enc));
    expect(r.every((x) => x.status === 'fulfilled')).toBe(true);
    expect(h.glp.mock.calls[0][0].contents).toContain(says);
    expect(h.updates.some((u) => /genesisOrderSentAt/.test(u.UpdateExpression))).toBe(true); expect(h.ship).toHaveBeenCalled();
    expect(JSON.stringify(spy.mock.calls)).not.toMatch(/Main|555|a@b|tesamorelin/); spy.mockRestore();
  });
  it('tesamorelin stack: contents listed, no patch order', async () => {
    await run(ctx('glp1-reta-tesa')); expect(h.order).not.toHaveBeenCalled();
    expect(h.glp.mock.calls[0][0].contents).toBe('Box 1 contents:\n- GLP-3 · Reta\n- Tesamorelin');
  });
  it('plain GLP: no patch order and no contents key at all', async () => {
    await run(ctx('glp1-sema')); expect(h.order).not.toHaveBeenCalled(); expect(h.glp.mock.calls[0][0]).not.toHaveProperty('contents');
  });
});

describe('sendStackPatch by box', () => {
  const a = (box: number) => ({ contactId: 'c', encounterId: 'g1-s', sku: 'glp1-sema-super', box, sessionId: 's', name: 'A B', lastName: 'B', phone: '1', ship: { address: { line1: '1 Main' } }, testOrder: false, tjOnly: false });
  it('boxes 1 to 9 order a patch set in 1, 2, 4, 5, 7, 8', async () => {
    const out = []; for (let b = 1; b <= 9; b++) out.push(await sendStackPatch(a(b)));
    expect(out).toEqual(['sent', 'sent', 'none', 'sent', 'sent', 'none', 'sent', 'sent', 'none']); expect(h.order).toHaveBeenCalledTimes(6);
  });
});
