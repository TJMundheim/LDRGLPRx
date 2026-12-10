<script lang="ts">
  /** Full-screen 3-minute guided reset. Escape or Stop closes without counting; oncomplete fires once at 180s. */
  import { resetSteps, phaseAt, RESET_SECONDS } from '../calmSwitch.js';
  type Props = { onclose: () => void; oncomplete: () => void };
  const { onclose, oncomplete }: Props = $props();
  const steps = resetSteps();
  let root: HTMLDivElement | undefined = $state();
  let stopBtn: HTMLButtonElement | undefined = $state();
  let elapsed = $state(0);
  let completed = false;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p = $derived(phaseAt(elapsed));
  const step = $derived(steps[p.step]);
  const word = $derived(p.phase === 'in' ? 'In' : p.phase === 'out' ? 'Out' : '');
  const circleMs = $derived(p.phase === 'in' ? (step.inSec || 1) * 1000 : p.phase === 'out' ? (step.outSec || 1) * 1000 : 600);
  const target = $derived(p.phase === 'in' ? 1 : 0.55);

  $effect(() => { const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prev; }; });
  $effect(() => { const opener = document.activeElement; stopBtn?.focus(); return () => { (opener as HTMLElement | null)?.focus?.(); }; });
  $effect(() => {
    const t0 = Date.now();
    const id = setInterval(() => {
      elapsed = Math.min(RESET_SECONDS, (Date.now() - t0) / 1000);
      if (elapsed >= RESET_SECONDS) { clearInterval(id); if (!completed) { completed = true; oncomplete(); } }
    }, 250);
    return () => clearInterval(id);
  });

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
<div class="cr" role="dialog" aria-modal="true" aria-label="Calm Switch reset" bind:this={root} data-testid="calm-reset">
  {#if p.done}
    <h2>That's your Calm Switch.</h2>
    <p class="cr-cue">Notice your shoulders.</p>
    <button type="button" class="cr-btn" bind:this={stopBtn} onclick={onclose}>Done</button>
  {:else}
    <div class="cr-step">{step.name}</div>
    {#if !reduced}
      <div class="cr-wrap" aria-hidden="true">
        <div class="cr-circle" style="transform: scale({target}); transition-duration: {circleMs}ms"></div>
      </div>
    {/if}
    <div class="cr-count" data-testid="calm-count" aria-live="off">
      {#if word}{word} <b>{p.secondsLeft}</b>{:else}<b>{p.stepSecondsLeft}</b>{/if}
    </div>
    <p class="cr-cue">{step.cue}</p>
    <div class="cr-left">{Math.max(0, Math.ceil(RESET_SECONDS - elapsed))} seconds left</div>
    <button type="button" class="cr-btn cr-stop" bind:this={stopBtn} onclick={onclose}>Stop</button>
  {/if}
</div>

<style>
  .cr { position: fixed; inset: 0; z-index: 1000; background: var(--mc-bg); color: var(--mc-ink); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 24px 20px; box-sizing: border-box; text-align: center; overflow-y: auto; }
  .cr h2 { margin: 0; font: 700 24px var(--mc-font-display, system-ui); }
  .cr-step { font: 700 22px var(--mc-font-display, system-ui); }
  .cr-wrap { width: 220px; height: 220px; display: flex; align-items: center; justify-content: center; }
  .cr-circle { width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, var(--mc-gold-soft, #e8cf8a), var(--mc-gold)); transition-property: transform; transition-timing-function: ease-in-out; }
  .cr-count { font-size: 22px; min-height: 34px; }
  .cr-count b { font-size: 34px; }
  .cr-cue { margin: 0; font-size: 16px; max-width: 320px; line-height: 1.5; }
  .cr-left { font-size: 13px; color: var(--mc-muted); }
  .cr-btn { font-weight: 700; color: var(--mc-on-gold); background: var(--mc-gold); border: 0; border-radius: 10px; padding: 10px 28px; min-height: 48px; font-size: 16px; cursor: pointer; }
  .cr-stop { background: transparent; color: var(--mc-ink); border: 1px solid var(--mc-line); }
  .cr-btn:focus-visible { outline: none; box-shadow: var(--mc-focus); }
  @media (prefers-reduced-motion: reduce) { .cr-circle { transition: none; } }
</style>
