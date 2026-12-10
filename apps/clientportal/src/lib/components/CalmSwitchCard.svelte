<script lang="ts">
  /** Home-screen Calm Switch card (bonus only: no streaks, no server; local tally in localStorage). */
  import CalmSwitchReset from './CalmSwitchReset.svelte';
  import { PRACTICES, CALM_LINE, recordReset, resetsThisWeek } from '../calmSwitch.js';
  let open = $state(false);
  let showAll = $state(false);
  let tally = $state(resetsThisWeek());
  function done() { recordReset(); tally = resetsThisWeek(); }
</script>

<section class="cs" data-testid="calm-switch-card" aria-labelledby="cs-title">
  <h3 id="cs-title">Your Calm Switch</h3>
  <p class="cs-line">{CALM_LINE}</p>
  <button type="button" class="cs-go" onclick={() => { open = true; }}>Start a 3-minute reset</button>
  <div class="cs-foot">
    <span>Resets this week: {tally}</span>
    <button type="button" class="cs-all" aria-expanded={showAll} onclick={() => { showAll = !showAll; }}>See all 9 ways</button>
  </div>
  {#if showAll}
    <ul class="cs-list">
      {#each PRACTICES as p}
        <li><b>{p.name}</b> <span class="cs-meta">{p.fourM} · {p.time}</span><br />{p.how}</li>
      {/each}
    </ul>
  {/if}
</section>
{#if open}<CalmSwitchReset onclose={() => { open = false; }} oncomplete={done} />{/if}

<style>
  .cs { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-lg); padding: 16px 18px; margin: 12px 0; max-width: 640px; box-shadow: var(--mc-shadow-sm); }
  .cs h3 { margin: 0; font: 700 18px var(--mc-font-display, system-ui); color: var(--mc-ink); }
  .cs-line { margin: 4px 0 12px; font-size: 14px; line-height: 1.5; color: var(--mc-ink); }
  .cs-go { display: block; width: 100%; min-height: 48px; border: 2px solid var(--mc-gold); border-radius: 10px; background: transparent; color: var(--mc-ink); font-size: 16px; font-weight: 700; cursor: pointer; }
  .cs-go:focus-visible, .cs-all:focus-visible { outline: none; box-shadow: var(--mc-focus); }
  .cs-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 10px; font-size: 13px; color: var(--mc-muted); }
  .cs-all { background: none; border: 0; color: var(--mc-ink); text-decoration: underline; font-size: 13px; min-height: 44px; cursor: pointer; }
  .cs-list { margin: 6px 0 0; padding-left: 18px; font-size: 14px; line-height: 1.5; color: var(--mc-ink); }
  .cs-list li { margin-bottom: 10px; }
  .cs-meta { font-size: 12px; color: var(--mc-muted); white-space: nowrap; }
</style>
