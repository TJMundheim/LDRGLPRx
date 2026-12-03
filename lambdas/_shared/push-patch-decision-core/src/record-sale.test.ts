import { describe, it, expect, vi } from 'vitest';
import { recordSale } from './record-sale';

const quote = { lane: 'push-patch', skuId: 'push-patch-enhanced-glow', mode: 'test', priceId: 'price_1', listCents: 65000, amountCents: 60000, autoShip: false, promotionCodeId: 'promo_1', promoCode: 'GLOWSPA', partnerRef: 'heritage' };
const enc = (o: any = {}) => ({ stripeMode: 'test', quote, ...o });
const charge = { amountCents: 60000, invoiceId: 'in_1' };

function setup(opts: { replay?: boolean; promoMeta?: Record<string, string> | null } = {}) {
  const puts: any[] = [];
  const updates: any[] = [];
  const ddb = { send: vi.fn(async (cmd: any) => {
    const n = cmd.constructor.name;
    if (n === 'PutCommand') {
      puts.push(cmd.input);
      if (opts.replay && cmd.input.TableName === 'Orders') throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' });
      return {};
    }
    if (n === 'UpdateCommand') { updates.push(cmd.input); return {}; }
    return {};
  }) };
  const upsert = vi.fn(async () => {});
  const stripe = { promotionCodes: { retrieve: vi.fn(async () => ({ code: 'glowspa', metadata: opts.promoMeta ?? null })) } };
  const deps = { ddb, upsert, stripe, now: () => new Date('2026-12-03T12:00:00Z') };
  const run = (e: any = enc(), c: any = charge) => recordSale({ enc: e, contactId: 'c1', encounterId: 'enc1', email: 'a@b.com', firstName: 'Ann', charge: c, deps });
  return { puts, updates, upsert, stripe, run };
}
const orders = (s: any) => s.puts.find((p: any) => p.TableName === 'Orders');

describe('recordSale', () => {
  it('writes Orders row keyed by invoiceId with charged amount, mode, promo, partnerRef, flow', async () => {
    const s = setup();
    expect(await s.run()).toEqual({ newOrder: true });
    const o = orders(s);
    expect(o.ConditionExpression).toBe('attribute_not_exists(orderId)');
    expect(o.Item).toMatchObject({ orderId: 'in_1', contactId: 'c1', email: 'a@b.com', amountUSD: 600, currency: 'usd', paymentStatus: 'paid',
      paymentFlow: 'charge-on-approval', mode: 'test', promoCode: 'GLOWSPA', promoCodeId: 'promo_1', partnerRef: 'heritage', discountUSD: 50, encounterId: 'enc1', createdAt: '2026-12-03T12:00:00.000Z' });
  });
  it('keys by subscriptionId when no invoice', async () => {
    const s = setup();
    await s.run(enc(), { amountCents: 37500, subscriptionId: 'sub_9' });
    expect(orders(s).Item.orderId).toBe('sub_9');
  });
  it('mode live from stripeMode', async () => {
    const s = setup();
    await s.run(enc({ stripeMode: 'live' }));
    expect(orders(s).Item.mode).toBe('live');
  });
  it('partner promo (Stripe metadata) adds partnerCode + commission and contact partner tag', async () => {
    const s = setup({ promoMeta: { partner: 'true', commission: '150' } });
    await s.run();
    expect(s.stripe.promotionCodes.retrieve).toHaveBeenCalledWith('promo_1');
    expect(orders(s).Item).toMatchObject({ partnerCode: 'GLOWSPA', partnerCommissionUSD: 150 });
    const u = (s.upsert.mock.calls[0] as any)[1];
    expect(u.partnerCode).toBe('GLOWSPA');
    expect(u.tags).toEqual(['promo:GLOWSPA', 'partner:GLOWSPA']);
  });
  it('non-partner promo: no partner fields', async () => {
    const s = setup();
    await s.run();
    expect(orders(s).Item).not.toHaveProperty('partnerCode');
    expect((s.upsert.mock.calls[0] as any)[1]).not.toHaveProperty('partnerCode');
    expect((s.upsert.mock.calls[0] as any)[1].tags).toEqual(['promo:GLOWSPA']);
  });
  it('promo lookup failure does not fail the sale', async () => {
    const s = setup();
    s.stripe.promotionCodes.retrieve.mockRejectedValue(new Error('boom'));
    expect(await s.run()).toEqual({ newOrder: true });
  });
  it('no promo: no promo fields, no lookup', async () => {
    const s = setup();
    const { promotionCodeId, promoCode, ...q } = quote as any;
    await s.run(enc({ quote: q }), { amountCents: 65000, invoiceId: 'in_2' });
    expect(orders(s).Item).not.toHaveProperty('promoCode');
    expect(s.stripe.promotionCodes.retrieve).not.toHaveBeenCalled();
  });
  it('promotes Contact to customer with LTV once and marks lastPurchaseAt', async () => {
    const s = setup();
    await s.run();
    expect(s.upsert).toHaveBeenCalledTimes(1);
    expect((s.upsert.mock.calls[0] as any)[1]).toMatchObject({ email: 'a@b.com', firstName: 'Ann', stage: 'customer', amountUSD: 600,
      source: 'purchase:push-patch-enhanced-glow', skus: ['push-patch-enhanced-glow'], event: { type: 'purchase' } });
    expect(s.updates[0].UpdateExpression).toContain('lastPurchaseAt');
    expect(s.updates[0].UpdateExpression).toContain('hasUsedFirstPurchaseDiscount');
  });
  it('writes a sale Touchpoint', async () => {
    const s = setup();
    await s.run();
    expect(s.puts.find((p: any) => p.TableName === 'Touchpoints').Item).toMatchObject({ contactId: 'c1', sk: 'sale#in_1' });
  });
  it('replay: newOrder false, no second LTV', async () => {
    const s = setup({ replay: true });
    expect(await s.run()).toEqual({ newOrder: false });
    expect(s.upsert).toHaveBeenCalledTimes(1);
    expect((s.upsert.mock.calls[0] as any)[1]).not.toHaveProperty('amountUSD');
  });
  it('throws when charge has neither invoice nor subscription id', async () => {
    await expect(setup().run(enc(), { amountCents: 100 })).rejects.toThrow();
  });
});
