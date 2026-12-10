<script lang="ts">
  /** Full-screen race view; also the "put it on the office TV" screen. Escape or the close button dismisses. */
  import type { RoutePoint, RaceEntry } from '../texasRace.js';
  import TexasMap from './TexasMap.svelte';
  import RaceLegend from './RaceLegend.svelte';
  type Props = { route: RoutePoint[]; miles: number; standings: RaceEntry[]; who: 'team' | 'company'; onclose: () => void };
  const { route, miles, standings, who, onclose }: Props = $props();
  let root: HTMLDivElement | undefined = $state();
  let closeBtn: HTMLButtonElement | undefined = $state();
  let opener: Element | null = null;

  $effect(() => { const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prevOverflow; }; });
  $effect(() => { opener = document.activeElement; closeBtn?.focus(); return () => { (opener as HTMLElement | null)?.focus?.(); }; });

  function onkey(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); onclose(); return; }
    if (e.key !== 'Tab' || !root) return;
    const f = [...root.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
</script>

<svelte:window onkeydown={onkey} />
<div class="rv" role="dialog" aria-modal="true" aria-label="Texas map race" bind:this={root} data-testid="race-view">
  <div class="rv-top">
    <h2>Texas map race</h2>
    <button type="button" class="rv-x" aria-label="Close map" bind:this={closeBtn} onclick={onclose}>Close</button>
  </div>
  <div class="rv-map"><TexasMap {route} {miles} {standings} {who} big /></div>
  <RaceLegend {standings} />
  <p class="rv-note">Every 1,000 steps moves your {who} 5 map miles. {who === 'team' ? 'Teams' : 'Companies'} move by their average, so size doesn't matter.</p>
  <p class="rv-tv">Cast or mirror this screen to put the race on the office TV.</p>
</div>

<style>
  .rv { position: fixed; inset: 0; z-index: 1000; background: var(--mc-bg); color: var(--mc-ink); overflow-y: auto; padding: 14px 16px 28px; box-sizing: border-box; }
  .rv-top { display: flex; align-items: center; justify-content: space-between; }
  .rv h2 { margin: 0; font: 700 20px var(--mc-font-display, system-ui); }
  .rv-x { font-weight: 700; color: var(--mc-on-gold); background: var(--mc-gold); border: 0; border-radius: 8px; padding: 8px 16px; min-height: 44px; cursor: pointer; }
  .rv-map { max-width: 720px; margin: 8px auto; }
  .rv-note { margin: 10px 0 4px; font-size: 14px; }
  .rv-tv { margin: 0; font-size: 13px; color: var(--mc-muted); }
</style>
