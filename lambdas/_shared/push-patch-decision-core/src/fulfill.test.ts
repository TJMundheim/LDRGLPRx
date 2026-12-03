import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ order: vi.fn(), glp: vi.fn() }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({ DynamoDBDocumentClient: { from: () => ({ send: async () => ({}) }) }, UpdateCommand: class { constructor(public i: any) {} } }));
vi.mock('./emails', () => ({ sendWelcome: async () => {}, sendGlp1Welcome: async () => {}, sendGlp1OrderEmail: h.glp }));
vi.mock('./genesis-order', () => ({ sendGenesisOrder: h.order }));
vi.mock('./refill-auth', () => ({ recordShipment: async () => {} }));

import { fulfillPushPatch, fulfillGlp1 } from './fulfill';

const base = (enc: any, session: any = {}) => ({ contactId: 'c', encounterId: 'e', enc, demo: { email: 'a@b.c', firstName: 'A', lastName: 'B' }, session, sku: 'push-patch-enhanced-glow', granted: false });
beforeEach(() => { h.order.mockReset().mockResolvedValue({ to: 'drtj@my4mlife.com', toGenesis: false }); h.glp.mockReset().mockResolvedValue(undefined); });

describe('fulfillPushPatch test mode', () => {
  it('test mode: tjOnly + testOrder', async () => {
    await Promise.all(fulfillPushPatch(base({ stripeMode: 'test', sessionId: 's' })));
    expect(h.order.mock.calls[0][0]).toMatchObject({ tjOnly: true, testOrder: true });
  });
  it.each([[{ stripeMode: 'live' }], [{}]])('live/absent unchanged %#', async (enc) => {
    await Promise.all(fulfillPushPatch(base({ ...enc, sessionId: 's' })));
    expect(h.order.mock.calls[0][0].tjOnly).toBeFalsy();
    expect(h.order.mock.calls[0][0].testOrder).toBe(false);
  });
  it('live keeps test_price rule', async () => {
    await Promise.all(fulfillPushPatch(base({ sessionId: 's' }, { metadata: { test_price: 'true' } })));
    expect(h.order.mock.calls[0][0]).toMatchObject({ testOrder: true });
    expect(h.order.mock.calls[0][0].tjOnly).toBeFalsy();
  });
});

describe('fulfillGlp1 test mode', () => {
  it('passes testMode true only in test', async () => {
    await Promise.all(fulfillGlp1(base({ stripeMode: 'test' })));
    expect(h.glp.mock.calls[0][0].testMode).toBe(true);
    h.glp.mockClear();
    await Promise.all(fulfillGlp1(base({ stripeMode: 'live' })));
    expect(h.glp.mock.calls[0][0].testMode).toBe(false);
  });
});
