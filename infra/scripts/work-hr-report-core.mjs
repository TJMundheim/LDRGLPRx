// Pure logic for the My4MLife at Work HR aggregate report. No I/O, no PII in output.
export const SUPPRESSED = 'Not enough participants yet';
// A company's own report has no floor. Health numbers wait for HEALTH_MIN people with results; a breakdown row under HEALTH_MIN is hidden.
export const HEALTH_MIN = 3;
export const NO_ONE_YET = 'No one has joined yet';
export const HEALTH_WAIT = `Health averages appear once ${HEALTH_MIN} people have taken the assessment.`;
export const SUBGROUP_HIDDEN = (min) => `Fewer than ${min} people`;
export const BANDS = [
  { max: 15, label: 'Sharp' }, { max: 35, label: 'Early drift' },
  { max: 60, label: 'Time for a plan' }, { max: 100, label: 'Act now' },
];
const bandFor = (s) => (BANDS.find((b) => s <= b.max) ?? BANDS[BANDS.length - 1]).label;
const parse = (v, d) => { if (typeof v !== 'string') return v ?? d; try { return JSON.parse(v); } catch { return d; } };
const pretty = (id) => String(id).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

// Score: stored mindspanScore if present, else derived from intakeAnswers (20 items, 0-5 each).
export function scoreOf(u) {
  if (Number.isFinite(Number(u.mindspanScore)) && u.mindspanScore !== null && u.mindspanScore !== '') return Number(u.mindspanScore);
  const a = parse(u.intakeAnswers, {});
  const vals = Object.entries(a || {}).filter(([k, v]) => k !== 'already-diagnosed' && Number.isFinite(Number(v))).map(([, v]) => Number(v));
  if (!vals.length) return null;
  return Math.min(100, Math.round((vals.reduce((x, y) => x + y, 0) * 20) / vals.length));
}
const top3Of = (u) => (Array.isArray(parse(u.auditTop3, [])) ? parse(u.auditTop3, []) : []).slice(0, 3)
  .map((t) => ({ id: String(t?.id ?? ''), label: String(t?.label ?? pretty(t?.id ?? '')) })).filter((t) => t.id && t.id !== 'already-diagnosed');

export function buildOrgReport(users, { orgCode, company, headcount, challenge, rewards, daily, followThrough, detail = 'full', now = new Date() } = {}) {
  const members = (users ?? []).filter((u) => u && u.orgCode === orgCode && !u.familyTag); // family accounts never count
  const base = { orgCode, company: company || orgCode, generatedAt: now.toISOString(), healthMin: HEALTH_MIN };
  if (!members.length) return { ...base, suppressed: true, message: NO_ONE_YET };
  const minGroup = HEALTH_MIN;
  const hist = (u) => (Array.isArray(u.scoreHistory) ? u.scoreHistory.map(Number).filter(Number.isFinite) : []);
  const enrolled = members.length;
  const scores = members.map(scoreOf).filter((s) => s !== null);
  const avg = scores.length >= minGroup ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const bandCounts = Object.fromEntries(BANDS.map((b) => [b.label, 0]));
  scores.forEach((s) => { bandCounts[bandFor(s)]++; });
  const bands = scores.length < minGroup ? [] : BANDS.map((b) => {
    const n = bandCounts[b.label];
    return n < minGroup ? { label: b.label, hidden: true, display: SUBGROUP_HIDDEN(minGroup) }
      : { label: b.label, hidden: false, share: Math.round((n / scores.length) * 100) };
  });
  const fc = new Map();
  members.forEach((u) => new Set(top3Of(u).map((t) => t.id)).forEach((id) => {
    const lab = top3Of(u).find((t) => t.id === id).label; const c = fc.get(id) ?? { label: lab, n: 0 }; c.n++; fc.set(id, c);
  }));
  const factors = scores.length < minGroup ? [] : [...fc.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).map(([id, c]) => (
    c.n < minGroup ? { label: c.label, hidden: true, display: SUBGROUP_HIDDEN(minGroup) }
      : { label: c.label, hidden: false, share: Math.round((c.n / enrolled) * 100) }));
  const hc = Number(headcount);
  const full = detail !== 'participation'; // 'full' is the default; 'participation' is a per-org switch
  const pct = (v) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== '' ? Math.max(0, Math.min(100, Math.round(Number(v)))) : null);
  const earned = Number(rewards?.earned);
  const rewardsOut = !rewards ? null : { hidden: false, earned: Math.max(0, earned || 0), delivered: Math.max(0, Number(rewards.delivered) || 0) };
  // Like-for-like: only people with 2+ assessments, average change first -> latest (lower is better). Hidden until minGroup people retook.
  const deltas = members.map(hist).filter((h) => h.length >= 2).map((h) => h[h.length - 1] - h[0]);
  const trend = full && deltas.length >= minGroup
    ? { retook: deltas.length, change: Math.round((deltas.reduce((a, b) => a + b, 0) / deltas.length) * 10) / 10 } : null;
  return {
    ...base, suppressed: false, enrolled, scoredCount: scores.length, resultCount: members.filter((u) => scoreOf(u) !== null).reduce((n, u) => n + Math.max(1, hist(u).length), 0),
    participation: hc > 0 ? Math.min(100, Math.round((enrolled / hc) * 100)) : null,
    detail: full ? 'full' : 'participation', healthWaiting: full && scores.length < minGroup,
    averageScore: full ? avg : null, trend, bands: full ? bands : [], factors: full ? factors : [],
    topFactor: full ? (factors.find((f) => !f.hidden)?.label ?? null) : null,
    dailyParticipation: pct(daily), followThrough: pct(followThrough), rewards: rewardsOut,
    challenge: challenge && challenge.rank && challenge.of ? { rank: challenge.rank, of: challenge.of } : null,
  };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const NEXT_STEP_URL = 'https://my4mlife.com/work#lunch-and-learn';

