<script lang="ts">
  /** Private milestone badges. Computed locally from the member's own entries; nothing is stored, sent or shared. */
  import { badgesFor } from '../badges.js';
  import type { EntryRow } from '@my4mlife/work-points';

  type Props = { entries?: EntryRow[]; createdAt?: Date | string; now?: Date | string };
  const { entries = [], createdAt = '', now = new Date() }: Props = $props();
  const badges = $derived(badgesFor(entries, createdAt, now));
  const next = $derived(badges.find((b) => !b.earned));
</script>

<section class="shelf" aria-label="Your milestones">
  <h3>Your milestones</h3>
  <ul>
    {#each badges as b (b.id)}
      <li class:earned={b.earned} data-earned={b.earned} data-badge={b.id} title={b.meaning}>
        <span class="name">{b.label}</span>
        {#if b.earned}<span class="meaning">{b.meaning}</span>{/if}
      </li>
    {/each}
  </ul>
  {#if next}
    <p data-testid="next-badge">Next up: {next.label}. {next.meaning}</p>
  {:else}
    <p data-testid="next-badge">You have earned every milestone. Well done.</p>
  {/if}
  <p class="private">Just for you. Only you can see this.</p>
</section>

<style>
  .shelf { padding: 1rem; border-radius: 12px; background: var(--card-bg, #fff); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 0.5rem; }
  li { padding: 0.6rem; border-radius: 10px; border: 1px dashed currentColor; opacity: 0.35; }
  li.earned { opacity: 1; border-style: solid; }
  .name { display: block; font-weight: 600; }
  .meaning, .private { font-size: 0.85rem; }
</style>
