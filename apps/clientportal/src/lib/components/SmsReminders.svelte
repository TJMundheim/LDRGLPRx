<script lang="ts">
  /** Opt-in text reminders. Unchecked by default; nothing is sent to the server until the member presses Save. */
  import { onMount } from 'svelte';
  import { getMySmsPrefs, upsertMyProfile } from '../api/operations';
  import { SMS_CONSENT_TEXT, SMS_CONSENT_VERSION, toE164 } from './smsConsent';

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
    const e164 = optIn && !hasPhone ? toE164(phone) : null;
    if (optIn && !hasPhone && !e164) {
      msg = 'Enter your mobile number, like (512) 555-0123.';
      return;
    }
    saving = true;
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const prefs = optIn
        ? { smsOptIn: true, smsReminderHour: hour, timezone, smsConsentVersion: SMS_CONSENT_VERSION }
        : { smsOptIn: false };
      await upsertMyProfile({ ...(e164 ? { phone: e164 } : {}), prefs });
      if (optIn && !hasPhone) hasPhone = true;
      msg = optIn ? 'Reminders on.' : 'Reminders off.';
    } catch {
      msg = 'Could not save. Try again.';
    } finally {
      saving = false;
    }
  }
</script>

<section class="sms card" aria-label="Text reminders">
  <h2>Text reminders</h2>
  <label class="consent">
    <input type="checkbox" bind:checked={optIn} onchange={() => (touched = true)} />
    <span>{SMS_CONSENT_TEXT}</span>
  </label>
  {#if optIn}
    {#if !hasPhone}
      <label class="field">Your mobile number
        <input type="tel" inputmode="tel" autocomplete="tel" placeholder="(512) 555-0123" bind:value={phone} />
      </label>
    {/if}
    <label class="field">Send around
      <select bind:value={hour}>
        {#each hours as h (h)}<option value={h}>{label(h)}</option>{/each}
      </select>
    </label>
  {/if}
  <button type="button" class="save" onclick={save} disabled={saving}>{saving ? 'Saving…' : 'Save text settings'}</button>
  {#if msg}<p class="msg" role="status">{msg}</p>{/if}
</section>

<style>
  .card {
    background: var(--mc-panel);
    border: 1px solid var(--mc-line);
    border-radius: 12px;
    padding: 22px 22px 24px;
    display: flex; flex-direction: column; gap: 14px;
  }
  h2 { margin: 0; color: var(--mc-ink); font-size: 1.05rem; font-weight: 700; letter-spacing: 0.02em; }
  .consent {
    display: flex; gap: 10px; align-items: flex-start;
    margin: 0; text-transform: none; letter-spacing: 0; font-size: 0.9rem; font-weight: 400;
    color: var(--mc-ink); line-height: 1.5; cursor: pointer;
  }
  .consent input { margin-top: 4px; flex-shrink: 0; width: 18px; height: 18px; }
  .field {
    display: flex; flex-direction: column; gap: 6px; margin: 0;
    text-transform: none; letter-spacing: 0; font-size: 0.88rem; font-weight: 600; color: var(--mc-ink);
  }
  .field input, .field select {
    font: inherit; font-weight: 400; padding: 10px 12px; min-height: 44px;
    border: 1px solid var(--mc-line); border-radius: 8px; background: var(--mc-panel); color: var(--mc-ink);
  }
  .save {
    align-self: flex-start; min-height: 44px;
    background: var(--mc-gold); color: var(--mc-on-gold);
    border: 1px solid var(--mc-gold); border-radius: 8px;
    padding: 10px 18px; font-size: 0.88rem; font-weight: 700; letter-spacing: 0.03em; cursor: pointer;
  }
  .save:hover:not(:disabled) { background: var(--mc-gold-dim); border-color: var(--mc-gold-dim); }
  .save:disabled { opacity: 0.6; cursor: not-allowed; }
  .msg { margin: 0; font-size: 0.85rem; color: var(--mc-good-bright); }
</style>
