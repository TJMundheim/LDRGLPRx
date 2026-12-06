<script lang="ts">
  import { onMount } from 'svelte';
  import { listMyWorkPoints, listMyWorkRewards } from '../api/operations.js';
  import type { WorkRewardMine } from '../api/generated.js';
  import { nextPointsMilestone, type PlanMilestone } from './workRewardPlan.js';

  // `plan` is the org's milestone list when the app can read it; without it the card simply omits "next up".
  let { orgCode = null, plan = [] }: { orgCode?: string | null; plan?: PlanMilestone[] } = $props();

  let total = $state(0);
  let rows = $state(0);
  let rewards = $state<WorkRewardMine[]>([]);
  const next = $derived(nextPointsMilestone(total, plan));
  const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

  onMount(async () => {
    if (!orgCode) return;
    try {
      // NOTE: listMyWorkPoints has no nextToken (schema.graphql:740, plain list). 500 rows covers 100+ days of full participation; paginate if the API grows a cursor.
      const [p, r] = await Promise.all([listMyWorkPoints(500), listMyWorkRewards()]);
      const list = p.listMyWorkPoints ?? [];
      total = list.reduce((s, e) => s + e.points, 0);
      rows = list.length;
      rewards = r.listMyWorkRewards ?? [];
    } catch { rows = 0; }
  });
</script>

{#if orgCode && rows > 0}
  <section class="pc" aria-label="Your points">
    <h3>Your points</h3>
    <p class="big" data-testid="points-total">{total} points</p>
    <p class="muted">You earn points for showing up: finishing your assessment, counting your days, reading a lesson and taking part in a challenge. Never for how your body does.</p>
    {#if next}
      <p data-testid="next-milestone">{next.remaining} more points to your next reward: {next.rewardLabel}.</p>
    {/if}
    {#each rewards as r (r.rewardId)}
      <p class="reward">{r.rewardLabel}: {r.status === 'fulfilled' ? `delivered ${day(r.fulfilledAt)}` : `earned ${day(r.earnedAt)}, on its way to you by email`}</p>
    {/each}
    <p class="muted priv">Your company never sees who earned what.</p>
  </section>
{/if}

<style>
  .pc { background: var(--mc-bg); border: 1px solid var(--mc-line); border-radius: 12px; padding: 14px 16px; margin: 12px 0; color: var(--mc-ink); }
  h3 { margin: 0 0 4px; font-size: 0.95rem; }
  .big { margin: 0 0 6px; font-size: 1.4rem; font-weight: 800; }
  p { margin: 6px 0; font-size: 0.85rem; }
  .muted { color: var(--mc-muted); font-size: 0.78rem; }
  .reward { font-weight: 600; }
  .priv { margin-bottom: 0; }
</style>
