<script lang="ts">
  /** Horizontal Texas route: a dot per town placed by mile, a gold marker for you, only start and finish labelled. */
  import type { RoutePoint } from '../texasRace.js';
  type Props = { route: RoutePoint[]; miles: number; who: 'team' | 'company' };
  const { route, miles, who }: Props = $props();
  const total = $derived(route[route.length - 1].mile || 1);
  const pct = $derived(Math.min(100, Math.max(0, (miles / total) * 100)));
  const label = $derived(`Your ${who}: ${Math.round(miles).toLocaleString('en-US')} of ${total.toLocaleString('en-US')} map miles`);
</script>

<div class="tr" data-testid="texas-route">
  <div class="tr-bar" role="img" aria-label={label}>
    <span class="tr-line"></span>
    {#each route as p}<span class="tr-dot" style="left:{(p.mile / total) * 100}%"></span>{/each}
    <span class="tr-me" style="left:{pct}%"></span>
  </div>
  <div class="tr-ends"><span>{route[0].town}</span><span>{route[route.length - 1].town}</span></div>
  <p class="tr-note">Every 1,000 steps moves you 5 map miles. {who === 'team' ? 'Teams' : 'Companies'} move by their average, so size doesn't matter.</p>
</div>

<style>
  .tr { margin-top: 8px; }
  .tr-bar { position: relative; height: 18px; margin: 0 8px; }
  .tr-line { position: absolute; left: 0; right: 0; top: 8px; height: 2px; background: var(--mc-line); }
  .tr-dot { position: absolute; top: 5px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: var(--mc-panel); border: 1px solid var(--mc-line); }
  .tr-me { position: absolute; top: 2px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--mc-gold); border: 2px solid var(--mc-panel); }
  .tr-ends { display: flex; justify-content: space-between; font-size: 12px; margin: 2px 8px 0; }
  .tr-note { margin: 4px 0 0; font-size: 12px; opacity: 0.8; }
</style>
