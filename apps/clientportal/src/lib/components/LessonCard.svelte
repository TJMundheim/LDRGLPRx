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
  .lc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 12px 14px; margin: 0 0 12px; font-size: 14px; }
  .lc-k { font-size: 12px; opacity: .7; }
  .lc-t { font-weight: 600; margin: 2px 0 6px; }
  .lc p { margin: 0 0 8px; }
  .lc-more { opacity: .75; }
  .lc-read { font-weight: 600; }
</style>
