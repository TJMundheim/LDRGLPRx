<script lang="ts">
  /** Map + legend + "see the whole map" + the one-time "you passed a town" postcard. Shown only for a ranked Texas race. */
  import type { RoutePoint, RaceEntry } from '../texasRace.js';
  import { raceSpot } from '../texasRace.js';
  import { passedTown, type Passed } from '../texasMap.js';
  import TexasMap from './TexasMap.svelte';
  import TexasRaceView from './TexasRaceView.svelte';
  import RaceLegend from './RaceLegend.svelte';
  type Props = { route: RoutePoint[]; miles: number; standings?: RaceEntry[]; who: 'team' | 'company'; seenKey: string };
  const { route, miles, standings = [], who, seenKey }: Props = $props();
  const total = $derived(route[route.length - 1].mile);
  const entries = $derived(standings.length ? standings : [{ name: `Your ${who}`, miles, mine: true }]);
  let open = $state(false);
  let card = $state<Passed | null>(null);

  $effect(() => {
    const last = raceSpot(route, miles).last;
    try { card = passedTown(localStorage, seenKey, route, last, miles); } catch { card = null; }
  });
</script>

<div class="rc" data-testid="texas-race">
  {#if card}
    <div class="rc-card" data-testid="race-postcard">
      <img class="rc-photo" src={card.next ? '/images/race/texas-highway-golden-hour.jpg' : '/images/race/galveston-beach-sunrise.jpg'} width="600" height="400" alt="" loading="lazy" onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
      <div class="rc-stamp" aria-hidden="true">TX</div>
      <p class="rc-h">Your {who} rolled into {card.town}!</p>
      <p class="rc-b">{card.next ? `Next stop: ${card.next}, ${card.milesToNext.toLocaleString('en-US')} miles.` : 'That is the finish line. Well run.'}</p>
      <button type="button" onclick={() => (card = null)}>Keep rolling</button>
    </div>
  {/if}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div class="rc-map" role="presentation" onclick={() => (open = true)}><TexasMap {route} {miles} standings={entries} {who} /></div>
  <RaceLegend standings={entries} />
  <button type="button" class="rc-open" onclick={() => (open = true)}>See the whole map</button>
  <p class="rc-note">Every 1,000 steps moves you 5 map miles. {who === 'team' ? 'Teams' : 'Companies'} move by their average, so size doesn't matter.</p>
  {#if open}<TexasRaceView {route} {miles} standings={entries} {who} onclose={() => (open = false)} />{/if}
</div>

<style>
  .rc { margin-top: 8px; }
  .rc-map { cursor: zoom-in; }
  .rc-open { margin-top: 8px; font-weight: 600; color: var(--mc-gold); background: none; border: 1px solid var(--mc-line); border-radius: 8px; padding: 8px 12px; min-height: 40px; cursor: pointer; }
  .rc-note { margin: 6px 0 0; font-size: 12px; opacity: 0.8; }
  .rc-card { position: relative; background: var(--mc-gold-tint); border: 2px dashed var(--mc-gold-line); border-radius: 10px; padding: 12px 14px 12px 54px; margin-bottom: 8px; animation: rc-in 0.5s ease-out; }
  .rc-photo { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 6px; margin: 0 0 10px; margin-left: -44px; width: calc(100% + 44px); }
  .rc-stamp { position: absolute; left: 10px; top: 10px; width: 34px; height: 34px; border: 2px solid var(--mc-gold); border-radius: 4px; color: var(--mc-gold); font: 800 13px var(--mc-font-ui, system-ui); display: grid; place-items: center; transform: rotate(-6deg); }
  .rc-h { margin: 0; font-weight: 800; font-size: 15px; }
  .rc-b { margin: 2px 0 6px; font-size: 14px; }
  .rc-card button { font-weight: 600; color: var(--mc-gold); background: none; border: 1px solid var(--mc-gold-line); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  @keyframes rc-in { from { opacity: 0; transform: translateY(8px) rotate(-1deg); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .rc-card { animation: none; } }
</style>
