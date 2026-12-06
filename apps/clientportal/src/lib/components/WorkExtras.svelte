<script lang="ts">
  /**
   * Mount point for the At Work employee-app cards. Renders nothing for ordinary
   * members and makes no network call itself; each card fetches its own data.
   * Feature tasks replace only their own stub file.
   */
  import { workCardsFor } from '../workExtras.js';
  import ThenVsNowCard from './ThenVsNowCard.svelte';
  import RetakeReminderCard from './RetakeReminderCard.svelte';
  import BadgeShelf from './BadgeShelf.svelte';
  import PointsCard from './PointsCard.svelte';
  import HelpParentCard from './HelpParentCard.svelte';
  import SpouseInviteCard from './SpouseInviteCard.svelte';
  import TeamChallengeCard from './TeamChallengeCard.svelte';

  type Props = { track?: string | null; orgCode?: string | null; familyTag?: string | null; familyKind?: string | null };
  const { track = null, orgCode = null, familyTag = null, familyKind = null }: Props = $props();
  const cards = $derived(workCardsFor({ track, orgCode, familyTag }));
</script>

{#if cards.length}
  <div data-testid="work-extras" data-cards={cards.join(',')}>
    {#if cards.includes('ThenVsNowCard')}<ThenVsNowCard />{/if}
    {#if cards.includes('RetakeReminderCard')}<RetakeReminderCard {track} />{/if}
    {#if cards.includes('BadgeShelf')}<BadgeShelf />{/if}
    {#if cards.includes('PointsCard')}<PointsCard {orgCode} />{/if}
    {#if cards.includes('HelpParentCard')}<HelpParentCard {familyKind} />{/if}
    {#if cards.includes('SpouseInviteCard')}<SpouseInviteCard {familyKind} />{/if}
    {#if cards.includes('TeamChallengeCard')}<TeamChallengeCard {orgCode} />{/if}
  </div>
{/if}
