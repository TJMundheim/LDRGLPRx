import { safe } from './emailCards';

/** Welcome-book card for At Work emails. No cover images (none exists yet). */
export function buildWorkBookCard(url: string, title: string): string {
  if (!url) return '';
  return `<div style="margin:20px 0;padding:22px;border:2px solid #d4af5a;border-radius:10px;background:#fbf7ec">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#a37a14;text-transform:uppercase;margin:0 0 8px">Your Welcome Book</p>
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 6px;line-height:1.2">${safe(title)}</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Your guide and 18-week Logbook for the program. Every week in the book matches that week in the app.</p>
<p style="margin:0"><a href="${url}" style="background:#d4af5a;color:#0a1628;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Download the Book (PDF) &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">Save the PDF — it's yours to keep.</p>
</div>`;
}
