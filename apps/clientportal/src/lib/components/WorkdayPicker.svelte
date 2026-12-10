<script lang="ts">
  /** "When does your workday start?" — one-tap card (mode=card) or a select inside More (mode=change). Private. */
  import { WORKDAY_OPTIONS, type WorkdayKey } from '../workday.js';
  type Props = { mode: 'card' | 'change'; value?: WorkdayKey | null; onPick: (k: WorkdayKey) => void };
  const { mode, value = null, onPick }: Props = $props();
</script>

{#if mode === 'card'}
  <div class="zoomcard wd" data-testid="workday-card">
    <div class="zt">When does your workday start?</div>
    <div class="zm">This sets your light and walk tips. It is private. Your employer never sees it.</div>
    <div class="opts">
      {#each WORKDAY_OPTIONS as o}
        <button type="button" class="opt" onclick={() => onPick(o.key)}>{o.label}</button>
      {/each}
    </div>
  </div>
{:else}
  <label class="wdc">
    <span>When does your workday start? (private)</span>
    <select data-testid="workday-change" value={value ?? ''} onchange={(e) => onPick((e.currentTarget as HTMLSelectElement).value as WorkdayKey)}>
      {#if !value}<option value="" disabled>Choose one</option>{/if}
      {#each WORKDAY_OPTIONS as o}<option value={o.key}>{o.label}</option>{/each}
    </select>
  </label>
{/if}

<style>
  /* Own card look: MissionControl's .zoomcard styles are scoped and never reached this child (2026-12-10). */
  .wd { margin: 0 0 12px; background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 14px 16px; max-width: 640px; box-shadow: var(--mc-shadow-sm); }
  .wd .zt { font-family: var(--mc-font-display); font-size: 17px; font-weight: 700; color: var(--mc-ink); }
  .wd .zm { font-size: 13px; color: var(--mc-muted); margin-top: 4px; line-height: 1.5; }
  .opts { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
  .opt { min-height: 44px; padding: 0 14px; text-align: left; border: 1px solid var(--mc-gold-line); border-radius: 9px; background: var(--mc-panel-raised); color: var(--mc-ink); font-size: 14px; font-weight: 600; cursor: pointer; }
  .wdc { display: flex; flex-direction: column; gap: 4px; margin: 10px 0; font-size: 12px; color: var(--mc-muted); max-width: 640px; }
  .wdc select { min-height: 44px; font-size: 16px; background: var(--mc-panel-raised); color: var(--mc-ink); border: 1px solid var(--mc-line); border-radius: 8px; padding: 0 10px; }
</style>
