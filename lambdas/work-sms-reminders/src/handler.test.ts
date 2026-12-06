import { describe, it, expect, vi } from 'vitest';
import { run, localParts, type Deps, type SmsUser } from './handler';

const NOW = new Date('2026-12-05T15:00:00Z'); // 09:00 in America/Chicago (UTC-6)
const user = (o: Partial<SmsUser> = {}): SmsUser => ({
  id: 'u1', phone: '+15125550123',
  prefs: { smsOptIn: true, smsOptInAt: '2026-12-01T00:00:00Z', smsReminderHour: 9, timezone: 'America/Chicago' }, ...o,
});
const mk = (users: SmsUser[], o: Partial<Deps> = {}) => {
  const d: Deps = {
    sendEnabled: true, scan: vi.fn(async () => users), claim: vi.fn(async () => true),
    optedOut: vi.fn(async () => false), send: vi.fn(async () => {}), log: vi.fn(), ...o,
  };
  return d;
};

describe('dispatch', () => {
  it('sends to a fully consented user at their hour', async () => {
    const d = mk([user()]);
    const r = await run(d, NOW);
    expect(d.send).toHaveBeenCalledTimes(1);
    expect(r.sent).toBe(1);
    expect(String((d.send as any).mock.calls[0][1])).toMatch(/^My4MLife:/);
  });
  it.each([
    ['no smsOptIn', { prefs: { smsOptIn: false, smsOptInAt: 'x', smsReminderHour: 9, timezone: 'America/Chicago' } }],
    ['no smsOptInAt', { prefs: { smsOptIn: true, smsReminderHour: 9, timezone: 'America/Chicago' } }],
    ['bad phone', { phone: '5125550123' }],
    ['no phone', { phone: undefined }],
    ['wrong hour', { prefs: { smsOptIn: true, smsOptInAt: 'x', smsReminderHour: 10, timezone: 'America/Chicago' } }],
    ['bad timezone', { prefs: { smsOptIn: true, smsOptInAt: 'x', smsReminderHour: 9, timezone: 'Nope/Zone' } }],
  ])('skips: %s', async (_n, o) => {
    const d = mk([user(o as Partial<SmsUser>)]);
    await run(d, NOW);
    expect(d.send).not.toHaveBeenCalled();
  });
  it('never sends before 8 am or after 8 pm local', async () => {
    const early = mk([user({ prefs: { smsOptIn: true, smsOptInAt: 'x', smsReminderHour: 6, timezone: 'America/Chicago' } })]);
    await run(early, new Date('2026-12-05T12:00:00Z'));
    const late = mk([user({ prefs: { smsOptIn: true, smsOptInAt: 'x', smsReminderHour: 21, timezone: 'America/Chicago' } })]);
    await run(late, new Date('2026-12-06T03:00:00Z'));
    expect(early.send).not.toHaveBeenCalled();
    expect(late.send).not.toHaveBeenCalled();
  });
  it('honors the carrier opt-out list', async () => {
    const d = mk([user()], { optedOut: vi.fn(async () => true) });
    await run(d, NOW);
    expect(d.send).not.toHaveBeenCalled();
  });
  it('at most one text a day', async () => {
    const d = mk([user()], { claim: vi.fn(async () => false) });
    await run(d, NOW);
    expect(d.send).not.toHaveBeenCalled();
    expect((d.claim as any).mock.calls[0][1]).toBe('2026-12-05');
  });
  it('does nothing unless SEND_ENABLED is true, logs a count only', async () => {
    const d = mk([user()], { sendEnabled: false });
    await run(d, NOW);
    expect(d.send).not.toHaveBeenCalled();
    expect(d.claim).not.toHaveBeenCalled();
    expect(JSON.parse((d.log as any).mock.calls[0][0])).toEqual({ sendEnabled: false, eligible: 1 });
  });
  it('never logs a phone number or user id', async () => {
    const d = mk([user()]);
    await run(d, NOW);
    const logged = JSON.stringify((d.log as any).mock.calls);
    expect(logged).not.toContain('5125550123');
    expect(logged).not.toContain('u1');
  });
  it('localParts reads the member timezone', () => {
    expect(localParts(NOW, 'America/Chicago')).toEqual({ hour: 9, date: '2026-12-05' });
    expect(localParts(NOW, 'Bad/Zone')).toBeNull();
  });
});
