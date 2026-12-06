<script lang="ts">
  /** Quarterly retake nudge: 90 days after the last MindSpan. Shows no score. Renders nothing on any error. */
  import { listMyAssessments } from '../api/operations.js';
  import { siteHref } from '../brainRiskMap.js';
  import { retakeDue, isDismissed, dismissFor, type HistoryRow } from '../thenVsNow.js';

  type Props = { track?: string | null; now?: Date };
  const { track = null, now = new Date() }: Props = $props();

  let rows = $state<HistoryRow[]>([]);
  let hidden = $state(false);
  const store = typeof localStorage !== 'undefined' ? localStorage : null;
  $effect(() => {
    let live = true;
    hidden = store ? isDismissed(store, now) : false;
    Promise.resolve().then(() => listMyAssessments(20)).then((r) => { if (live) rows = r?.listMyAssessments ?? []; }).catch(() => { if (live) rows = []; });
    return () => { live = false; };
  });
  const show = $derived(!hidden && rows.length > 0 && retakeDue(rows, now));
  function dismiss() { if (store) dismissFor(store, now); hidden = true; }
</script>

{#if show}
  <div class="rr" data-testid="retake-reminder" data-track={track ?? ''}>
    <div class="rr-t">Time for your quarterly MindSpan retake</div>
    <p>It takes a few minutes, and it shows you what has moved since last time.</p>
    <a href={siteHref('/assessment')}>Retake MindSpan</a>
    <button type="button" onclick={dismiss}>Not now</button>
  </div>
{/if}

<style>
  .rr { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; }
  .rr-t { font-weight: 600; }
  .rr p { margin: 4px 0 6px; font-size: 13px; }
  .rr a { font-weight: 600; color: var(--mc-gold); margin-right: 14px; }
  .rr button { background: none; border: 0; color: inherit; opacity: 0.7; cursor: pointer; }
</style>
