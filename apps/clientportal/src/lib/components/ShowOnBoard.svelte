<script lang="ts">
  /** Opt-in name on the company challenge board. Off by default; nothing is sent until the member presses Save. */
  import { onMount } from 'svelte';
  import { getMyBoardPrefs, upsertMyProfile } from '../api/operations';

  let on = $state(false);
  let name = $state('');
  let first = '';
  // Family accounts never appear on the board (the Lambda skips them), so they get no switch.
  let family = $state(false);
  let touched = false;
  let saving = $state(false);
  let msg = $state('');
  let nameErr = $state('');

  onMount(async () => {
    try {
      const res: any = await getMyBoardPrefs();
      const p = (res?.data ?? res)?.getMyProfile;
      first = (p?.firstName ?? '').toString().trim().slice(0, 24);
      family = !!p?.familyTag;
      if (touched) return;
      on = p?.prefs?.showOnBoard === true;
      name = (p?.prefs?.boardName ?? p?.firstName ?? '').toString().slice(0, 24);
    } catch { /* leave defaults */ }
  });

  async function save(): Promise<void> {
    msg = '';
    nameErr = '';
    saving = true;
    try {
      const prefs = on ? { showOnBoard: true, boardName: name.trim() || first } : { showOnBoard: false };
      await upsertMyProfile({ prefs });
      msg = on ? 'Your name is on the board.' : 'Your name is off the board.';
    } catch (e) {
      const text = `${(e as any)?.errorType ?? ''} ${(e as any)?.message ?? ''}`;
      if (text.includes('BoardNameNotAllowed') || text.includes('choose a different name for the board')) {
        nameErr = 'Please choose a different name for the board.';
      } else {
        msg = 'Could not save. Try again.';
      }
    } finally {
      saving = false;
    }
  }
</script>

{#if !family}
<section class="sob card" aria-label="Challenge board name">
  <h2>Challenge board</h2>
  <label class="consent">
    <input type="checkbox" role="switch" bind:checked={on} onchange={() => (touched = true)} />
    <span>Show my name on the challenge board</span>
  </label>
  {#if on}
    <label class="field">Name to show
      <input type="text" maxlength="24" autocomplete="given-name" bind:value={name} oninput={() => (touched = true)} aria-invalid={nameErr ? 'true' : undefined} />
    </label>
    {#if nameErr}<p class="err" role="alert">{nameErr}</p>{/if}
  {/if}
  <p class="help">Coworkers in your company see this name, your challenge number and any award you win. Turn it off any time.</p>
  <button type="button" class="save" onclick={save} disabled={saving}>{saving ? 'Saving…' : 'Save board settings'}</button>
  {#if msg}<p class="msg" role="status">{msg}</p>{/if}
</section>
{/if}

<style>
  .card { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: 12px; padding: 22px 22px 24px; display: flex; flex-direction: column; gap: 14px; }
  h2 { margin: 0; color: var(--mc-ink); font-size: 1.05rem; font-weight: 700; letter-spacing: 0.02em; }
  .consent { display: flex; gap: 10px; align-items: flex-start; margin: 0; text-transform: none; letter-spacing: 0; font-size: 0.9rem; font-weight: 400; color: var(--mc-ink); line-height: 1.5; cursor: pointer; }
  .consent input { margin-top: 4px; flex-shrink: 0; width: 18px; height: 18px; }
  .field { display: flex; flex-direction: column; gap: 6px; margin: 0; text-transform: none; letter-spacing: 0; font-size: 0.88rem; font-weight: 600; color: var(--mc-ink); }
  .field input { font: inherit; font-weight: 400; padding: 10px 12px; min-height: 44px; border: 1px solid var(--mc-line); border-radius: 8px; background: var(--mc-panel); color: var(--mc-ink); }
  .help { margin: 0; font-size: 0.85rem; line-height: 1.5; color: var(--mc-ink); opacity: 0.8; }
  .save { align-self: flex-start; min-height: 44px; background: var(--mc-gold); color: var(--mc-on-gold); border: 1px solid var(--mc-gold); border-radius: 8px; padding: 10px 18px; font-size: 0.88rem; font-weight: 700; letter-spacing: 0.03em; cursor: pointer; }
  .save:disabled { opacity: 0.6; cursor: not-allowed; }
  .err { margin: 0; font-size: 0.85rem; color: var(--mc-bad, #b3261e); }
  .msg { margin: 0; font-size: 0.85rem; color: var(--mc-good-bright); }
</style>
