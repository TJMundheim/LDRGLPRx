<script lang="ts">
  import type { RaceEntry } from '../texasRace.js';
  import { legendOrder } from '../texasMap.js';
  const { standings }: { standings: RaceEntry[] } = $props();
  const rows = $derived(legendOrder(standings));
</script>

<ol class="lg" data-testid="race-legend">
  {#each rows as r}
    <li class:me={r.mine}>{r.rank}. {r.name}{r.mine ? ' (you)' : ''} — {Math.round(r.miles).toLocaleString('en-US')} miles</li>
  {/each}
</ol>

<style>
  .lg { list-style: none; margin: 6px 0 0; padding: 0; font-size: 13px; columns: 2; column-gap: 12px; }
  .lg li { padding: 2px 0; break-inside: avoid; }
  .lg .me { font-weight: 700; color: var(--mc-gold); }
</style>
