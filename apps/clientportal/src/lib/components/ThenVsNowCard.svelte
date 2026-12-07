<script lang="ts">
  /** Then vs now: first and latest dated MindSpan, in plain words. Renders nothing on no data or any error. */
  import { listMyAssessments } from '../api/operations.js';
  import { compareAssessments, thenVsNowWords, type HistoryRow } from '../thenVsNow.js';

  let rows = $state<HistoryRow[]>([]);
  $effect(() => {
    let live = true;
    Promise.resolve().then(() => listMyAssessments(20)).then((r) => { if (live) rows = r?.listMyAssessments ?? []; }).catch(() => { if (live) rows = []; });
    return () => { live = false; };
  });
  const cmp = $derived(compareAssessments(rows));
  const words = $derived(thenVsNowWords(cmp, 'week18'));
  const sameDay = $derived(!!cmp.first && !!cmp.latest && day(cmp.first) === day(cmp.latest));
  const day = (r?: HistoryRow) => (r ? new Date(r.takenAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '');
</script>

{#if cmp.enough && !sameDay}
  <div class="tvn" data-testid="then-vs-now">
    <div class="tvn-cols">
      <div><div class="tvn-k">Then</div><div class="tvn-d">{day(cmp.first)}</div><div class="tvn-v">{cmp.first?.score == null ? '—' : Math.round(cmp.first.score)}</div></div>
      <div><div class="tvn-k">Now</div><div class="tvn-d">{day(cmp.latest)}</div><div class="tvn-v">{cmp.latest?.score == null ? '—' : Math.round(cmp.latest.score)}</div></div>
    </div>
    <div class="tvn-lb">Lower is better</div>
    <p class="tvn-h">{words.headline}</p>
    {#if words.lines.length}<ul>{#each words.lines as l}<li>{l}</li>{/each}</ul>{/if}
  </div>
{:else if rows.length >= 1}
  <div class="tvn" data-testid="then-vs-now-baseline">
    <div class="tvn-k">Your starting point</div>
    <div class="tvn-d">{day(cmp.first ?? rows[0])}</div>
    <p class="tvn-h">Your baseline is saved. Retake in week 18 to see what moved.</p>
  </div>
{/if}

<style>
  .tvn { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 12px 14px; margin: 10px 0; font-size: 14px; }
  .tvn-cols { display: flex; gap: 32px; }
  .tvn-k { font-weight: 600; }
  .tvn-d { font-size: 12px; opacity: 0.7; }
  .tvn-v { font-size: 28px; font-weight: 700; }
  .tvn-lb { font-size: 12px; opacity: 0.7; margin-top: 4px; }
  .tvn-h { margin: 8px 0 4px; }
  ul { margin: 0; padding-left: 18px; font-size: 13px; }
</style>