export function renderOrgReportHtml(r) {
  const month = new Date(r.generatedAt).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const head = `My4MLife at Work — ${esc(r.company)} — ${month}`;
  const css = 'body{font-family:Georgia,serif;color:#0a1628;max-width:720px;margin:32px auto;padding:0 20px;line-height:1.5}h1{font-size:24px;border-bottom:2px solid #0a1628;padding-bottom:8px}h2{font-size:18px;margin-top:28px}.stat{font-size:34px;font-weight:700}.row{display:flex;align-items:center;margin:6px 0;font-size:15px}.lab{width:220px}.bar{height:14px;background:#2f6f8f;border-radius:3px}.muted{color:#666;font-size:13px}.card{border:2px solid #0a1628;border-radius:8px;padding:16px 20px;margin-top:32px}.card a{color:#0a1628;font-weight:700}@media print{body{margin:0}}';
  const wrap = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${head}</title><style>${css}</style></head><body><h1>${head}</h1>${body}</body></html>`;
  if (r.suppressed) return wrap(`<p>${esc(r.message)}</p><p class="muted">This report shows group totals only. Nothing is shown about any one person.</p>`);
  const bar = (x) => x.hidden ? `<span class="muted">${esc(x.display)}</span>` : `<span class="bar" style="width:${x.share * 2}px"></span>&nbsp;${x.share}%`;
  const rows = (arr) => arr.map((x) => `<div class="row"><span class="lab">${esc(x.label)}</span>${bar(x)}</div>`).join('');
  const top = r.topFactor ? `your top risk, ${esc(r.topFactor)}` : 'your top risk';
  const body = `<h2>Who has joined</h2><p class="stat">${r.enrolled} people</p>`
    + (r.participation !== null ? `<p>${r.participation}% of your team has taken the MindSpan assessment.</p>` : '')
    + (r.healthWaiting ? `<p class="muted">${HEALTH_WAIT}</p>` : '')
    + (r.averageScore !== null ? `<h2>Current group average</h2><p class="stat">${r.averageScore} / 100</p><p class="muted">Lower is better. Group average only.</p>` : '')
    + (r.trend ? `<h2>Change among people who retook MindSpan</h2><p class="stat">${r.trend.change === 0 ? 'No change' : `${r.trend.change < 0 ? 'Down' : 'Up'} ${Math.abs(r.trend.change)} point${Math.abs(r.trend.change) === 1 ? '' : 's'}`}</p><p class="muted">${r.trend.retook} people with two or more assessments, first to latest. Lower is better. New joiners do not move this number.</p>` : '')
    + (r.bands.length ? `<h2>How the group is doing</h2>${rows(r.bands)}` : '')
    + (r.factors.length ? `<h2>Where the group is most at risk</h2><p class="muted">Share of the group with each area in their personal top three.</p>${rows(r.factors)}` : '')
    + (r.dailyParticipation !== null ? `<h2>Daily-count participation</h2><p class="stat">${r.dailyParticipation}%</p><p class="muted">Share of registered people who kept their daily counts this month.</p>` : '')
    + (r.followThrough !== null ? `<h2>Follow-through to a next step</h2><p class="stat">${r.followThrough}%</p><p class="muted">A rate only. You never learn who, and never which step.</p>` : '')
    + (r.challenge ? `<h2>Step challenge</h2><p>Your company is ranked <strong>#${r.challenge.rank}</strong> of ${r.challenge.of} companies.</p>` : '')
    + (r.rewards ? `<h2>Participation rewards</h2><p class="stat">${r.rewards.earned} earned</p><p>Participation rewards earned: ${r.rewards.earned}, delivered: ${r.rewards.delivered}.</p><p class="muted">A count only. Never who.</p>` : '')
    + `<div class="card"><h2 style="margin-top:0">Next step</h2><p><strong>Lunch-and-learn on your top risk with the My4MLife team</strong></p><p>A live session for your team on ${top}.</p><p><a href="${NEXT_STEP_URL}">${NEXT_STEP_URL}</a></p></div>`
    + `<p class="muted">Group totals only. Nobody's name, contact details, or individual results appear in this report.</p><p class="muted">Employees own their accounts; the company sees group totals only.</p>`;
  return wrap(body);
}
