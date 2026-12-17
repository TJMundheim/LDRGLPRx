<script lang="ts">
  /**
   * "Your company: #N of M in the step challenge" (or sleep week / hydration challenge, per board.metric). Display-only: renders
   * nothing without an orgCode or when the fetch fails. orgCode is never an
   * access gate; nothing else in the app reads it.
   */
  import TexasRace from './TexasRace.svelte';
  import { getIdToken } from '../auth/cognito.js';
  import { siteHref } from '../brainRiskMap.js';
  import { getMyBoardPrefs } from '../api/operations';
  import { fetchChallengeBoard, challengeView, CHALLENGE_API_BASE, type ChallengeView } from '../workChallenge.js';

  type Props = { orgCode?: string | null; sex?: 'male' | 'female' | null; top3?: string[]; sleepAvgH?: number | null; now?: Date; apiBase?: string };
  const { orgCode = null, sex = null, top3 = [], sleepAvgH = null, now = new Date(), apiBase = CHALLENGE_API_BASE }: Props = $props();

  let view = $state<ChallengeView>({ kind: 'none' });
  // null = unknown yet: the "turn it on" hint stays hidden until we know the member is not opted in.
  let optedIn = $state<boolean | null>(null);
  let showTop = $state(false);

  $effect(() => {
    if (!orgCode) return;
    let live = true;
    Promise.resolve().then(() => getMyBoardPrefs()).then((r: any) => {
      const p = r?.data?.getMyProfile ?? r?.getMyProfile;
      // Family accounts can't go on the board, so they never get the hint.
      if (live && p && !p.familyTag) optedIn = p?.prefs?.showOnBoard === true;
    }).catch(() => {});
    return () => { live = false; };
  });

  // Re-runs when orgCode arrives (MissionControl loads it after the profile).
  $effect(() => {
    const code = orgCode;
    let live = true;
    if (!code) { view = { kind: 'none' }; return; }
    fetchChallengeBoard({ orgCode: code, apiBase, getToken: getIdToken }).then((board) => {
      if (live) view = challengeView(board, now, { sex, top3, sleepAvgH });
    });
    return () => { live = false; };
  });
</script>

{#if view.kind === 'ranked' || view.kind === 'warming-up'}
  <div class="cc" data-testid="company-challenge">{view.text}
    {#if view.kind === 'ranked' && view.route && typeof view.miles === 'number'}<TexasRace route={view.route} miles={view.miles} standings={view.standings} who="company" seenKey={view.windowStart ?? 'company'} />{/if}
    {#if view.kind === 'ranked'}
      {#if view.awards.length}
        <div class="aw" data-testid="company-awards">
          <div class="cc-t">This month's awards</div>
          <ul>{#each view.awards as a (a)}<li>{a}</li>{/each}</ul>
        </div>
      {/if}
      {#if view.leaders.length}
        <button type="button" class="top-btn" aria-expanded={showTop} onclick={() => (showTop = !showTop)}>Top 10 {showTop ? '▴' : '▾'}</button>
        {#if showTop}
          <ol class="top" data-testid="company-top10">{#each view.leaders as l, i (i)}<li><span>{l.name}</span> <span class="v">{l.display}</span></li>{/each}</ol>
        {/if}
      {/if}
      {#if optedIn === false}<p class="hint">Want your name on the board? Turn it on in Settings.</p>{/if}
    {/if}
  </div>
{:else if view.kind === 'finished'}
  <div class="cc" data-testid="company-challenge-finished">
    <div class="cc-t">{view.card.title}</div>
    <p>{view.card.body}</p>
    {#if view.card.href && view.card.ctaLabel}<a href={siteHref(view.card.href)}>{view.card.ctaLabel}</a>{/if}
  </div>
{/if}

<style>
  .cc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; }
  .cc-t { font-weight: 600; }
  .cc p { margin: 4px 0 6px; font-size: 13px; }
  .aw { margin-top: 10px; }
  .aw ul { margin: 4px 0 0; padding-left: 18px; font-size: 13px; }
  .top-btn { margin-top: 8px; min-height: 44px; padding: 0 4px; background: none; border: 0; color: var(--mc-gold); font: inherit; font-weight: 600; cursor: pointer; }
  .top { margin: 0; padding-left: 22px; font-size: 13px; }
  .top li { padding: 2px 0; }
  .top .v { color: var(--mc-ink-dim, inherit); float: right; }
  .hint { margin: 8px 0 0; font-size: 12px; opacity: 0.75; }
  .cc a { font-weight: 600; color: var(--mc-gold); }
</style>
