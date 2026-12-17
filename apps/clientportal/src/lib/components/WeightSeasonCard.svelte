<script lang="ts">
  /**
   * At Work weight season card: company total, your %, awards, Top 10, and the
   * weekly weigh-in. Weigh-ins are Adherence rows `{date}#count-weight` written
   * through recordAdherence (same path as CountsCard). % lost only, never pounds
   * per person. Renders nothing until the season fetch succeeds.
   */
  import { getIdToken } from '../auth/cognito.js';
  import { getMyBoardPrefs, recordAdherence } from '../api/operations.js';
  import { pushToast } from '../toast/toast.svelte.js';
  import { parseCountInput, WEIGH_IN_FIELD, countNotes } from '../counts.js';
  import { fetchWeightSeason, weightView, weighInRows, stalledWeighIn, nudgeDue, markNudgeShown, CHALLENGE_API_BASE, type WeightView } from '../workWeight.js';

  type Row = { userId?: string; dateActionId: string; completedAt?: string; value?: number | null; notes?: string | null };
  type Props = { entries: Row[]; today: string; onEntries?: (next: Row[]) => void; apiBase?: string; enabled?: boolean };
  const { entries, today, onEntries = () => {}, apiBase = CHALLENGE_API_BASE, enabled = true }: Props = $props();

  let view = $state<WeightView | null>(null);
  let optedIn = $state<boolean | null>(null);
  let showTop = $state(false);
  let input = $state('');
  let error = $state('');
  let saving = $state(false);
  let saved = $state(false);
  let reload = $state(0);

  const rows = $derived(weighInRows(entries));
  const lastDate = $derived(rows.map(r => r.date).sort().pop() ?? null);
  const weekAgo = $derived(new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10));
  const weighedThisWeek = $derived(lastDate !== null && lastDate >= weekAgo && lastDate <= today);
  const stalled = $derived(stalledWeighIn(rows, today));
  let showNudge = $state(false);

  $effect(() => {
    if (!stalled || showNudge) return;
    let store: Storage | null = null;
    try { store = localStorage; } catch { /* none */ }
    if (nudgeDue(store, Date.now())) { markNudgeShown(store, Date.now()); showNudge = true; }
  });

  $effect(() => {
    if (!enabled) return;
    let live = true;
    Promise.resolve().then(() => getMyBoardPrefs()).then((r: any) => {
      const p = r?.data?.getMyProfile ?? r?.getMyProfile;
      if (live && p && !p.familyTag) optedIn = p?.prefs?.showOnBoard === true;
    }).catch(() => {});
    return () => { live = false; };
  });

  $effect(() => {
    void reload;
    if (!enabled) { view = null; return; }
    let live = true;
    fetchWeightSeason({ apiBase, getToken: getIdToken }).then((s) => { if (live) view = weightView(s); });
    return () => { live = false; };
  });

  async function save(): Promise<void> {
    if (saving) return;
    const r = parseCountInput('weight', input);
    if (!r.ok) { error = r.error; return; }
    if (r.value === null) { error = 'Weigh-in: enter your weight in lbs.'; return; }
    error = '';
    saving = true;
    try {
      await recordAdherence({ date: today, actionId: WEIGH_IN_FIELD.actionId, completed: true, value: r.value, notes: countNotes('manual') } as any);
      const id = `${today}#${WEIGH_IN_FIELD.actionId}`;
      onEntries([...entries.filter(e => e.dateActionId !== id), { userId: '', dateActionId: id, completedAt: new Date().toISOString(), value: r.value, notes: countNotes('manual') }]);
      saved = true;
      input = '';
      reload++;
    } catch (err) {
      console.error('[WeightSeasonCard] save failed', (err as Error)?.message ?? 'error');
      pushToast({ message: 'Could not save your weigh-in. Check your connection.', retry: () => save() });
    } finally {
      saving = false;
    }
  }
</script>

