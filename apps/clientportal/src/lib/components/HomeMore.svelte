<script lang="ts">
  /** One "More" disclosure for the simple home. Body stays in the DOM (hidden) so nothing is removed; state persists. */
  import type { Snippet } from 'svelte';
  const KEY = 'my4m_home_more';
  const { children, work = false }: { children: Snippet; work?: boolean } = $props();
  function read(): boolean {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  }
  let open = $state(read());
  function toggle() {
    open = !open;
    try { localStorage.setItem(KEY, open ? '1' : '0'); } catch { /* storage unavailable */ }
  }
</script>

<button type="button" class="more-btn" aria-expanded={open} aria-controls="home-more-body" onclick={toggle}>
  <span>{work ? 'More: your labs, Brain Risk Map and past weeks' : 'More: your labs, Brain Risk Map, past weeks and live sessions'}</span>
  <span aria-hidden="true">{open ? '−' : '+'}</span>
</button>
<div id="home-more-body" data-testid="home-more-body" hidden={!open}>
  {@render children()}
</div>

<style>
  .more-btn { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; max-width: 640px; min-height: 44px; margin: 22px 0 8px; padding: 10px 14px; background: var(--mc-panel); border: 1px solid var(--mc-gold-line); border-radius: var(--mc-r-md); color: var(--mc-ink); font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
  [hidden] { display: none; }
</style>
