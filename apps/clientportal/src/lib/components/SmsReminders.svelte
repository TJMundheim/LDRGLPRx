<script lang="ts">
  /** Opt-in text reminders. Unchecked by default; nothing is sent to the server until the member presses Save. */
  import { onMount } from 'svelte';
  import { getMySmsPrefs, upsertMyProfile } from '../api/operations';
  import { SMS_CONSENT_TEXT, SMS_CONSENT_VERSION, E164 } from './smsConsent';

  let optIn = $state(false);
  let hour = $state(9);
  let phone = $state('');
  let hasPhone = $state(false);
  let touched = false;
  let saving = $state(false);
  let msg = $state('');
  const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8 am to 7 pm
  const label = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;

  onMount(async () => {
    try {
      const res: any = await getMySmsPrefs();
      const p = (res?.data ?? res)?.getMyProfile;
      hasPhone = !!p?.phone;
      if (!touched) optIn = p?.prefs?.smsOptIn === true;
      if (typeof p?.prefs?.smsReminderHour === 'number') hour = Math.min(19, Math.max(8, p.prefs.smsReminderHour));
    } catch { /* leave defaults */ }
  });

  async function save(): Promise<void> {
    msg = '';
    if (optIn && !hasPhone && !E164.test(phone.trim())) {
      msg = 'Enter your mobile number with country code, like +15125550123.';
      return;
    }
    saving = true;
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const prefs = optIn
        ? { smsOptIn: true, smsReminderHour: hour, timezone, smsConsentVersion: SMS_CONSENT_VERSION }
        : { smsOptIn: false };
      await upsertMyProfile({ ...(optIn && !hasPhone ? { phone: phone.trim() } : {}), prefs });
      if (optIn && !hasPhone) hasPhone = true;
      msg = optIn ? 'Reminders on.' : 'Reminders off.';
    } catch {
      msg = 'Could not save. Try again.';
    } finally {
      saving = false;
    }
  }
</script>

<section class="sms" aria-label="Text reminders">
  <h3>Text reminders</h3>
  <label class="consent">
    <input type="checkbox" bind:checked={optIn} onchange={() => (touched = true)} />
    <span>{SMS_CONSENT_TEXT}</span>
  </label>
  {#if optIn}
    {#if !hasPhone}
      <label>Mobile number
        <input type="tel" inputmode="tel" placeholder="+15125550123" bind:value={phone} />
      </label>
    {/if}
    <label>Send around
      <select bind:value={hour}>
        {#each hours as h (h)}<option value={h}>{label(h)}</option>{/each}
      </select>
    </label>
  {/if}
  <button type="button" onclick={save} disabled={saving}>Save text settings</button>
  {#if msg}<p role="status">{msg}</p>{/if}
</section>

<style>
  .sms { margin-top: 1.5rem; display: grid; gap: 0.75rem; }
  .consent { display: flex; gap: 0.5rem; align-items: flex-start; }
  select, input[type='tel'] { margin-left: 0.5rem; }
</style>
