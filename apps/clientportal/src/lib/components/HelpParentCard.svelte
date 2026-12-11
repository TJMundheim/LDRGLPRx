<script lang="ts">
  /**
   * Help my parent: a kind way to raise it, what to watch for, and a link to the regular free
   * program (with a company: separate from the company's; without one: on their own account). Copy mirrors /work/family; Dr. TJ reviews the wording.
   */
  import { copyText, PARENT_LINK } from '../familyLink.js';

  type Props = { familyKind?: string | null; hasCompany?: boolean };
  const { hasCompany = false }: Props = $props();
  let msg = $state('');

  const script = [
    'Pick a calm moment, not a crisis. A walk or a cup of coffee works.',
    'Start with love: "I have been thinking about us getting older, and I want us both to stay sharp."',
    'Share one thing you did: "I took a short assessment. It showed me simple things I can do."',
    'Ask, do not tell: "Would you want to see what yours says? It is free and private."',
    'Leave the door open: "No rush. I will send you the link, and I am here when you want to talk."',
  ];
  const watch = [
    'Forgetting things that matter, again and again, not just the odd lost key.',
    'Trouble with familiar tasks, like paying bills or following a recipe.',
    'Getting lost in places that used to be easy.',
    'Changes in mood, sleep or interest in things they loved.',
    'Trouble finding words, or repeating the same questions.',
  ];

  async function copy() {
    msg = (await copyText(PARENT_LINK)) ? 'Link copied. Send it to your parent.' : 'That did not work. Tap to try again.';
  }
</script>

<div class="fc" data-testid="help-parent">
  <div class="fc-t">Help your parent</div>
  <p>{hasCompany ? "Your parent joins the regular free program. It is separate from your company's." : 'Your parent joins the regular free program, on their own account.'}</p>
  <h4>How to bring it up</h4>
  <ol data-testid="parent-script">{#each script as s}<li>{s}</li>{/each}</ol>
  <h4>What to watch for</h4>
  <p>This is not medical advice. If something worries you, see a physician.</p>
  <ul>{#each watch as w}<li>{w}</li>{/each}</ul>
  <button type="button" onclick={copy}>Copy link for your parent</button>
  {#if msg}<p class="fc-msg" role="status">{msg}</p>{/if}
</div>

<style>
  .fc { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; margin: 10px 0; font-size: 14px; }
  .fc-t { font-weight: 600; }
  .fc h4 { margin: 10px 0 4px; font-size: 13px; }
  .fc p, .fc ul, .fc ol { margin: 4px 0 6px; font-size: 13px; }
  .fc ol, .fc ul { padding-left: 18px; }
  .fc button { font-weight: 600; color: var(--mc-gold); background: none; border: 1px solid var(--mc-line); border-radius: 6px; padding: 4px 10px; cursor: pointer; }
  .fc-msg { color: var(--mc-gold); }
</style>
