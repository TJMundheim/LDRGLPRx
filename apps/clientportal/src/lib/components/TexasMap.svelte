<script lang="ts">
  /**
   * Inline SVG Texas map: the route as a road through the ten towns, one marker per team/company at its
   * map miles, yours in gold. Other markers carry their standing number; names live in the text legend.
   */
  import type { RoutePoint, RaceEntry } from '../texasRace.js';
  import { raceSpot } from '../texasRace.js';
  import { outlinePath, routePoints, pointAtMile, legendOrder, pickLabelSpot, VIEW, type Box } from '../texasMap.js';
  type Props = { route: RoutePoint[]; miles: number; standings: RaceEntry[]; who: 'team' | 'company'; big?: boolean };
  const { route, miles, standings, who, big = false }: Props = $props();

  const pts = $derived(routePoints(route));
  const total = $derived(route[route.length - 1]?.mile || 1);
  const rows = $derived(legendOrder(standings));
  const markers = $derived([...rows].sort((a, b) => Number(a.mine) - Number(b.mine)).map(r => ({ ...r, ...pointAtMile(pts, r.miles) })));
  const me = $derived(pointAtMile(pts, miles));
  const spot = $derived(raceSpot(route, miles));
  const road = $derived(pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(''));
  const done = $derived.by(() => {
    const upto = pts.filter(p => p.mile <= miles);
    return [...upto.map(p => [p.x, p.y]), [me.x, me.y]].map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');
  });
  const labelled = $derived(new Set([route[0]?.town, route[route.length - 1]?.town, spot.next ?? spot.last]));
  const who1 = $derived(who === 'team' ? 'team' : 'company');
  const label = $derived(
    `Texas map race. Your ${who1}: ${Math.round(miles).toLocaleString('en-US')} of ${total.toLocaleString('en-US')} map miles, ` +
    (spot.done ? `finished at ${spot.last}. ` : `past ${spot.last}. `) +
    `Standings: ${rows.map(r => `${r.rank}. ${r.name} ${Math.round(r.miles).toLocaleString('en-US')}`).join(', ')}.`,
  );
  const mr = $derived(big ? 12 : 9);
  const labels = $derived.by(() => {
    const obstacles = markers.map(m => ({ x: m.x, y: m.y, r: m.mine ? mr + 10 : mr + 1 }));
    const placed: Box[] = [];
    return pts.filter(p => labelled.has(p.town)).map(p => {
      const spot = pickLabelSpot(p, p.town, obstacles, VIEW, placed);
      placed.push(spot.box);
      return { town: p.town, ...spot };
    });
  });
</script>

<svg class="tm" viewBox="0 0 {VIEW.w} {VIEW.h}" role="img" aria-label={label} data-testid="texas-map">
  <path class="tm-state" d={outlinePath()} />
  <path class="tm-road-bed" d={road} />
  <path class="tm-road" d={road} />
  <path class="tm-done" d={done} />
  {#each pts as p}
    <circle class="tm-town" cx={p.x} cy={p.y} r="3.2" />

  {/each}
  {#each labels as l}<text class="tm-lab" x={l.x} y={l.y} text-anchor={l.anchor}>{l.town}</text>{/each}
  {#each markers as m}
    <g data-testid="race-marker" data-mine={m.mine} transform="translate({m.x} {m.y})">
      {#if m.mine}
        <circle class="tm-pulse" r={mr + 6} />
        <circle class="tm-me" r={mr + 4} />
        <text class="tm-me-n" y="4" text-anchor="middle">{m.rank}</text>
        <text class="tm-you" y={-(mr + 10)} text-anchor="middle">You</text>
      {:else}
        <circle class="tm-other" r={mr - 2} />
        <text class="tm-n" y="3.5" text-anchor="middle">{m.rank}</text>
      {/if}
    </g>
  {/each}
</svg>

<style>
  .tm { display: block; width: 100%; height: auto; max-height: 70vh; }
  .tm-state { fill: var(--mc-panel-2); stroke: var(--mc-line); stroke-width: 1.5; stroke-linejoin: round; }
  .tm-road-bed { fill: none; stroke: var(--mc-panel); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  .tm-road { fill: none; stroke: var(--mc-faint); stroke-width: 2.5; stroke-dasharray: 1 5; stroke-linecap: round; stroke-linejoin: round; }
  .tm-done { fill: none; stroke: var(--mc-gold); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .tm-town { fill: var(--mc-panel); stroke: var(--mc-muted); stroke-width: 1.5; }
  .tm-lab { font: 600 11px var(--mc-font-ui, system-ui); fill: var(--mc-ink); paint-order: stroke; stroke: var(--mc-panel-2); stroke-width: 3px; stroke-linejoin: round; }
  .tm-other { fill: var(--mc-info); stroke: var(--mc-panel); stroke-width: 1.5; }
  .tm-n { font: 700 9px var(--mc-font-ui, system-ui); fill: var(--mc-panel); }
  .tm-me { fill: var(--mc-gold); stroke: var(--mc-panel); stroke-width: 2.5; }
  .tm-me-n { font: 800 11px var(--mc-font-ui, system-ui); fill: var(--mc-on-gold); }
  .tm-you { font: 800 12px var(--mc-font-ui, system-ui); fill: var(--mc-gold); paint-order: stroke; stroke: var(--mc-panel-2); stroke-width: 3.5px; stroke-linejoin: round; }
  .tm-pulse { fill: var(--mc-gold); opacity: 0.25; animation: tm-pulse 2.4s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes tm-pulse { from { transform: scale(0.7); opacity: 0.45; } to { transform: scale(1.35); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .tm-pulse { animation: none; } }
</style>
