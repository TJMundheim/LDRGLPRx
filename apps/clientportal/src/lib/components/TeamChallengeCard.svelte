<script lang="ts">
  /**
   * Team challenge inside one company. Renders nothing without an orgCode or when the
   * board cannot load. Team numbers show only at 5+ logging members; no person is named.
   */
  import TexasRace from './TexasRace.svelte';
  import { getIdToken } from '../auth/cognito.js';
  import { fetchTeamBoard, teamAction, teamView, TEAM_API_BASE, type TeamView } from '../teamBoard.js';

  type Props = { orgCode?: string | null; apiBase?: string };
  const { orgCode = null, apiBase = TEAM_API_BASE }: Props = $props();
  let view = $state<TeamView | null>(null);
  let name = $state('');
  let code = $state('');
  let failed = $state(false);

  const opts = () => ({ apiBase, getToken: getIdToken });
  async function load() { view = teamView(await fetchTeamBoard({ ...opts(), orgCode })); }
  async function act(body: Parameters<typeof teamAction>[1]) {
    failed = !(await teamAction(opts(), body));
    if (!failed) { name = ''; code = ''; await load(); }
  }
  $effect(() => { if (orgCode) load(); else view = null; });
</script>

{#if view}
  <div class="tc" data-testid="team-challenge">
    <div class="tc-t">{view.text}</div>
    {#if view.kind === 'ranked' && view.route && typeof view.miles === 'number'}<TexasRace route={view.route} miles={view.miles} standings={view.standings} who="team" seenKey={`team_${view.windowStart ?? 'x'}`} />{/if}
    {#if view.kind === 'none'}
      <form onsubmit={(e) => { e.preventDefault(); if (name.trim()) act({ action: 'create', name }); }}>
        <input aria-label="Team name" placeholder="Team name" bind:value={name} maxlength="40" />
        <button type="submit">Start a team</button>
      </form>
      <form onsubmit={(e) => { e.preventDefault(); if (code.trim()) act({ action: 'join', code }); }}>
        <input aria-label="Join code" placeholder="Join code" bind:value={code} maxlength="6" />
        <button type="submit">Join</button>
      </form>
    {:else}
      <p>{view.name}. Share this code with teammates: <strong>{view.joinCode}</strong></p>
      <button type="button" onclick={() => act({ action: 'leave' })}>Leave team</button>
    {/if}
    {#if failed}<p class="tc-err">That did not work. Check the code, or you may already be on a team.</p>{/if}
  </div>
{/if}

<style>
  .tc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; }
  .tc-t { font-weight: 600; }
  .tc p { margin: 4px 0 6px; font-size: 13px; }
  .tc form { display: flex; gap: 6px; margin-top: 6px; }
  .tc input { flex: 1; min-width: 0; padding: 4px 8px; }
  .tc button { font-weight: 600; color: var(--mc-gold); background: none; border: 1px solid var(--mc-line); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  .tc-err { color: var(--mc-gold); }
</style>
