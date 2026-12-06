<script lang="ts">
  import { onMount } from 'svelte';
  import { listWorkRewardQueue, fulfillWorkReward } from '../../api/operations.js';
  import type { WorkRewardAdmin } from '../../api/generated.js';

  // Coordinator queue: deliver the reward by email to `deliverTo` outside the app, then mark it delivered.
  // Shown only inside the Admins tab; the server enforces the Admins guard.
  let pending = $state<WorkRewardAdmin[]>([]);
  let done = $state<WorkRewardAdmin[]>([]);
  let notes = $state<Record<string, string>>({});
  let busy = $state('');
  let error = $state('');
  let loaded = $state(false);
  const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');

  onMount(async () => {
    try { pending = (await listWorkRewardQueue({ status: 'earned', limit: 100 })).listWorkRewardQueue.items; }
    catch { error = 'Could not load the reward queue. Please retry.'; }
    loaded = true;
  });

  async function deliver(r: WorkRewardAdmin) {
    busy = r.rewardId; error = '';
    try {
      const out = (await fulfillWorkReward(r.rewardId, (notes[r.rewardId] ?? '').trim() || undefined)).fulfillWorkReward;
      pending = pending.filter((p) => p.rewardId !== r.rewardId);
      done = [out ?? { ...r, status: 'fulfilled' }, ...done];
    } catch { error = 'Could not mark it delivered. Please retry.'; }
    finally { busy = ''; }
  }
</script>

<div class="wr">
  <h3>Rewards to deliver</h3>
  {#if error}<p class="err" role="alert">{error}</p>{/if}
  {#if loaded && !error && pending.length === 0 && done.length === 0}<p class="muted">No rewards waiting.</p>{/if}
  {#each pending as r (r.rewardId)}
    <div class="row">
      <div><b>{r.firstName ?? 'Member'}</b> at {r.orgCode}: {r.rewardLabel}</div>
      <div class="muted">Earned {day(r.earnedAt)}. Deliver to {r.deliverTo ?? 'no email on file'}.</div>
      <label class="muted">Delivery note
        <input type="text" bind:value={notes[r.rewardId]} maxlength="200" />
      </label>
      <button class="gbtn" disabled={busy === r.rewardId} onclick={() => deliver(r)}>Mark delivered</button>
    </div>
  {/each}
  {#if done.length}
    <h4>Delivered</h4>
    <div data-testid="rewards-done">
      {#each done as r (r.rewardId)}<div class="muted">{r.firstName ?? 'Member'} at {r.orgCode}: {r.rewardLabel}</div>{/each}
    </div>
  {/if}
</div>

<style>
  .wr { display: flex; flex-direction: column; gap: 8px; color: var(--mc-ink); }
  h3, h4 { margin: 0; }
  .row { background: var(--mc-bg); border: 1px solid var(--mc-line); border-radius: 11px; padding: 12px 15px; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem; }
  .muted { color: var(--mc-muted); font-size: 0.78rem; }
  input { display: block; width: 100%; margin-top: 3px; padding: 6px 8px; border: 1px solid var(--mc-line); border-radius: 8px; background: var(--mc-bg); color: var(--mc-ink); }
  .gbtn { align-self: flex-start; background: var(--mc-gold); border: none; border-radius: 8px; color: var(--mc-on-gold); padding: 8px 18px; font-size: 0.78rem; font-weight: 700; }
  .gbtn:disabled { opacity: 0.5; }
  .err { color: var(--mc-crit-bright); font-size: 0.78rem; margin: 0; }
</style>
