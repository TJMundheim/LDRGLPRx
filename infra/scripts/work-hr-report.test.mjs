import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOrgReport, renderOrgReportHtml } from './work-hr-report-core.mjs';

const mk = (n, over = {}) => Array.from({ length: n }, (_, i) => ({
  id: `uid-secret-${i}`, primaryEmail: `jane${i}@acme.test`, firstName: `Jane${i}`, phone: `555-01${i}`, orgCode: 'acme',
  mindspanScore: 20 + i, auditTop3: JSON.stringify([{ id: 'gut-microbiome', label: 'Gut health' }, { id: 'sleep', label: 'Sleep' }, { id: i % 2 ? 'stress' : 'cognitive', label: i % 2 ? 'Stress' : 'Memory and focus' }]),
  orders: [{ sku: 'push-patch' }], ...over,
}));
const opts = { orgCode: 'acme', company: 'Acme Co', now: new Date('2026-12-03T12:00:00Z') };

test('under 10 enrolled shows only the fewer-than message', () => {
  const r = buildOrgReport(mk(9), opts);
  assert.equal(r.suppressed, true);
  assert.equal(r.enrolled, undefined);
  const html = renderOrgReportHtml(r);
  assert.match(html, /Fewer than 10 people have joined so far/);
  assert.doesNotMatch(html, /\b9 people\b/);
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
test('sub-groups under the minimum are hidden, not counted', () => {
  const users = mk(12); users[0].mindspanScore = 90; // lone "Act now"
  const r = buildOrgReport(users, opts);
  const act = r.bands.find((b) => b.label === 'Act now');
  assert.equal(act.hidden, true);
  assert.equal(act.share, undefined);
  const html = renderOrgReportHtml(r);
  assert.match(html, /Fewer than 10 people/);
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
  assert.match(html, /Lunch-and-learn on your top risk with Dr\. TJ/);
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
