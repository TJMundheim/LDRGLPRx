<script lang="ts">
  /**
   * WorkHero — top of the At Work employee home (TJ 2026-12-10: "sterile and
   * clinical" → warm, personal, one clear first action).
   *
   * Week photo slot: shows /images/weeks/week-NN.jpg when TJ's photo exists.
   * The gradient band is always underneath, so a missing photo just leaves a
   * tasteful color header with the week name — the <img> is removed on error,
   * never a broken-image icon. Photo is decorative (alt=""); the week name is text.
   * Work track only; consumer/Protégé members never render this.
   */
  import type { HeroModel } from '../workHome.js';
  type Props = { model: HeroModel; greeting: string; dateLine: string; onCta: () => void };
  const { model, greeting, dateLine, onCta }: Props = $props();

  let imgFailed = $state(false);
  let imgLoaded = $state(false);
  // A new week means a new photo to try.
  let lastSrc = '';
  $effect(() => { if (model.image !== lastSrc) { lastSrc = model.image ?? ''; imgFailed = false; imgLoaded = false; } });
  const showImg = $derived(!!model.image && !imgFailed);
  const segments = $derived(model.week <= 18 ? Array.from({ length: 18 }, (_, i) => i + 1) : []);
</script>

<section class="wh" data-testid="work-hero" aria-labelledby="wh-greet">
  <div class="wh-band tone-{model.tone}" class:has-photo={imgLoaded} data-testid="work-hero-band">
    {#if showImg}
      <img src={model.image} alt="" loading="lazy" decoding="async" width="804" height="320"
        class:ok={imgLoaded} onload={() => { imgLoaded = true; }} onerror={() => { imgFailed = true; }} />
    {/if}
    <span class="wh-num" aria-hidden="true">{String(model.week).padStart(2, '0')}</span>
    <div class="wh-band-text">
      <div class="wh-eyebrow">{model.weekLabel}</div>
      <div class="wh-name">{model.weekName}</div>
    </div>
  </div>

  <div class="wh-body">
    <h1 class="head" id="wh-greet">{greeting}</h1>
    <p class="sub">{dateLine}</p>
    {#if model.welcome}
      <p class="wh-welcome">Welcome aboard. One small habit this week, and logging it takes about a minute a day.</p>
    {/if}
    {#if model.moveLine}
      <p class="wh-move"><span>This week</span>{model.moveLine}</p>
    {/if}
    <button type="button" class="wh-cta" onclick={onCta}>{model.ctaLabel}</button>
    <div class="wh-prog">
      {#if segments.length}
        <div class="wh-ticks" role="img" aria-label={model.weekLabel}>
          {#each segments as s}<i class:done={s < model.week} class:now={s === model.week}></i>{/each}
        </div>
      {/if}
      <span class="wh-streak" class:on={model.streak > 0}>{model.streakLabel}</span>
    </div>
  </div>
</section>

<style>
  .wh { background: var(--mc-panel); border: 1px solid var(--mc-gold-line); border-radius: var(--mc-r-lg); overflow: hidden; margin: 4px 0 6px; max-width: 640px; box-shadow: var(--mc-shadow); }

  /* Band: gradient underlay always; photo (when present) fades in on top; scrim keeps white text readable. */
  .wh-band { position: relative; min-height: 148px; display: flex; align-items: flex-end; padding: 16px 18px; color: #fff; isolation: isolate; overflow: hidden; }
  .wh-band::before { content: ''; position: absolute; inset: 0; z-index: -2; background: radial-gradient(120% 95% at 100% 0%, rgba(212, 175, 90, .45) 0%, rgba(212, 175, 90, 0) 60%), var(--wh-grad); }
  .wh-band::after { content: ''; position: absolute; inset: 0; z-index: 0; background: linear-gradient(180deg, rgba(8, 16, 32, 0) 35%, rgba(8, 16, 32, .62) 100%); }
  .tone-mitigate { --wh-grad: linear-gradient(140deg, #155e63 0%, #0b1f3a 100%); }
  .tone-muscle { --wh-grad: linear-gradient(140deg, #24603f 0%, #0b1f3a 100%); }
  .tone-motivate { --wh-grad: linear-gradient(140deg, #7a2e3b 0%, #2b1838 100%); }
  .tone-mind { --wh-grad: linear-gradient(140deg, #0b1f3a 0%, #5f490c 100%); }
  .wh-band img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; opacity: 0; transition: opacity .4s ease; }
  .wh-band img.ok { opacity: 1; }
  .wh-num { position: absolute; right: 10px; top: -14px; z-index: 0; font-family: var(--mc-font-display); font-size: 112px; font-weight: 700; line-height: 1; color: rgba(255, 255, 255, .12); pointer-events: none; }
  .wh-band.has-photo .wh-num { display: none; }
  .wh-band-text { position: relative; z-index: 1; text-shadow: 0 1px 3px rgba(0, 0, 0, .35); }
  .wh-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #f1dca4; }
  .wh-name { font-family: var(--mc-font-display); font-size: 30px; font-weight: 700; line-height: 1.1; margin-top: 2px; }

  .wh-body { padding: 16px 18px 16px; }
  .head { font-family: var(--mc-font-display); font-size: 24px; font-weight: 700; color: var(--mc-ink); margin: 0; letter-spacing: -.01em; line-height: 1.2; }
  .sub { font-size: 13px; color: var(--mc-muted); margin: 2px 0 0; }
  .wh-welcome { font-size: 15px; line-height: 1.5; color: var(--mc-ink); margin: 12px 0 0; }
  .wh-move { font-size: 15px; line-height: 1.5; color: var(--mc-ink); margin: 12px 0 0; padding: 10px 12px; background: var(--mc-gold-tint); border-radius: var(--mc-r-sm); }
  .wh-move span { display: block; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--mc-gold); margin-bottom: 2px; }
  .wh-cta { display: block; width: 100%; min-height: 48px; margin-top: 14px; border: none; border-radius: 10px; background: var(--mc-gold); color: var(--mc-on-gold); font-size: 16px; font-weight: 700; cursor: pointer; }
  .wh-cta:hover { background: var(--mc-gold-dim); }
  .wh-cta:focus-visible { outline: none; box-shadow: var(--mc-focus); }
  .wh-prog { display: flex; align-items: center; gap: 12px; margin-top: 14px; }
  .wh-ticks { flex: 1; display: grid; grid-template-columns: repeat(18, 1fr); gap: 3px; }
  .wh-ticks i { height: 6px; border-radius: 3px; background: var(--mc-line-soft); }
  .wh-ticks i.done { background: var(--mc-gold-soft); }
  .wh-ticks i.now { background: var(--mc-gold); }
  .wh-streak { flex-shrink: 0; font-size: 13px; font-weight: 600; color: var(--mc-muted); white-space: nowrap; }
  .wh-streak.on { color: var(--mc-good-bright); }
</style>
