<script lang="ts">
  /**
   * Mount point for the At Work employee-app cards. Renders nothing for ordinary
   * members and makes no network call. The only fetch here is the org reward plan (once, company
   * members only); every card otherwise fetches its own data.
   * Feature tasks replace only their own stub file.
   */
  import { workCardsFor } from '../workExtras.js';
  import { getMyWorkRewardPlan } from '../api/operations.js';
  import type { PlanMilestone } from './workRewardPlan.js';
  import ThenVsNowCard from './ThenVsNowCard.svelte';
  import RetakeReminderCard from './RetakeReminderCard.svelte';
  import BadgeShelf from './BadgeShelf.svelte';
  import PointsCard from './PointsCard.svelte';
  import HelpParentCard from './HelpParentCard.svelte';
  import SpouseInviteCard from './SpouseInviteCard.svelte';
  import TeamChallengeCard from './TeamChallengeCard.svelte';

  type Props = {
    track?: string | null; orgCode?: string | null; familyTag?: string | null; familyKind?: string | null;
    entries?: { dateActionId?: string | null }[]; createdAt?: Date | string | null; now?: Date | string;
  };
  const { track = null, orgCode = null, familyTag = null, familyKind = null, entries = [], createdAt = null, now = new Date() }: Props = $props();
  const cards = $derived(workCardsFor({ track, orgCode, familyTag }));

  let plan = $state<PlanMilestone[]>([]);
  let planFor: string | null = null;
  // Fetch the org plan once per org code; a failure just means no "next up" line.
  $effect(() => {
    if (!cards.includes('PointsCard') || !orgCode || planFor === orgCode) return;
    planFor = orgCode;
    getMyWorkRewardPlan()
      .then((r) => {
        const p = r?.getMyWorkRewardPlan;
        plan = p && p.active ? (p.milestones as PlanMilestone[]) : [];
      })
      .catch(() => { plan = []; });
  });
</script>

{#if cards.length}
  <div data-testid="work-extras" data-cards={cards.join(',')}>
    {#if cards.includes('ThenVsNowCard')}<ThenVsNowCard />{/if}
    {#if cards.includes('RetakeReminderCard')}<RetakeReminderCard {track} {orgCode} {familyTag} />{/if}
    {#if cards.includes('BadgeShelf')}<BadgeShelf {entries} createdAt={createdAt ?? ''} {now} />{/if}
    {#if cards.includes('PointsCard')}<PointsCard {orgCode} {plan} />{/if}
    {#if cards.includes('HelpParentCard')}<HelpParentCard {familyKind} hasCompany={!!orgCode} />{/if}
    {#if cards.includes('SpouseInviteCard')}<SpouseInviteCard {familyKind} hasCompany={!!orgCode} />{/if}
    {#if cards.includes('TeamChallengeCard')}<TeamChallengeCard {orgCode} />{/if}
  </div>
{/if}
