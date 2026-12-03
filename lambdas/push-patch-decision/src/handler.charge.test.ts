// Charge-on-approval outcomes on the physician confirmation page. decide is mocked.
import { createHmac } from 'crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: class { send = async () => ({ Parameter: { Value: 'k' } }); },
  GetParameterCommand: class { constructor(public input: any) {} },
}));
const decideMock = vi.fn();
vi.mock('@my4mlife/push-patch-decision-core', () => ({ decide: (...a: any[]) => decideMock(...a), rxProduct: (id?: string) => (id?.startsWith('glp1-') ? { intervalDays: 28 } : undefined) }));
const loadRosterMock = vi.fn();
vi.mock('@my4mlife/provider-roster', () => ({ loadRoster: (...a: any[]) => loadRosterMock(...a) }));

import { handler } from './handler';

const tokenFor = (action: string) => {
  const p = `c1.e1.${action}`;
  return Buffer.from(`${p}.${createHmac('sha256', 'k').update(p).digest('hex')}`).toString('base64url');
};
const post = () => ({ requestContext: { http: { method: 'POST' } }, body: `t=${tokenFor('approve')}` });

beforeEach(() => { vi.clearAllMocks(); loadRosterMock.mockResolvedValue([]); });

describe('approve outcomes under charge-on-approval', () => {
  it('card failed: says so and that the patient was emailed an update link', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'failed' });
    const b = String(((await handler(post())) as any).body);
    expect(b).toMatch(/card did not go through/i); expect(b).toMatch(/emailed a link to update it/i);
  });
  it('card failed and email failed: tells the physician to notify the coordinator', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: false, charge: 'failed' });
    expect(String(((await handler(post())) as any).body)).toMatch(/Notify the coordinator/);
  });
  it('overquote: not charged', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'overquote' });
    expect(String(((await handler(post())) as any).body)).toMatch(/NOT charged/);
  });
  it('paid: normal approved page', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'paid' });
    expect(String(((await handler(post())) as any).body)).toMatch(/Welcome email sent/);
  });
  it('pending: approved, payment still processing, no further action', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'pending' });
    expect(String(((await handler(post())) as any).body)).toMatch(/Approved\. The payment is still processing; you&#39;ll get no further action from this page\.|Approved\. The payment is still processing; you'll get no further action from this page\./);
  });
  it('needs-review: approved, not charged, TJ alerted', async () => {
    decideMock.mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'needs-review' });
    const b = String(((await handler(post())) as any).body);
    expect(b).toMatch(/NOT charged/); expect(b).toMatch(/TJ/); expect(b).not.toMatch(/card did not go through/i);
  });
});

describe('decline wording', () => {
  const dpost = () => ({ requestContext: { http: { method: 'POST' } }, body: `t=${tokenFor('decline')}` });
  it('new flow: nothing charged, patient emailed, no refund talk', async () => {
    decideMock.mockResolvedValue({ kind: 'declined', mailOk: true, newFlow: true });
    const b = String(((await handler(dpost())) as any).body);
    expect(b).toMatch(/Declined\. Nothing was charged; the patient has been emailed\./); expect(b).not.toMatch(/refund/i);
  });
  it('new flow with failed email: tells the physician to notify the coordinator', async () => {
    decideMock.mockResolvedValue({ kind: 'declined', mailOk: false, newFlow: true });
    const b = String(((await handler(dpost())) as any).body);
    expect(b).toMatch(/Nothing was charged/); expect(b).toMatch(/Notify the coordinator/); expect(b).not.toMatch(/refund/i);
  });
  it('legacy: refund wording unchanged', async () => {
    decideMock.mockResolvedValue({ kind: 'declined', mailOk: true });
    expect(String(((await handler(dpost())) as any).body)).toMatch(/A refund is queued for admin approval\./);
  });
});
