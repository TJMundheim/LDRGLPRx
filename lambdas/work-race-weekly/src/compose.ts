// Weekly Texas race email. Pure. Team-level figures only: never a person's name or any join code.
import { ROUTE } from '../../work-challenge-board/src/texas';

export interface RaceInput { team: string; miles: number; rank: number | null; ofRanked: number; top3: { name: string; miles: number }[] }

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const btn = 'background:#00b894;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px';
const P = 'color:#222;font-size:15px;line-height:1.55;margin:0 0 14px';

export function position(miles: number) {
  let i = 0;
  ROUTE.forEach((s, n) => { if (miles >= s.mile) i = n; });
  const done = i === ROUTE.length - 1;
  return { last: ROUTE[i].town, next: done ? null : ROUTE[i + 1], togo: done ? 0 : ROUTE[i + 1].mile - miles, first: i === 0, done };
}

export function buildRaceEmail(a: RaceInput): { subject: string; html: string } {
  const p = position(a.miles);
  const subject = p.done ? `Your team made it to ${p.last}!`
    : p.first ? `Your team is on the road to ${p.next!.town}` : `Your team rolled past ${p.last}`;
  const where = p.done
    ? `Your team made it all the way to ${p.last}.`
    : `${p.first ? 'Your team is still heading out of' : 'Last town passed:'} ${p.last}. Next stop: ${p.next!.town}, ${p.togo} miles to go.`;
  const rank = a.rank && a.ofRanked > 1 ? `<p style="${P}">Standing: <strong>#${a.rank} of ${a.ofRanked}</strong> teams.</p>` : '';
  const rows = a.top3.map((t, i) => `<tr><td style="padding:4px 12px 4px 0">${i + 1}.</td><td style="padding:4px 12px 4px 0">${esc(t.name)}</td><td style="padding:4px 0;text-align:right">${t.miles} miles</td></tr>`).join('');
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
<h1 style="font-size:24px;color:#0a1628;margin:0 0 10px">${esc(subject)}</h1>
<p style="${P}"><strong>${esc(a.team)}</strong> is at <strong>${a.miles} map miles</strong>.</p>
<p style="${P}">${esc(where)}</p>
${rank}<table style="font-size:14px;color:#222;border-collapse:collapse;margin:0 0 20px;width:100%"><tbody>${rows}</tbody></table>
<p style="margin:0 0 20px;text-align:center"><a href="https://app.my4mlife.com/?from=race" style="${btn}">See the map &rarr;</a></p>
<p style="${P}">Every 1,000 steps moves your team 5 map miles. Teams move by their average, so size doesn't matter.</p>
<p style="color:#666;font-size:13px;font-style:italic;margin:24px 0 0;text-align:center">Don't lose your identity and your dignity while you still have a choice.<br>&mdash; The My4MLife at Work team</p>
</div>`;
  return { subject, html };
}
