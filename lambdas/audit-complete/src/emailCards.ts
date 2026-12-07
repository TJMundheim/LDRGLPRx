import { buildEventBlock } from './eventBlock';

export { buildEventBlock };

export const safe = (s: string) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));

export type BreakdownItem = { id: string; label: string; pillar: string; score: number };

const PILLAR_NAMES: Record<string, string> = {
  mind: 'Mind — the destination',
  muscle: 'Muscle — the engine',
  mitigate: 'Mitigate — remove the harm',
  motivate: 'Motivate — make it stick',
};

/** Pillar-grouped table of all 20 item scores (0-5 each, /100 total). */
export function buildBreakdownCard(breakdown: BreakdownItem[], totalScore: number | null, band: string, retestWhen = 'at the end of the 12-week program', lead?: string): string {
  if (!Array.isArray(breakdown) || breakdown.length === 0) return '';
  const scoreColor = (n: number) => (n <= 1 ? '#276749' : n <= 3 ? '#a37a14' : '#c0451c');
  const sections = ['mind', 'muscle', 'mitigate', 'motivate'].map((p) => {
    const items = breakdown.filter((b) => b && b.pillar === p);
    if (items.length === 0) return '';
    const rows = items.map((b) => {
      const n = Math.max(0, Math.min(5, Number(b.score) || 0));
      return `<tr><td style="padding:5px 8px;font-size:13px;color:#222;border-bottom:1px solid #eef1f5">${safe(b.label)}</td><td style="padding:5px 8px;font-size:13px;font-weight:700;text-align:right;color:${scoreColor(n)};border-bottom:1px solid #eef1f5;white-space:nowrap">${n} / 5</td></tr>`;
    }).join('');
    return `<tr><td colspan="2" style="padding:12px 8px 4px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#1a3656">${safe(PILLAR_NAMES[p] || p)}</td></tr>${rows}`;
  }).join('');
  // "Prefer not to say" items are omitted from the breakdown (20 scored items in all).
  const skippedCount = Math.max(0, 20 - breakdown.length);
  const totalRow = totalScore != null
    ? `<p style="margin:14px 0 0;font-size:14px;color:#0a1628;text-align:right"><strong>Total: ${Math.max(0, Math.min(100, Number(totalScore) || 0))} / 100</strong>${band ? ` &middot; ${safe(band)}` : ''} <span style="color:#777;font-size:12px">(lower is better)</span></p>`
    : '';
  return `<div style="margin:20px 0;padding:22px;border:1px solid #d7dee8;border-radius:10px;background:#fff">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">Your Full Results</p>
<h2 style="font-family:Georgia,serif;font-size:20px;color:#0a1628;margin:0 0 6px;line-height:1.2">${skippedCount > 0 ? 'Your Answers, By Pillar' : 'All 20 Questions, By Pillar'}</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 8px">${lead ?? `This is your complete baseline — the number you'll retest against ${retestWhen}.`}${skippedCount > 0 ? ` You chose &ldquo;Prefer not to say&rdquo; on ${skippedCount} ${skippedCount === 1 ? 'question' : 'questions'}; ${skippedCount === 1 ? 'it is' : 'they are'} left out, and your total is scaled to the 100-point range.` : ''}</p>
<table style="width:100%;border-collapse:collapse">${sections}</table>
${totalRow}
</div>`;
}

export function buildTop3Card(top3: any[]): string {
  const top3Items = top3.map((t: any, i: number) => {
    const label = safe(t?.label || t?.id || 'Priority ' + (i + 1));
    return `<li style="margin:8px 0;font-size:15px"><strong>#${i + 1}.</strong> ${label}</li>`;
  }).join('');

  return `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f4f6fa">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">Your Top 3 Priorities</p>
<h2 style="font-family:Georgia,serif;font-size:20px;color:#0a1628;margin:0 0 6px;line-height:1.2">From the MindSpan Assessment</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 12px">These are the areas where addressing the root cause will create the biggest ripple effect across your health.</p>
<ol style="padding-left:18px;margin:0;color:#0a1628">${top3Items}</ol>
</div>`;
}

export function buildBookCard(bookUrl: string): string {
  const bookFrontUrl = 'https://my4mlife.com/images/book/cover-front-email.png';
  const bookBackUrl = 'https://my4mlife.com/images/book/cover-back-email.png';
  if (!bookUrl) return '';
  return `<div style="margin:20px 0;padding:22px;border:2px solid #d4af5a;border-radius:10px;background:#fbf7ec">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#a37a14;text-transform:uppercase;margin:0 0 8px">Your Welcome Book</p>
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 6px;line-height:1.2">Begin with the End in Mind</h2>
<p style="font-style:italic;color:#666;font-size:14px;margin:0 0 14px;line-height:1.4">Don't lose your identity and your dignity while you still have a choice.</p>
<div style="text-align:center;margin:0 0 16px">
<img src="${bookFrontUrl}" width="150" alt="Begin with the End in Mind — front cover" style="width:150px;max-width:46%;height:auto;border-radius:4px;border:1px solid #e0d3a8;display:inline-block;vertical-align:top;margin:0 5px;box-shadow:0 4px 12px rgba(0,0,0,0.18)" />
<img src="${bookBackUrl}" width="150" alt="Begin with the End in Mind — back cover" style="width:150px;max-width:46%;height:auto;border-radius:4px;border:1px solid #e0d3a8;display:inline-block;vertical-align:top;margin:0 5px;box-shadow:0 4px 12px rgba(0,0,0,0.18)" />
</div>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Dr. TJ's field guide to brain healthspan, organized around the 4M framework. The why behind the system.</p>
<p style="margin:0"><a href="${bookUrl}" style="background:#d4af5a;color:#0a1628;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Download the Book (PDF) &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">Save the PDF — this download link is yours to keep and share.</p>
</div>`;
}
