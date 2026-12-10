<script lang="ts">
  /**
   * "Your company: #N of M in the step challenge" (or sleep week / hydration challenge, per board.metric). Display-only: renders
   * nothing without an orgCode or when the fetch fails. orgCode is never an
   * access gate; nothing else in the app reads it.
   */
  import TexasRace from './TexasRace.svelte';
  import { getIdToken } from '../auth/cognito.js';
  import { siteHref } from '../brainRiskMap.js';
  import { fetchChallengeBoard, challengeView, CHALLENGE_API_BASE, type ChallengeView } from '../workChallenge.js';

  type Props = { orgCode?: string | null; sex?: 'male' | 'female' | null; top3?: string[]; sleepAvgH?: number | null; now?: Date; apiBase?: string };
  const { orgCode = null, sex = null, top3 = [], sleepAvgH = null, now = new Date(), apiBase = CHALLENGE_API_BASE }: Props = $props();

  let view = $state<ChallengeView>({ kind: 'none' });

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
  .cc a { font-weight: 600; color: var(--mc-gold); }
</style>
