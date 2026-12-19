<script lang="ts">
  import { onMount } from 'svelte';
  import { listProteges, type Protege } from '../../api/operations.js';
  import { FILTERS, applyFilter, badgeCount, emptyText, programLabel, type ProgramFilter } from './protegeFilter.js';

  let items = $state<Protege[]>([]);
  let nextToken = $state<string | null | undefined>(null);
  let loading = $state(false);
  let error = $state('');
  let search = $state('');
  let filter = $state<ProgramFilter>('proteges');
  let sortCol = $state<keyof Protege>('createdAt');
  let sortAsc = $state(false);

  const filtered = $derived(applyFilter(items, filter, search));
  const badge = $derived(badgeCount(items, filter));

  const sorted = $derived(
    [...filtered].sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortAsc ? cmp : -cmp;
    }),
  );

  async function load(token?: string) {
    loading = true;
    error = '';
    try {
      const res = await listProteges(50, token);
      const page = res.listProteges;
      if (token) {
        items = [...items, ...(page.items ?? [])];
      } else {
        items = page.items ?? [];
      }
      nextToken = page.nextToken;
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to load Protégés';
    } finally {
      loading = false;
    }
  }

  function toggleSort(col: keyof Protege) {
    if (sortCol === col) {
      sortAsc = !sortAsc;
    } else {
      sortCol = col;
      sortAsc = true;
    }
  }

  function sortIndicator(col: keyof Protege) {
    if (sortCol !== col) return '';
    return sortAsc ? ' ▲' : ' ▼';
  }

  function fmtDate(iso: string) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  onMount(() => load());
</script>

<div class="proteges-panel">
  <div class="panel-header">
    <h3 class="panel-title">
      Protégés
      <span class="badge">{badge}{nextToken ? '+' : ''}</span>
    </h3>
    <input
      class="search"
      type="search"
      placeholder="Search by name or email…"
      bind:value={search}
    />
    <div class="filters" role="group" aria-label="Program filter">
      {#each FILTERS as f (f.id)}
        <button type="button" class="filter-btn" aria-pressed={filter === f.id} onclick={() => (filter = f.id)}>{f.label}</button>
      {/each}
    </div>
  </div>

  {#if loading && items.length === 0}
    <p class="loading">Loading…</p>
  {:else if error}
    <p class="err">{error}</p>
  {:else}
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th onclick={() => toggleSort('firstName')}>Name{sortIndicator('firstName')}</th>
            <th onclick={() => toggleSort('workGroup')}>Program{sortIndicator('workGroup')}</th>
            <th onclick={() => toggleSort('email')}>Email{sortIndicator('email')}</th>
            <th onclick={() => toggleSort('phone')}>Phone{sortIndicator('phone')}</th>
            <th onclick={() => toggleSort('createdAt')}>Signed up{sortIndicator('createdAt')}</th>
            <th onclick={() => toggleSort('daysAsProtege')}>Days{sortIndicator('daysAsProtege')}</th>
          </tr>
        </thead>
        <tbody>
          {#each sorted as p (p.contactId)}
            <tr>
              <td>{p.firstName ?? '—'}</td>
              <td class="nowrap">{programLabel(p)}</td>
              <td class="mono">{p.email}</td>
              <td>{p.phone ?? '—'}</td>
              <td>{fmtDate(p.createdAt)}</td>
              <td class="num">{p.daysAsProtege}</td>
            </tr>
          {:else}
            <tr><td colspan="6" class="empty">{emptyText(filter)}{nextToken ? ' Load more to keep looking.' : ''}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>

    {#if nextToken}
      <button class="load-more" disabled={loading} onclick={() => load(nextToken ?? undefined)}>
        {loading ? 'Loading…' : 'Load more'}
      </button>
    {/if}
  {/if}
</div>

<style>
  .proteges-panel {
    padding: 0;
  }

  .panel-header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }

  .panel-title {
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--mc-ink);
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .badge {
    background: var(--mc-good-bright);
    border: 1px solid var(--mc-good-bright);
    border-radius: 12px;
    padding: 2px 10px;
    font-size: 0.75rem;
    color: var(--mc-on-gold);
    font-weight: 600;
  }

  .search {
    margin-left: auto;
    background: var(--mc-panel-2);
    border: 1px solid var(--mc-line);
    border-radius: 6px;
    padding: 6px 12px;
    color: var(--mc-ink);
    font-size: 0.85rem;
    outline: none;
    min-width: 220px;
  }

  .filters { display: flex; gap: 6px; flex-wrap: wrap; }
  .filter-btn {
    background: var(--mc-panel-2);
    border: 1px solid var(--mc-line);
    border-radius: 6px;
    color: var(--mc-ink);
    padding: 6px 12px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .filter-btn[aria-pressed='true'] {
    background: var(--mc-good-bright);
    border-color: var(--mc-good-bright);
    color: var(--mc-on-gold);
  }
  .nowrap { white-space: nowrap; }

  @media (max-width: 480px) {
    .search { margin-left: 0; min-width: 0; width: 100%; box-sizing: border-box; }
    .panel-header { gap: 10px; }
  }

  .search:focus {
    border-color: var(--mc-good-bright);
  }

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }

  thead th {
    text-align: left;
    padding: 8px 12px;
    color: var(--mc-ink);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border-bottom: 2px solid var(--mc-good-bright);
    cursor: pointer;
    white-space: nowrap;
    user-select: none;
    background: var(--mc-panel);
  }

  thead th:hover {
    color: var(--mc-good-bright);
  }

  tbody td {
    padding: 10px 12px;
    color: var(--mc-ink);
    font-weight: 500;
    border-bottom: 1px solid var(--mc-line);
    background: var(--mc-panel-2);
  }

  tr:hover td {
    background: var(--mc-good-tint);
  }

  .mono { font-family: monospace; font-size: 0.82rem; }
  .num { text-align: right; }
  .empty { text-align: center; color: var(--mc-muted); padding: 24px; }

  .loading, .err {
    color: var(--mc-muted);
    padding: 20px 0;
  }
  .err { color: var(--mc-crit); }

  .load-more {
    margin-top: 12px;
    background: var(--mc-good-bright);
    border: 1px solid var(--mc-good-bright);
    border-radius: 6px;
    color: var(--mc-on-gold);
    padding: 8px 20px;
    cursor: pointer;
    font-size: 0.85rem;
    font-weight: 600;
  }

  .load-more:hover:not(:disabled) {
    background: var(--mc-good);
  }

  .load-more:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
