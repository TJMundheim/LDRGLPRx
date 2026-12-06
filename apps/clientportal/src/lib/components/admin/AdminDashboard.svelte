<script lang="ts">
  import { onMount } from 'svelte';
  import { currentUser } from '../../auth/store.svelte.js';
  import Forbidden403 from './Forbidden403.svelte';
  import ProtegesPanel from './ProtegesPanel.svelte';
  import EventsAdmin from './EventsAdmin.svelte';
  import PatientsAdmin from './PatientsAdmin.svelte';
  import DrawingPanel from './DrawingPanel.svelte';
  import WorkRewardsPanel from './WorkRewardsPanel.svelte';

  const isAdmin = $derived(currentUser.value?.groups.includes('Admins') ?? false);

  let activeTab = $state<'proteges' | 'events' | 'patients' | 'drawing' | 'rewards'>('proteges');
</script>

{#if !isAdmin}
  <Forbidden403 />
{:else}
<div class="admin-dashboard">
  <div class="tabs">
    <button
      class="tab"
      class:active={activeTab === 'proteges'}
      onclick={() => (activeTab = 'proteges')}
    >Protégés</button>
    <button
      class="tab"
      class:active={activeTab === 'events'}
      onclick={() => (activeTab = 'events')}
    >Events</button>
    <button
      class="tab"
      class:active={activeTab === 'patients'}
      onclick={() => (activeTab = 'patients')}
    >Patients</button>
    <button
      class="tab"
      class:active={activeTab === 'drawing'}
      onclick={() => (activeTab = 'drawing')}
    >Drawing</button>
    <button
      class="tab"
      class:active={activeTab === 'rewards'}
      onclick={() => (activeTab = 'rewards')}
    >Rewards</button>
  </div>

  {#if activeTab === 'proteges'}
    <ProtegesPanel />
  {:else if activeTab === 'events'}
    <EventsAdmin />
  {:else if activeTab === 'patients'}
    <PatientsAdmin />
  {:else if activeTab === 'drawing'}
    <DrawingPanel />
  {:else if activeTab === 'rewards'}
    <WorkRewardsPanel />
  {/if}
</div>
{/if}

<style>
  .admin-dashboard {
    padding: 28px 32px;
    max-width: 960px;
  }

  .tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 24px;
    border-bottom: 1px solid var(--mc-line);
    padding-bottom: 0;
  }

  .tab {
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    padding: 10px 18px;
    color: var(--mc-ink);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    margin-bottom: -1px;
    transition: color 0.15s;
  }

  .tab:hover {
    color: var(--mc-good-bright);
  }

  .tab.active {
    color: var(--mc-good-bright);
    border-bottom-color: var(--mc-good-bright);
  }

  /* Phone (the drawing is run from TJ's phone): four equal tabs that always fit, 44px tap targets. */
  @media (max-width: 600px) {
    .admin-dashboard { padding: 8px 0; }
    .tabs { gap: 0; overflow-x: auto; }
    .tab { flex: 1 1 0; min-width: 0; min-height: 44px; padding: 10px 4px; white-space: nowrap; }
  }

  .loading, .error {
    color: var(--mc-ink);
    padding: 20px 0;
  }

  .error {
    color: var(--mc-crit);
  }

  .stat-cards {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 28px;
  }

  .stat-card {
    background: var(--mc-panel-2);
    border: 1px solid var(--mc-line);
    border-radius: 10px;
    padding: 16px 22px;
    min-width: 110px;
    text-align: center;
    box-shadow: var(--mc-shadow-sm);
  }

  .stat-num {
    font-size: 1.8rem;
    font-weight: 800;
    line-height: 1;
    margin-bottom: 6px;
  }

  .stat-label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--mc-ink);
  }

  .stat-card.urgent  .stat-num { color: var(--mc-crit); }
  .stat-card.soon    .stat-num { color: var(--mc-warn); }
  .stat-card.routine .stat-num { color: var(--mc-good-bright); }
  .stat-card.neutral .stat-num { color: var(--mc-good-bright); }

  .section-title {
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--mc-ink);
    margin: 0 0 14px;
  }
</style>
