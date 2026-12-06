// Pure PEO-level rollup of the monthly HR report. No I/O, no PII. Inputs are per-company ROWS (sums and counts built from members),
// so pooled figures are computed from members, never an average of averages. Privacy: nothing under minGroup is ever shown;
// family accounts never count; MindSpan is LOWER-is-better; trend is like-for-like (people with 2+ assessments).
import { scoreOf } from './work-hr-report-core.mjs';

const MIN = 10;
const hist = (u) => (Array.isArray(u.scoreHistory) ? u.scoreHistory.map(Number).filter(Number.isFinite) : []);
const pct = (n, d) => (d > 0 ? Math.max(0, Math.min(100, Math.round((n / d) * 100))) : null);
const rate = (v) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== '' ? Math.max(0, Math.min(100, Number(v))) : null);

/** One company's contribution: counts and sums only, never a person. */
export function orgRollupRow(users, { orgCode, company, headcount, daily, rewards, week12 } = {}) {
  const members = (users ?? []).filter((u) => u && u.orgCode === orgCode && !u.familyTag);
  const scores = members.map(scoreOf).filter((s) => s !== null);
  const deltas = members.map(hist).filter((h) => h.length >= 2).map((h) => h[h.length - 1] - h[0]);
  const d = rate(daily); const hc = Number(headcount);
  const w = week12 && Number(week12.of) > 0 ? { done: Math.max(0, Number(week12.done) || 0), of: Number(week12.of) } : null;
  return {
    orgCode, company: company || orgCode, enrolled: members.length, headcount: hc > 0 ? hc : null,
    scoreN: scores.length, scoreSum: scores.reduce((a, b) => a + b, 0),
    retook: deltas.length, deltaSum: deltas.reduce((a, b) => a + b, 0),
    dailyActive: d === null ? null : Math.round((d / 100) * members.length),
    week12: w, rewards: rewards ? { earned: Number(rewards.earned) || 0, delivered: Number(rewards.delivered) || 0 } : null,
  };
}

