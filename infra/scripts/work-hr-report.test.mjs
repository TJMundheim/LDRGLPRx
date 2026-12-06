import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOrgReport, renderOrgReportHtml } from './work-hr-report-core.mjs';

const mk = (n, over = {}) => Array.from({ length: n }, (_, i) => ({
  id: `uid-secret-${i}`, primaryEmail: `jane${i}@acme.test`, firstName: `Jane${i}`, phone: `555-01${i}`, orgCode: 'acme',
  mindspanScore: 20 + i, auditTop3: JSON.stringify([{ id: 'gut-microbiome', label: 'Gut health' }, { id: 'sleep', label: 'Sleep' }, { id: i % 2 ? 'stress' : 'cognitive', label: i % 2 ? 'Stress' : 'Memory and focus' }]),
  orders: [{ sku: 'push-patch' }], ...over,
}));
const opts = { orgCode: 'acme', company: 'Acme Co', now: new Date('2026-12-03T12:00:00Z') };

test('a small company gets participation from the first person; health waits for 3 results', () => {
  const r = buildOrgReport(mk(2), { ...opts, headcount: 8 });
  assert.equal(r.suppressed, false);
  assert.equal(r.enrolled, 2);
  assert.equal(r.participation, 25);
  assert.equal(r.averageScore, null); assert.deepEqual(r.bands, []); assert.deepEqual(r.factors, []); assert.equal(r.topFactor, null); assert.equal(r.trend, null);
  const html = renderOrgReportHtml(r);
  assert.match(html, /2 people/);
  assert.match(html, /Health averages appear once 3 people have taken the assessment\./);
  assert.doesNotMatch(html, /Current group average|most at risk/);
  const one = buildOrgReport(mk(1), opts);
  assert.equal(one.enrolled, 1); assert.equal(one.averageScore, null);
  assert.equal(buildOrgReport(mk(3), opts).averageScore, 21);
  assert.equal(buildOrgReport(mk(3), opts).topFactor, 'Gut health');
});
test('nobody joined yet: nothing to report', () => {
  assert.equal(buildOrgReport([], opts).suppressed, true);
});
test('only the requested org is counted', () => {
  const r = buildOrgReport([...mk(10), ...mk(5, { orgCode: 'other' })], opts);
  assert.equal(r.enrolled, 10);
});
test('participation, average, bands and heat map', () => {
  const r = buildOrgReport(mk(20), { ...opts, headcount: 80 });
  assert.equal(r.enrolled, 20);
  assert.equal(r.participation, 25);
  assert.equal(r.averageScore, 30); // 20..39 -> 29.5 rounds to 30
  assert.equal(r.factors[0].label, 'Gut health');
  assert.equal(r.factors[0].share, 100);
  assert.equal(r.topFactor, 'Gut health');
  assert.ok(r.bands.some((b) => !b.hidden));
});
test('a lone band is hidden, not counted', () => {
  const users = mk(12); users[0].mindspanScore = 90; // lone "Act now"
  const r = buildOrgReport(users, opts);
  const act = r.bands.find((b) => b.label === 'Act now');
  assert.equal(act.hidden, true);
  assert.equal(act.share, undefined);
  const html = renderOrgReportHtml(r);
  assert.match(html, /Fewer than 3 people/);
});
test('challenge rank printed when present, absent otherwise', () => {
  const withC = renderOrgReportHtml(buildOrgReport(mk(10), { ...opts, challenge: { rank: 3, of: 12 } }));
  assert.match(withC, /#3<\/strong> of 12/);
  assert.doesNotMatch(renderOrgReportHtml(buildOrgReport(mk(10), opts)), /Step challenge/);
});
test('html never contains names, emails, phones, ids, individual scores, or orders', () => {
  const html = renderOrgReportHtml(buildOrgReport(mk(12), { ...opts, headcount: 50 })).replace(/<style>.*<\/style>/, '');
  for (const bad of [/Jane\d/, /@acme\.test/, /555-01/, /uid-secret/, /push-patch/i, /order/i, /purchase/i]) assert.doesNotMatch(html, bad);
});
test('header, next-step card last, and banned strings absent', () => {
  const html = renderOrgReportHtml(buildOrgReport(mk(12), opts));
  assert.match(html, /<h1>My4MLife at Work — Acme Co — December 2026<\/h1>/);
  assert.match(html, /Lunch-and-learn on your top risk with the My4MLife team/);
  assert.doesNotMatch(html, /Dr\. TJ/); // the program runs without the founder
  assert.match(html, /Gut health/);
  assert.match(html, /https:\/\/my4mlife\.com\/work#lunch-and-learn/);
  assert.ok(html.indexOf('Next step') > html.indexOf('Where the group is most at risk'));
  assert.doesNotMatch(html, /\$\d|FDA-approved|coming soon/i);
});
test('score derives from intakeAnswers when no stored score', () => {
  const users = mk(10).map((u) => ({ ...u, mindspanScore: undefined, intakeAnswers: JSON.stringify({ a: 2, b: 3, 'already-diagnosed': 1 }) }));
  assert.equal(buildOrgReport(users, opts).averageScore, 50);
});
test('company name is HTML-escaped', () => {
  assert.match(renderOrgReportHtml(buildOrgReport(mk(10), { ...opts, company: '<b>X</b>' })), /&lt;b&gt;X/);
});
test('a user who moved to another company or cleared their tag is excluded; input is not mutated', () => {
  const users = [...mk(10, { orgCode: 'test-co' }), ...mk(3, { orgCode: 'other-co', formerOrgCode: 'test-co' }), ...mk(2, { orgCode: '' })];
  const before = JSON.stringify(users);
  const r = buildOrgReport(users, { ...opts, orgCode: 'test-co' });
  assert.equal(r.enrolled, 10);
  assert.equal(JSON.stringify(users), before);
});
test('footer states employees own their accounts', () => {
  assert.match(renderOrgReportHtml(buildOrgReport(mk(10), opts)), /Employees own their accounts; the company sees group totals only\./);
});

test('rewards counts show from the first person', () => {
  const shown = buildOrgReport(mk(12), { ...opts, rewards: { earned: 14, delivered: 6 } });
  assert.deepEqual(shown.rewards, { hidden: false, earned: 14, delivered: 6 });
  assert.match(renderOrgReportHtml(shown), /Participation rewards earned: 14, delivered: 6/);
  const few = buildOrgReport(mk(4), { ...opts, rewards: { earned: 2, delivered: 1 } });
  assert.deepEqual(few.rewards, { hidden: false, earned: 2, delivered: 1 });
  assert.match(renderOrgReportHtml(few), /Participation rewards earned: 2, delivered: 1/);
  assert.equal(buildOrgReport(mk(12), opts).rewards, null);
  assert.doesNotMatch(renderOrgReportHtml(buildOrgReport(mk(12), opts)), /Participation rewards/);
});
test('report and JSON carry no name, email, user id or per-person points', () => {
  const r = buildOrgReport(mk(12), { ...opts, rewards: { earned: 14, delivered: 6 }, daily: 61, followThrough: 22 });
  const blob = JSON.stringify(r) + renderOrgReportHtml(r).replace(/<style>.*<\/style>/, '');
  for (const bad of [/Jane\d/, /@acme\.test/, /uid-secret/, /555-01/, /points/i, /userId/]) assert.doesNotMatch(blob, bad);
});
test('spouse rows (familyTag, no orgCode) never change the enrolled count', () => {
  const spouses = mk(6, { orgCode: undefined, familyTag: 'fam-1', familyKind: 'spouse' });
  assert.equal(buildOrgReport([...mk(10), ...spouses], opts).enrolled, 10);
  assert.equal(buildOrgReport([...mk(4), ...spouses], opts).enrolled, 4);
});
test("detail 'full' is the default; 'participation' drops score, bands, factors and trend", () => {
  const f = buildOrgReport(mk(12, { scoreHistory: [30, 26] }), { ...opts, daily: 61, followThrough: 22 });
  assert.equal(f.detail, 'full');
  assert.equal(f.trend.change, -4); assert.equal(f.trend.retook, 12);
  const html = renderOrgReportHtml(f);
  assert.match(html, /Down 4 points/);
  assert.match(html, /Daily-count participation/);
  assert.match(html, /Follow-through to a next step/);
  const p = buildOrgReport(mk(12), { ...opts, detail: 'participation', daily: 61, headcount: 24 });
  assert.equal(p.averageScore, null); assert.deepEqual(p.bands, []); assert.deepEqual(p.factors, []); assert.equal(p.trend, null);
  assert.equal(p.participation, 50);
  const ph = renderOrgReportHtml(p);
  for (const bad of [/Current group average/, /How the group is doing/, /most at risk/]) assert.doesNotMatch(ph, bad);
});

test('trend is like-for-like: single-assessment joiners never move it; hidden under 3 retakers', () => {
  const two = [...mk(2, { scoreHistory: [40, 30] }), ...mk(5, { scoreHistory: [90] })];
  assert.equal(buildOrgReport(two, opts).trend, null);
  const three = [...mk(3, { scoreHistory: [40, 30] }), ...mk(20, { scoreHistory: [90] })];
  const r = buildOrgReport(three, opts);
  assert.deepEqual(r.trend, { retook: 3, change: -10 });
  assert.match(renderOrgReportHtml(r), /Change among people who retook MindSpan/);
  assert.doesNotMatch(renderOrgReportHtml(r), /since last month/);
});
test('family-tagged accounts never count in the HR report', () => {
  const r = buildOrgReport([...mk(10), ...mk(5, { familyTag: 'abc12345' })], opts);
  assert.equal(r.enrolled, 10);
  assert.equal(buildOrgReport([...mk(2), ...mk(5, { familyTag: 'abc12345' })], opts).enrolled, 2);
});
