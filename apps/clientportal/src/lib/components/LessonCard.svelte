<script lang="ts">
  /**
   * Two-minute lesson under the weekly focus (weeks 1 to 18). Renders nothing
   * unless the lesson for the week is approved (see content/lessons.ts).
   * "Mark as read" records adherence id lesson-NN. Optional `entries` lets the
   * parent pass already-loaded adherence rows so a read lesson shows "Read".
   */
  import { recordAdherence } from '../api/operations.js';
  import { pushToast } from '../toast/toast.svelte.js';
  import { lessonForWeek, lessonActionId, LESSON_READ_MORE } from '../content/lessons.js';

  type Props = { week: number; entries?: { dateActionId?: string | null }[] };
  const { week, entries = [] }: Props = $props();

  const lesson = $derived(week >= 1 && week <= 18 ? lessonForWeek(week) : null);
  const actionId = $derived(lessonActionId(week));
  let justRead = $state(false);
  let busy = $state(false);
  const isRead = $derived(justRead || entries.some((e) => (e.dateActionId ?? '').endsWith(`#${actionId}`)));

  function today(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  async function markRead() {
    busy = true;
    try {
      await recordAdherence({ date: today(), actionId, completed: true });
      justRead = true;
    } catch {
      pushToast({ message: 'Could not save that — check your connection.', retry: markRead });
    } finally { busy = false; }
  }
</script>

{#if lesson}
  <div class="lc" data-testid="lesson-card">
    <div class="lc-k">Two-minute lesson · {lesson.pillar}</div>
    <div class="lc-t">{lesson.title}</div>
    {#each lesson.body.split('\n\n') as para}<p>{para}</p>{/each}
    <p><b>Try it:</b> {lesson.tryIt}</p>
    <p class="lc-more">{LESSON_READ_MORE}</p>
    {#if isRead}<div class="lc-read">Read</div>
    {:else}<button type="button" disabled={busy} onclick={markRead}>Mark as read</button>{/if}
  </div>
{/if}

<style>
  /* Warm reading card: gold rule, serif title, readable body (TJ 2026-12-10 "sterile" walk). */
  .lc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-left: 4px solid var(--mc-gold-soft); border-radius: var(--mc-r-md); padding: 14px 16px; margin: 0 0 12px; font-size: 15px; line-height: 1.55; color: var(--mc-ink); max-width: 640px; box-shadow: var(--mc-shadow-sm); }
  .lc-k { font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--mc-gold); }
  .lc-t { font-family: var(--mc-font-display); font-size: 19px; font-weight: 700; line-height: 1.25; margin: 4px 0 8px; }
  .lc p { margin: 0 0 10px; }
  .lc-more { color: var(--mc-muted); font-size: 14px; }
  .lc-read { font-weight: 600; color: var(--mc-good-bright); }
  .lc button { min-height: 44px; padding: 0 18px; border: 1px solid var(--mc-gold-line); border-radius: 9px; background: var(--mc-gold-tint); color: var(--mc-gold-dim); font-size: 14px; font-weight: 700; cursor: pointer; }
  .lc button:disabled { opacity: .6; cursor: default; }
</style>