export function buildPeoRollup(rows, { peoId, minGroup = MIN, now = new Date() } = {}) {
  const live = (rows ?? []).filter((r) => r && r.enrolled > 0);
  const base = { peoId, generatedAt: now.toISOString(), minGroup };
  const sum = (arr, f) => arr.reduce((a, r) => a + f(r), 0);
  const enrolled = sum(live, (r) => r.enrolled);
  if (enrolled < minGroup) return { ...base, suppressed: true, message: `Fewer than ${minGroup} people have joined so far` };
  const withHc = live.filter((r) => r.headcount);
  const covered = sum(withHc, (r) => r.headcount);
  const scoreN = sum(live, (r) => r.scoreN), retook = sum(live, (r) => r.retook);
  const dailyRows = live.filter((r) => r.dailyActive !== null && r.dailyActive !== undefined);
  const dailyBase = sum(dailyRows, (r) => r.enrolled);
  const w12 = live.filter((r) => r.week12);
  const w12Of = sum(w12, (r) => r.week12.of), w12Done = sum(w12, (r) => r.week12.done);
  const rw = live.filter((r) => r.rewards);
  const earned = sum(rw, (r) => r.rewards.earned);
  const big = live.filter((r) => r.enrolled >= minGroup).sort((a, b) => b.enrolled - a.enrolled || a.company.localeCompare(b.company));
  const small = live.filter((r) => r.enrolled < minGroup);
  const smallEnrolled = sum(small, (r) => r.enrolled);
  return {
    ...base, suppressed: false, companiesLive: live.length, enrolled, covered: covered || null,
    participation: covered ? pct(sum(withHc, (r) => r.enrolled), covered) : null,
    averageScore: scoreN >= minGroup ? Math.round(sum(live, (r) => r.scoreSum) / scoreN) : null,
    trend: retook >= minGroup ? { retook, change: Math.round((sum(live, (r) => r.deltaSum) / retook) * 10) / 10 } : null,
    activeRate: dailyBase >= minGroup ? pct(sum(dailyRows, (r) => r.dailyActive), dailyBase) : null,
    week12: w12Of >= minGroup ? { done: w12Done, of: w12Of, rate: pct(w12Done, w12Of) } : null,
    rewards: earned >= minGroup && enrolled >= minGroup ? { earned, delivered: sum(rw, (r) => r.rewards.delivered) } : null,
    clients: big.map((r) => ({
      company: r.company, enrolled: r.enrolled, participation: r.headcount ? pct(r.enrolled, r.headcount) : null,
      averageScore: r.scoreN >= minGroup ? Math.round(r.scoreSum / r.scoreN) : null,
      activeRate: r.dailyActive !== null && r.dailyActive !== undefined ? pct(r.dailyActive, r.enrolled) : null,
    })),
    smaller: small.length && smallEnrolled >= minGroup ? { count: small.length, enrolled: smallEnrolled } : null,
  };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function renderPeoRollupHtml(r, { name } = {}) {
  const month = new Date(r.generatedAt).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const head = `My4MLife at Work — ${esc(name ?? r.peoId)} — all clients — ${month}`;
  const css = 'body{font-family:Georgia,serif;color:#0a1628;max-width:760px;margin:32px auto;padding:0 20px;line-height:1.5}h1{font-size:24px;border-bottom:2px solid #0a1628;padding-bottom:8px}h2{font-size:18px;margin-top:28px}.stat{font-size:34px;font-weight:700}.muted{color:#666;font-size:13px}table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:6px 10px;border-bottom:1px solid #ccd}@media print{body{margin:0}}';
  const wrap = (b) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${head}</title><style>${css}</style></head><body><h1>${head}</h1>${b}</body></html>`;
  if (r.suppressed) return wrap(`<p>${esc(r.message)}</p><p class="muted">This report shows group totals only. Nothing is shown about any one person.</p>`);
  const dash = (v, f = (x) => x) => (v === null || v === undefined ? '&ndash;' : f(v));
  const t = r.trend;
  const body = `<h2>Across all your clients</h2><p class="stat">${r.enrolled} people in ${r.companiesLive} ${r.companiesLive === 1 ? 'company' : 'companies'}</p>`
    + (r.participation !== null ? `<p>${r.participation}% of the ${r.covered} employees covered have taken the MindSpan assessment.</p>` : '')
    + (r.averageScore !== null ? `<h2>Current group average</h2><p class="stat">${r.averageScore} / 100</p><p class="muted">Lower is better. Group average only.</p>` : '')
    + (t ? `<h2>Change among people who retook MindSpan</h2><p class="stat">${t.change === 0 ? 'No change' : `${t.change < 0 ? 'Down' : 'Up'} ${Math.abs(t.change)} point${Math.abs(t.change) === 1 ? '' : 's'}`}</p><p class="muted">${t.retook} people with two or more assessments, first to latest, across all clients. Lower is better. New joiners do not move this number.</p>` : '')
    + (r.activeRate !== null ? `<h2>Daily-count participation</h2><p class="stat">${r.activeRate}%</p><p class="muted">Share of registered people who kept their daily counts this month.</p>` : '')
    + (r.week12 ? `<h2>Week-12 completion</h2><p class="stat">${r.week12.rate}%</p><p class="muted">Share of people due to finish week 12 who did.</p>` : '')
    + (r.rewards ? `<h2>Participation rewards</h2><p>Earned: ${r.rewards.earned}, delivered: ${r.rewards.delivered}.</p><p class="muted">A count only. Never who.</p>` : '')
    + (r.clients.length ? `<h2>By client</h2><table><tr><th>Client</th><th>Enrolled</th><th>Joined</th><th>Average (lower is better)</th><th>Daily active</th></tr>${r.clients.map((c) => `<tr><td>${esc(c.company)}</td><td>${c.enrolled}</td><td>${dash(c.participation, (v) => `${v}%`)}</td><td>${dash(c.averageScore)}</td><td>${dash(c.activeRate, (v) => `${v}%`)}</td></tr>`).join('')}${r.smaller ? `<tr><td>${r.smaller.count} smaller companies (combined)</td><td>${r.smaller.enrolled}</td><td>&ndash;</td><td>&ndash;</td><td>&ndash;</td></tr>` : ''}</table><p class="muted">A client appears by name only with 10 or more people enrolled.</p>` : '')
    + `<p class="muted">Group totals only. Nobody's name, contact details, or individual results appear in this report. Family and partner accounts are not counted.</p>`;
  return wrap(body);
}
