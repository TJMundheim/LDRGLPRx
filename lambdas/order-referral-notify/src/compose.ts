// Plain-text + HTML bodies for the internal order alert and the one-time referrer thank-you. All user strings escaped. No health info.
export interface OrderPayload {
  sessionId: string; lane: 'glp1' | 'push-patch'; product: string;
  buyerFirst: string; buyerLastInitial: string; buyerEmail: string;
  heard: { how?: string; who?: string; email?: string };
  src: { ref?: string; landing?: string; utm?: string; click?: string; at?: string };
  at: string;
}
export const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));
const LANES = { glp1: 'GLP-1', 'push-patch': 'Push Patch' } as const;
/** Only the product name reaches this lambda, so a stack is told by its name (names: push-patch-checkout/src/stacks.ts; tested). */
const laneName = (p: OrderPayload) => (p.lane === 'glp1' && /\+ Tesamorelin$|^Super Stack /.test(p.product) ? 'GLP stack' : LANES[p.lane]);
const HOWS: Record<string, string> = { friend: 'Friend or family', facebook: 'Facebook', instagram: 'Instagram', google: 'Google', talk: 'A talk', book: 'A book', trainer: 'Trainer', other: 'Other' };
const CLICKS: Record<string, string> = { fb: 'Facebook', google: 'Google', ms: 'Microsoft' };
const howLabel = (h?: string) => (h ? HOWS[h] ?? h : '');

export function sourceSummary(p: OrderPayload): string {
  const campaign = p.src.utm?.split('/')[2];
  return p.heard.who ? `referred by ${p.heard.who}` : campaign ? `from "${campaign}"` : howLabel(p.heard.how) || p.src.ref || 'source unknown';
}
export const alertSubject = (p: OrderPayload) => `${p.sessionId.startsWith('cs_test_') ? '[TEST] ' : ''}New ${laneName(p)} order: ${p.buyerFirst} ${p.buyerLastInitial}. — ${sourceSummary(p)}`;

export function alertContent(p: OrderPayload, thanksStatus: string): { html: string; text: string } {
  const when = new Date(p.at).toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' });
  const [source, medium, campaign] = (p.src.utm ?? '').split('/');
  const rows: [string, string][] = [
    ['Product', p.product], ['Buyer', `${p.buyerFirst} ${p.buyerLastInitial}.`], ['When (Central)', when],
    ['How they heard', howLabel(p.heard.how) || 'not given'], ['Who referred them', p.heard.who ?? 'not given'],
    ['Referrer email given', p.heard.email ? 'yes' : 'no'], ['Thank-you', thanksStatus],
    ['First visit: site they came from', p.src.ref ?? 'unknown'], ['First visit: first page', p.src.landing ?? 'unknown'],
    ['Campaign tag', p.src.utm ? `source ${source ?? '-'}, medium ${medium ?? '-'}, campaign ${campaign ?? '-'}` : 'none'],
    ['Ad click', p.src.click ? CLICKS[p.src.click] ?? p.src.click : 'none'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<p>A new order just completed checkout.</p><table cellpadding="4">${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;
  return { html, text };
}

export function thanksContent(p: OrderPayload): { subject: string; html: string; text: string } {
  const ref = p.heard.who?.split(/\s+/)[0] || 'there';
  const paras = (b: string, r: string) => [
    `Hi ${r},`,
    `${b} just joined My4MLife and told us you're the reason. Thank you. Word of mouth from people like you is how we grow, and I don't take it lightly.`,
    'If you ever want to see what we do, start here: my4mlife.com',
    'Gratefully,\nDr. TJ\nFounder, My4MLife',
    "Don't lose your identity and your dignity while you still have a choice.",
    `You're getting this one-time note because ${b} gave us your email so we could thank you. We won't add you to any list.`,
  ];
  return {
    subject: `Thank you for sending ${p.buyerFirst} our way`,
    text: paras(p.buyerFirst, ref).join('\n\n'),
    html: paras(esc(p.buyerFirst), esc(ref)).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join(''),
  };
}
