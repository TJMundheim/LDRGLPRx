<script lang="ts">
  /** Week-18 retake nudge (the one At Work retest date). Shows no score. Renders nothing on any error. */
  import { listMyAssessments } from '../api/operations.js';
    import { retakeDue, retakeUrl, WORK_RETAKE_DAYS, RETAKE_DAYS, isDismissed, dismissFor, type HistoryRow } from '../thenVsNow.js';

  type Props = { track?: string | null; orgCode?: string | null; familyTag?: string | null; now?: Date };
  const { track = null, orgCode = null, familyTag = null, now = new Date() }: Props = $props();

  let rows = $state<HistoryRow[]>([]);
  let hidden = $state(false);
  const store = typeof localStorage !== 'undefined' ? localStorage : null;
  $effect(() => {
    let live = true;
    hidden = store ? isDismissed(store, now) : false;
    Promise.resolve().then(() => listMyAssessments(20)).then((r) => { if (live) rows = r?.listMyAssessments ?? []; }).catch(() => { if (live) rows = []; });
    return () => { live = false; };
  });
  // After a retest exists, the next one is not "week 18" again.
  const hadRetest = $derived(rows.length > 1);
  const show = $derived(!hidden && rows.length > 0 && retakeDue(rows, now, null, hadRetest ? RETAKE_DAYS : WORK_RETAKE_DAYS));
  function dismiss() { if (store) dismissFor(store, now); hidden = true; }
</script>

{#if show}
  <div class="rr" data-testid="retake-reminder" data-track={track ?? ''}>
    <div class="rr-t">{hadRetest ? 'Time for your next MindSpan retake' : 'Time for your week 18 MindSpan retake'}</div>
    <p>It takes a few minutes, and it shows you what has moved since last time.</p>
    <a href={retakeUrl({ orgCode, familyTag })}>Retake MindSpan</a>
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
