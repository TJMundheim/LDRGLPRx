<script lang="ts">
  /**
   * Invite a spouse or partner. The link (fam=<code>) is fetched once, on the first tap,
   * and reused. With a company, the family member is counted separately and never in company
   * numbers; without one (book readers), they simply join on their own account.
   */
  import { getIdToken } from '../auth/cognito.js';
  import { fetchFamilyLink, copyText, FAMILY_API_BASE } from '../familyLink.js';

  type Props = { familyKind?: string | null; apiBase?: string; hasCompany?: boolean };
  const { hasCompany = false, apiBase = FAMILY_API_BASE }: Props = $props();
  let url = $state<string | null>(null);
  let msg = $state('');

  async function copy() {
    msg = '';
    if (!url) url = await fetchFamilyLink({ kind: 'spouse', apiBase, getToken: getIdToken });
    if (url && (await copyText(url))) msg = 'Link copied. Send it to them.';
    else msg = 'That did not work. Tap to try again.';
  }
</script>

<div class="fc" data-testid="spouse-invite">
  <div class="fc-t">Bring your spouse or partner</div>
  <p>{hasCompany ? 'Spouses and partners join free. They are counted separately and never in company numbers.' : 'Spouses and partners join free, on their own account.'}</p>
  <p>Their results stay theirs, just like yours.</p>
  <button type="button" onclick={copy}>Copy link</button>
  {#if msg}<p class="fc-msg" role="status">{msg}</p>{/if}
</div>

<style>
  .fc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; }
  .fc-t { font-weight: 600; }
  .fc p { margin: 4px 0 6px; font-size: 13px; }
  .fc button { font-weight: 600; color: var(--mc-gold); background: none; border: 1px solid var(--mc-line); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  .fc-msg { color: var(--mc-gold); }
</style>
