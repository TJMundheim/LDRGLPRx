import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';

const upsert = vi.fn(async () => ({}));
const getPrefs = vi.fn(async () => ({ getMyProfile: { phone: '+15125550123', prefs: null } }));
vi.mock('../api/operations', () => ({ upsertMyProfile: (...a: unknown[]) => upsert(...(a as [])), getMySmsPrefs: () => getPrefs() }));

import SmsReminders from './SmsReminders.svelte';
import { SMS_CONSENT_TEXT } from './smsConsent';

beforeEach(() => { upsert.mockClear(); getPrefs.mockClear(); });

describe('SmsReminders', () => {
  it('is unchecked by default, shows the consent line, and writes nothing until Save', async () => {
    const { container, getByRole } = render(SmsReminders);
    expect((getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
    expect(container.textContent).toContain(SMS_CONSENT_TEXT);
    expect(container.textContent).toContain('No health details, ever.');
    expect(container.textContent).toContain('Reply STOP to quit.');
    expect(container.textContent).toContain('Msg & data rates may apply.');
    await fireEvent.click(getByRole('checkbox'));
    expect(upsert).not.toHaveBeenCalled();
  });

  it('saves opt-in with hour and timezone, never sending smsOptInAt', async () => {
    const { getByRole, getByText, container } = render(SmsReminders);
    await waitFor(() => expect(getPrefs).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    await fireEvent.click(getByRole('checkbox'));
    await fireEvent.change(container.querySelector('select')!, { target: { value: '14' } });
    await fireEvent.click(getByText('Save text settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    const arg: any = (upsert.mock.calls[0] as unknown[])[0];
    expect(arg.prefs).toMatchObject({ smsOptIn: true, smsReminderHour: 14 });
    expect(typeof arg.prefs.timezone).toBe('string');
    expect(arg.prefs.smsConsentVersion).toMatch(/^sms-consent/);
    expect(arg.prefs.smsOptInAt).toBeUndefined();
    expect(arg.phone).toBeUndefined();
  });

  it('turning it off writes smsOptIn false', async () => {
    getPrefs.mockResolvedValueOnce({ getMyProfile: { phone: '+15125550123', prefs: { smsOptIn: true, smsReminderHour: 9 } } } as never);
    const { getByRole, getByText } = render(SmsReminders);
    await waitFor(() => expect((getByRole('checkbox') as HTMLInputElement).checked).toBe(true));
    await fireEvent.click(getByRole('checkbox'));
    await fireEvent.click(getByText('Save text settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalled());
    expect((upsert.mock.calls[0] as any)[0].prefs).toEqual({ smsOptIn: false });
  });

  it('asks for a phone when none is on file and validates E.164', async () => {
    getPrefs.mockResolvedValueOnce({ getMyProfile: { phone: null, prefs: null } } as never);
    const { getByRole, getByText, container, findByPlaceholderText } = render(SmsReminders);
    await fireEvent.click(getByRole('checkbox'));
    const tel = await findByPlaceholderText('+15125550123');
    await fireEvent.input(tel, { target: { value: '5125550123' } });
    await fireEvent.click(getByText('Save text settings'));
    expect(upsert).not.toHaveBeenCalled();
    expect(container.textContent).toContain('country code');
    await fireEvent.input(tel, { target: { value: '+15125550123' } });
    await fireEvent.click(getByText('Save text settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    expect((upsert.mock.calls[0] as any)[0].phone).toBe('+15125550123');
  });
});