{#if view}
  <div class="ws" data-testid="weight-season">
    <div class="ws-t">Weight season <span class="ws-d">{view.seasonLine}</span></div>
    {#if view.headline}<p class="ws-h">{view.headline}</p>{/if}
    {#if view.warmingUp}<p>{view.warmingUp}</p>{/if}
    <p class="me">{view.meLine}</p>

    <div class="wi">
      <label for="ws-in">Weigh in this week <em>lbs</em></label>
      <div class="wi-row">
        <input id="ws-in" type="text" inputmode="decimal" autocomplete="off" placeholder="—" aria-label="Weigh-in lbs"
          aria-invalid={error ? 'true' : 'false'} bind:value={input} />
        <button type="button" onclick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </div>
      {#if error}<small class="err" role="alert">{error}</small>{/if}
      {#if saved}<small class="ok" aria-live="polite">Saved</small>{/if}
      {#if weighedThisWeek && lastDate}<small class="last">Last weigh-in: {lastDate}</small>{/if}
    </div>

    {#if view.awards.length}
      <div class="aw" data-testid="weight-awards">
        <div class="ws-t">Awards</div>
        <ul>{#each view.awards as a (a)}<li>{a}</li>{/each}</ul>
      </div>
    {/if}
    {#if view.leaders.length}
      <button type="button" class="top-btn" aria-expanded={showTop} onclick={() => (showTop = !showTop)}>Top 10 {showTop ? '▴' : '▾'}</button>
      {#if showTop}
        <ol class="top" data-testid="weight-top10">{#each view.leaders as l, i (i)}<li><span>{l.name}</span> <span class="v">{l.display}</span></li>{/each}</ol>
      {/if}
    {/if}
    {#if optedIn === false}<p class="hint">Want your name on the board? Turn it on in Settings.</p>{/if}

    {#if showNudge}
      <div class="nudge" data-testid="weight-nudge">
        <div class="ws-t">Stuck? That happens.</div>
        <p>A plateau is common. Ask about our weight program, or talk it through free.</p>
        <a href="https://my4mlife.com/go/glp-1" target="_blank" rel="noopener">Ask about our weight program</a>
        <a href="https://my4mlife.com/consult" target="_blank" rel="noopener">Talk it through free</a>
      </div>
    {/if}
  </div>
{/if}

<style>
  .ws { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; min-width: 0; overflow-wrap: anywhere; }
  .ws-t { font-weight: 600; }
  .ws-d { font-weight: 400; font-size: 12px; color: var(--mc-muted); margin-left: 6px; }
  .ws p { margin: 4px 0 6px; font-size: 13px; }
  .ws-h { font-weight: 600; }
  .wi { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
  .wi label { font-size: 12px; color: var(--mc-muted); }
  .wi em { font-style: normal; color: var(--mc-faint); }
  .wi-row { display: flex; gap: 8px; }
  .wi-row input { flex: 1 1 0; min-width: 0; min-height: 44px; box-sizing: border-box; padding: 10px; font-size: 16px; background: var(--mc-panel-raised); border: 1px solid var(--mc-line); border-radius: 8px; color: var(--mc-ink); }
  .wi-row input[aria-invalid='true'] { border-color: var(--mc-crit); }
  .wi-row button { min-height: 44px; padding: 0 16px; border: none; border-radius: 9px; background: var(--mc-gold); color: var(--mc-on-gold); font-weight: 700; cursor: pointer; }
  .wi-row button:disabled { opacity: .6; cursor: default; }
  .err { color: var(--mc-crit-bright); font-size: 12px; }
  .ok { color: var(--mc-gold); font-size: 12px; }
  .last { color: var(--mc-faint); font-size: 12px; }
  .aw { margin-top: 10px; }
  .aw ul { margin: 4px 0 0; padding-left: 18px; font-size: 13px; }
  .top-btn { margin-top: 8px; min-height: 44px; padding: 0 4px; background: none; border: 0; color: var(--mc-gold); font: inherit; font-weight: 600; cursor: pointer; }
  .top { margin: 0; padding-left: 22px; font-size: 13px; }
  .top li { padding: 2px 0; }
  .top .v { float: right; }
  .hint { margin: 8px 0 0; font-size: 12px; opacity: 0.75; }
  .nudge { margin-top: 12px; border-top: 1px solid var(--mc-line); padding-top: 8px; }
  .nudge a { display: block; min-height: 44px; line-height: 44px; font-weight: 600; color: var(--mc-gold); }
</style>
