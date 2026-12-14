import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendMock = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { constructor(_: any) {} send = (...a: any[]) => sendMock(...a); },
  InvokeCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
import { notifyOrder } from './order-notify';

const session: any = {
  id: 'cs_1',
  metadata: {
    heard_how: 'friend', referred_by: 'Sam Lee', referrer_email: 'sam@example.com',
    src_ref: 'facebook.com', src_landing: '/go/glp-1', src_utm: 'fb/cpc/spring', src_click: 'fb', src_at: '2026-12-01T10:00:00Z',
  },
};
const pending: any = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', dob: '1984-03-09', phone: '555', medications: ['x'], conditions: ['y'], allergies: [] };
const sent = () => JSON.parse(Buffer.from(sendMock.mock.calls[0][0].input.Payload).toString());

beforeEach(() => { sendMock.mockReset(); sendMock.mockResolvedValue({}); });

describe('notifyOrder', () => {
  it('async-invokes the notify lambda with a non-PHI payload', async () => {
    await notifyOrder(session, pending, 'glp1-reta', 'glp1');
    const call = sendMock.mock.calls[0][0].input;
    expect(call.FunctionName).toBe('my4mlife-order-referral-notify');
    expect(call.InvocationType).toBe('Event');
    const p = sent();
    expect(p).toMatchObject({
      sessionId: 'cs_1', lane: 'glp1', product: 'GLP-3 · Reta', buyerFirst: 'Jane', buyerLastInitial: 'D', buyerEmail: 'jane@example.com',
      heard: { how: 'friend', who: 'Sam Lee', email: 'sam@example.com' },
      src: { ref: 'facebook.com', landing: '/go/glp-1', utm: 'fb/cpc/spring', click: 'fb', at: '2026-12-01T10:00:00Z' },
    });
    expect(typeof p.at).toBe('string');
    const flat = JSON.stringify(p);
    for (const k of ['dob', 'phone', 'medications', 'conditions', 'allergies', 'address', '1984', 'metformin']) expect(flat).not.toContain(k);
  });
  it('names push patch lane skus', async () => {
    await notifyOrder({ id: 'cs_2', metadata: {} } as any, pending, 'push-patch-nad-ghk', 'push-patch');
    expect(sent().product).toMatch(/Push Patch/);
    expect(sent().heard).toEqual({});
  });
  it('never throws when invoke fails', async () => {
    sendMock.mockRejectedValue(Object.assign(new Error('secret detail'), { name: 'AccessDenied' }));
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(notifyOrder(session, pending, 'glp1-reta', 'glp1')).resolves.toBeUndefined();
    expect(JSON.stringify(err.mock.calls)).not.toContain('secret detail');
    err.mockRestore();
  });
});
