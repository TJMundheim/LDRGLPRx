import { describe, it, expect, vi, beforeEach } from 'vitest';

const { verify, send, create } = vi.hoisted(() => ({ verify: vi.fn(), send: vi.fn(), create: vi.fn() }));
vi.mock('@my4mlife/push-patch-decision-core', () => ({ verifyCardUpdateToken: verify }));
vi.mock('@my4mlife/stripe-client', () => ({ getStripeClient: vi.fn(async () => ({ checkout: { sessions: { create } } })) }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send }) },
  GetCommand: class { constructor(public input: unknown) {} },
}));

import { handler } from './handler';
import { getStripeClient } from '@my4mlife/stripe-client';

const enc = (o: Record<string, unknown> = {}) => ({ paymentFlow: 'charge-on-approval', chargeStatus: 'failed', stripeMode: 'test', stripeCustomerId: 'cus_1',
  lane: 'push-patch', quote: { amountCents: 45000, lane: 'push-patch' }, ...o });
const call = (t?: string) => handler({ queryStringParameters: t ? { t } : {} });

beforeEach(() => {
  vi.clearAllMocks();
  verify.mockResolvedValue({ contactId: 'c1', encounterId: 'e1' });
  send.mockResolvedValue({ Item: enc() });
  create.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/cs_1' });
});

describe('card-update handler', () => {
  it('creates a setup-mode session and redirects 302', async () => {
    const r = await call('tok');
    expect(r.statusCode).toBe(302);
    expect(r.headers.location).toBe('https://checkout.stripe.com/c/pay/cs_1');
    expect(getStripeClient).toHaveBeenCalledWith({ modeOverride: 'test' });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'setup', currency: 'usd', payment_method_types: ['card'], customer: 'cus_1',
      metadata: { kind: 'card-update', contactId: 'c1', encounterId: 'e1' },
      custom_text: { submit: { message: "We'll charge $450.00 for your approved order as soon as your card is saved." } },
      success_url: 'https://www.my4mlife.com/go/push-patch/thank-you?card=updated',
      cancel_url: 'https://www.my4mlife.com/go/push-patch/thank-you?card=cancelled',
    }));
  });
  it('uses the glp-1 page and the walkthrough prefix', async () => {
    send.mockResolvedValue({ Item: enc({ lane: 'glp1', walkthrough: true }) });
    await call('tok');
    expect(create.mock.calls[0][0].success_url).toBe('https://www.my4mlife.com/walkthrough/go/glp-1/thank-you?card=updated');
  });
  it('rejects a bad or expired token with a plain page and touches nothing', async () => {
    verify.mockResolvedValue(null);
    const r = await call('bad');
    expect(r.statusCode).toBe(403);
    expect(r.headers['content-type']).toContain('text/html');
    expect(send).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect((await call()).statusCode).toBe(403);
  });
  it('says the order is already paid', async () => {
    send.mockResolvedValue({ Item: enc({ chargeStatus: 'paid' }) });
    const r = await call('tok');
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain('Your order is already paid.');
    expect(create).not.toHaveBeenCalled();
  });
  it('says the order has closed', async () => {
    send.mockResolvedValue({ Item: enc({ chargeStatus: 'closed' }) });
    expect((await call('tok')).body).toContain('This order has closed. Reply to your last email to restart.');
  });
  it('refuses a needs-review order with a friendly message and creates nothing', async () => {
    send.mockResolvedValue({ Item: enc({ chargeStatus: 'needs-review' }) });
    const r = await call('tok');
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain('reviewing your order');
    expect(r.body).toContain('be in touch');
    expect(create).not.toHaveBeenCalled();
  });
  it('treats a missing or legacy encounter as unavailable', async () => {
    send.mockResolvedValue({ Item: enc({ paymentFlow: undefined }) });
    expect((await call('tok')).statusCode).toBe(404);
    send.mockResolvedValue({});
    expect((await call('tok')).statusCode).toBe(404);
  });
  it('returns a friendly 500 with no stack trace when Stripe fails', async () => {
    create.mockRejectedValue(new Error('boom secret detail'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await call('tok');
    expect(r.statusCode).toBe(500);
    expect(r.body).not.toContain('boom');
  });
});

describe('expires_at on the setup session', () => {
  const tok = (expSec: number) => `${Buffer.from(JSON.stringify({ c: 'c1', e: 'e1', exp: expSec })).toString('base64url')}.sig`;
  it('is 1 hour out when the token lives longer', async () => {
    const now = Math.floor(Date.now() / 1000);
    await call(tok(now + 7 * 86400));
    const x = create.mock.calls[0][0].expires_at;
    expect(x).toBeGreaterThanOrEqual(now + 3599); expect(x).toBeLessThanOrEqual(now + 3601);
  });
  it('is capped at the token expiry but never under Stripe 30 min minimum', async () => {
    const now = Math.floor(Date.now() / 1000);
    await call(tok(now + 2400));
    expect(create.mock.calls[0][0].expires_at).toBeGreaterThanOrEqual(now + 2399);
    expect(create.mock.calls[0][0].expires_at).toBeLessThanOrEqual(now + 2401);
    await call(tok(now + 60));
    expect(create.mock.calls[1][0].expires_at).toBeGreaterThanOrEqual(now + 1799);
  });
});
