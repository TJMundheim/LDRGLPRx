<script lang="ts">
  /** Weekly strength-snack tap + 30-second chair-stand number (work track, week 3+). Stored as Adherence rows. */
  import { recordAdherence } from '../api/operations.js';
  import { pushToast } from '../toast/toast.svelte.js';
  import {
    LADDERS, STRENGTH_ACTION, CHAIR_ACTION, STRENGTH_TARGET, STRENGTH_SAFETY, STRENGTH_INTRO,
    strengthMoveForWeek, strengthDaysThisWeek,
  } from '../strength.js';

  type Row = { userId?: string; dateActionId: string; completedAt?: string; value?: number | null; notes?: string | null };
  type Props = { entries: Row[]; weekDates: string[]; today: string; week: number; onEntries: (next: Row[]) => void };
  const { entries, weekDates, today, week, onEntries }: Props = $props();

  const days = $derived(strengthDaysThisWeek(entries, weekDates));
  const doneToday = $derived(entries.some(e => e.dateActionId === `${today}#${STRENGTH_ACTION}`));
  const moves = $derived(strengthMoveForWeek(week));
  let busy = $state(false);
  let chair = $state('');
  let chairErr = $state('');

  async function tap(): Promise<void> {
    if (busy || doneToday) return;
    busy = true;
    try {
      await recordAdherence({ date: today, actionId: STRENGTH_ACTION, completed: true } as any);
      onEntries([...entries, { userId: '', dateActionId: `${today}#${STRENGTH_ACTION}`, completedAt: new Date().toISOString() }]);
    } catch (err) {
      console.error('[StrengthCard] save failed', (err as Error)?.message ?? 'error');
      pushToast({ message: 'Could not save that — check your connection.', retry: () => tap() });
    } finally { busy = false; }
  }

  async function saveChair(): Promise<void> {
    const n = Number(chair.trim());
    if (!/^\d+$/.test(chair.trim()) || n < 0 || n > 60) { chairErr = 'Enter the number of stands, 0 to 60.'; return; }
    chairErr = '';
    busy = true;
    try {
      await recordAdherence({ date: today, actionId: CHAIR_ACTION, completed: true, value: n, notes: JSON.stringify({ source: 'manual' }) } as any);
      onEntries([...entries.filter(e => e.dateActionId !== `${today}#${CHAIR_ACTION}`),
        { userId: '', dateActionId: `${today}#${CHAIR_ACTION}`, completedAt: new Date().toISOString(), value: n }]);
      chair = '';
    } catch (err) {
      console.error('[StrengthCard] chair save failed', (err as Error)?.message ?? 'error');
      pushToast({ message: 'Could not save that — check your connection.', retry: () => saveChair() });
    } finally { busy = false; }
  }
</script>

<div class="zoomcard sc" data-testid="strength-card">
  <div class="zt">Strength days this week: {days} of {STRENGTH_TARGET}</div>
  <button type="button" class="sbtn" data-testid="strength-tap" onclick={tap} disabled={busy || doneToday}>
    {doneToday ? '✓ Done today' : 'I did a strength snack today'}
  </button>
  <details class="sd">
    <summary>{moves.length === 1 ? `This week's move: ${LADDERS[moves[0]].title}` : "This week's moves"} and its rungs</summary>
    <p class="zm">{STRENGTH_INTRO}</p>
    {#each moves as m}
      <div class="zm"><b>{LADDERS[m].title}</b></div>
      <ol class="zm">{#each LADDERS[m].rungs as r}<li>{r}</li>{/each}</ol>
      {#if LADDERS[m].note}<p class="zm">{LADDERS[m].note}</p>{/if}
    {/each}
    <p class="zm">{STRENGTH_SAFETY}</p>
  </details>
  <div class="chair">
    <label for="chair-in">30-second chair stand: how many stands in 30 seconds?</label>
    <div class="row">
      <input id="chair-in" data-testid="chair-input" type="text" inputmode="numeric" autocomplete="off" bind:value={chair} />
      <button type="button" class="sbtn" data-testid="chair-save" onclick={saveChair} disabled={busy}>Save</button>
    </div>
    {#if chairErr}<small role="alert">{chairErr}</small>{/if}
  </div>
</div>

<style>
  .sc { margin: 0 0 12px; }
  .sbtn { min-height: 44px; padding: 0 16px; border: none; border-radius: 9px; background: var(--mc-gold); color: var(--mc-on-gold); font-weight: 700; cursor: pointer; margin-top: 8px; }
  .sbtn:disabled { opacity: .6; cursor: default; }
  .sd { margin-top: 10px; font-size: 13px; color: var(--mc-muted); }
  .sd summary { cursor: pointer; min-height: 32px; }
  .chair { margin-top: 12px; font-size: 12px; color: var(--mc-muted); }
  .row { display: flex; gap: 8px; align-items: center; }
  .row input { min-height: 44px; width: 90px; padding: 0 10px; font-size: 16px; background: var(--mc-panel-raised); border: 1px solid var(--mc-line); border-radius: 8px; color: var(--mc-ink); box-sizing: border-box; }
  small { color: var(--mc-crit-bright); }
</style>
