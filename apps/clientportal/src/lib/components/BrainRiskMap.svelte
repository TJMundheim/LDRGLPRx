<script lang="ts">
  /** Brain Risk Map — plain list, educator voice, ONE next-step card at the bottom. */
  import { brainRiskMap, siteHref, type BrainRiskMember } from '../brainRiskMap.js';

  type Props = { member: BrainRiskMember };
  const { member }: Props = $props();

  const map = $derived(brainRiskMap(member));
  const MARK: Record<string, string> = { flagged: 'Worth a look', known: 'Looks good', unknown: 'Not yet known' };
</script>

<section class="brm" aria-labelledby="brm-h">
  <h2 id="brm-h" class="brm-h">Your Brain Risk Map</h2>
  <p class="brm-sub">The 2024 Lancet Commission found these 14 things account for about 45% of dementia risk worldwide. Here's where you stand.</p>
  <ul class="brm-list">
    {#each map.factors as f (f.key)}
      <li class="brm-row {f.status}" data-status={f.status}>
        <div class="brm-top"><strong>{f.label}</strong><span class="brm-pill">{MARK[f.status]}</span></div>
        <div class="brm-why">{f.plainWhy}</div>
        <div class="brm-src">{f.sourceNote}</div>
      </li>
    {/each}
  </ul>
  <div class="brm-card" data-kind={map.card.kind}>
    <div class="brm-ct">{map.card.title}</div>
    <p>{map.card.body}</p>
    {#if map.card.href && map.card.ctaLabel}
      <a class="brm-cta" href={siteHref(map.card.href)}>{map.card.ctaLabel}</a>
    {/if}
  </div>
</section>

<style>
  .brm { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 14px; margin: 14px 0; }
  .brm-h { margin: 0 0 4px; font-size: 18px; }
  .brm-sub { margin: 0 0 10px; font-size: 13px; opacity: .85; }
  .brm-list { list-style: none; margin: 0; padding: 0; }
  .brm-row { padding: 8px 0; border-top: 1px solid var(--mc-line-soft); font-size: 13px; }
  .brm-top { display: flex; justify-content: space-between; gap: 8px; }
  .brm-pill { font-size: 11px; opacity: .8; white-space: nowrap; }
  .flagged .brm-pill { color: var(--mc-gold); font-weight: 600; opacity: 1; }
  .brm-why { margin-top: 2px; }
  .brm-src { margin-top: 2px; font-size: 11px; opacity: .65; }
  .brm-card { margin-top: 12px; padding: 12px; border: 1px solid var(--mc-gold); border-radius: var(--mc-r-md); }
  .brm-ct { font-weight: 600; margin-bottom: 4px; }
  .brm-card p { margin: 0 0 8px; font-size: 13px; }
  .brm-cta { display: inline-block; font-weight: 600; color: var(--mc-gold); }
</style>
