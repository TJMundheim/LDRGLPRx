import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ paid: vi.fn(), enc: vi.fn(), pend: vi.fn(), del: vi.fn(), submit: vi.fn(), notify: vi.fn() }));
vi.mock('@my4mlife/contact-id', () => ({ resolveContactId: () => 'c1' }));
vi.mock('./http', () => ({ paidSession: h.paid, savedCardSession: async () => null }));
vi.mock('./ship', () => ({ stripeShipTo: () => ({ line1: 'x' }) }));
vi.mock('./record', () => ({ encounterExists: h.enc, encounterIdFor: () => 'g1-s1', laneOf: () => 'glp1' }));
vi.mock('./pending', () => ({ getPending: h.pend, deletePending: h.del }));
vi.mock('./submit', () => ({ submitIntake: h.submit }));
vi.mock('./order-notify', () => ({ notifyOrder: h.notify }));
vi.mock('./active-orders', () => ({ activeOrderWarnings: async () => ['W'] }));
import { finalize } from './finalize';

beforeEach(() => {
  Object.values(h).forEach((m) => m.mockReset());
  h.paid.mockResolvedValue({ session: { id: 's1', metadata: {}, customer_details: { email: 'a@b.co' } }, sku: 'glp1-sema' });
  h.enc.mockResolvedValue(false);
  h.pend.mockResolvedValue({ firstName: 'A', lastName: 'B', email: 'a@b.co' });
  h.submit.mockResolvedValue('ok');
});

describe('finalize notify', () => {
  it('notifies once on ok, after deletePending', async () => {
    expect(await finalize('s1', 'i1')).toEqual({ result: 'ok' });
    expect(h.notify).toHaveBeenCalledTimes(1);
    expect(h.notify.mock.calls[0][2]).toBe('glp1-sema');
    expect(h.notify.mock.calls[0][3]).toBe('glp1');
    expect(h.notify.mock.calls[0][4]).toEqual(['W']);
    expect(h.submit.mock.calls[0][0].warnings).toEqual(['W']);
    expect(h.del.mock.invocationCallOrder[0]).toBeLessThan(h.notify.mock.invocationCallOrder[0]);
  });
  it('does not notify on already (encounter)', async () => {
    h.enc.mockResolvedValue(true);
    await finalize('s1', 'i1');
    expect(h.notify).not.toHaveBeenCalled();
  });
  it('does not notify on already (submit) or missing', async () => {
    h.submit.mockResolvedValue('already');
    expect(await finalize('s1', 'i1')).toEqual({ result: 'already' });
    h.pend.mockResolvedValue(null);
    expect(await finalize('s1', 'i1')).toEqual({ result: 'missing' });
    expect(h.notify).not.toHaveBeenCalled();
  });
});
