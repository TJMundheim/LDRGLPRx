import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orgRollupRow, buildPeoRollup, renderPeoRollupHtml } from './work-peo-rollup-core.mjs';

const mk = (code, n, over = {}) => Array.from({ length: n }, (_, i) => ({
  id: `uid-secret-${code}-${i}`, primaryEmail: `p${i}@${code}.test`, firstName: `Pat${i}`, orgCode: code,
  mindspanScore: 40, scoreHistory: [50, 40], ...over,
}));
const row = (code, n, o = {}, users = {}) => orgRollupRow(mk(code, n, users), { orgCode: code, company: `${code} Co`, ...o });
const NOW = new Date('2026-12-03T12:00:00Z');
const opts = { peoId: 'acme-peo', now: NOW };

test('row counts members only: family accounts and other orgs are excluded', () => {
  const r = orgRollupRow([...mk('a', 12), ...mk('a', 5, { familyTag: 'f' }), ...mk('b', 4)], { orgCode: 'a', company: 'A' });
  assert.equal(r.enrolled, 12);
  assert.equal(r.retook, 12);
  assert.equal(r.deltaSum, -120);
});
test('totals: companies live, enrolled, participation against covered headcount', () => {
  const t = buildPeoRollup([row('a', 20, { headcount: 40 }), row('b', 12, { headcount: 60 }), row('c', 3, { headcount: 10 })], opts);
  assert.equal(t.suppressed, false);
  assert.equal(t.companiesLive, 3);
  assert.equal(t.enrolled, 35);
  assert.equal(t.covered, 110);
  assert.equal(t.participation, 32);
});
test('under 10 enrolled across the whole PEO is suppressed', () => {
  const t = buildPeoRollup([row('a', 6), row('b', 3)], opts);
  assert.equal(t.suppressed, true);
  assert.doesNotMatch(renderPeoRollupHtml(t), /\b9 people\b/);
});
test('trend is like-for-like from members, not an average of averages', () => {
  const a = orgRollupRow(mk('a', 10, { scoreHistory: [50, 40] }), { orgCode: 'a', company: 'A' }); // -10 x10
  const b = orgRollupRow(mk('b', 30, { scoreHistory: [50, 48] }), { orgCode: 'b', company: 'B' }); // -2 x30
  const t = buildPeoRollup([a, b], opts);
  assert.equal(t.trend.retook, 40);
  assert.equal(t.trend.change, -4); // (-100 + -60) / 40, not (-10 + -2) / 2 = -6
});
test('joiners with one assessment never move the trend; trend hidden under 10 retakers', () => {
  const t = buildPeoRollup([row('a', 15, {}, { scoreHistory: [40] }), row('b', 12, {}, { scoreHistory: [50, 40] })], opts);
  assert.equal(t.trend.retook, 12);
  const few = buildPeoRollup([row('a', 15, {}, { scoreHistory: [40] }), row('b', 9, {}, { scoreHistory: [50, 40] })], opts);
  assert.equal(few.trend, null);
  assert.equal(few.averageScore, 40); // average still shows (24 scored)
});
test('average score is pooled over members and lower is better', () => {
  const t = buildPeoRollup([row('a', 10, {}, { mindspanScore: 20 }), row('b', 30, {}, { mindspanScore: 40 })], opts);
  assert.equal(t.averageScore, 35);
  assert.match(renderPeoRollupHtml(t), /Lower is better/);
});
test('per-client table lists only 10+ clients; smaller ones combine only when the combined group is 10+', () => {
  const big = row('big', 25), mid = row('mid', 10);
  let t = buildPeoRollup([big, mid, row('s1', 4), row('s2', 3), row('s3', 5)], opts);
  assert.deepEqual(t.clients.map((c) => c.company), ['big Co', 'mid Co']);
  assert.deepEqual(t.smaller, { count: 3, enrolled: 12 });
  t = buildPeoRollup([big, mid, row('s1', 4), row('s2', 3)], opts);
  assert.equal(t.smaller, null);
  const html = renderPeoRollupHtml(t);
  assert.doesNotMatch(html, /s1 Co|s2 Co|smaller compan/);
  assert.match(html, /big Co/);
  assert.match(renderPeoRollupHtml(buildPeoRollup([big, mid, row('s1', 4), row('s2', 3), row('s3', 5)], opts)), /3 smaller companies \(combined\)/);
});
test('a client under 10 never gets its own score or rate', () => {
  const t = buildPeoRollup([row('big', 25), row('tiny', 9, { daily: 80 })], opts);
  assert.equal(t.clients.length, 1);
  assert.doesNotMatch(JSON.stringify(t.clients), /tiny/);
});
test('active rate pooled from daily rates; hidden when the base is under 10', () => {
  const t = buildPeoRollup([row('a', 20, { daily: 50 }), row('b', 20, { daily: 100 })], opts);
  assert.equal(t.activeRate, 75);
  assert.equal(buildPeoRollup([row('a', 20), row('b', 20)], opts).activeRate, null);
  assert.equal(buildPeoRollup([row('a', 20), row('b', 9, { daily: 100 })], opts).activeRate, null);
});
test('week-12 completion appears only where reported and the base is 10+', () => {
  const t = buildPeoRollup([row('a', 20, { week12: { done: 8, of: 20 } }), row('b', 20)], opts);
  assert.deepEqual(t.week12, { done: 8, of: 20, rate: 40 });
  assert.equal(buildPeoRollup([row('a', 20, { week12: { done: 3, of: 9 } }), row('b', 20)], opts).week12, null);
});
test('rewards only when enrolled and earned are both 10+', () => {
  assert.deepEqual(buildPeoRollup([row('a', 20, { rewards: { earned: 7, delivered: 2 } }), row('b', 20, { rewards: { earned: 5, delivered: 1 } })], opts).rewards, { earned: 12, delivered: 3 });
  assert.equal(buildPeoRollup([row('a', 20, { rewards: { earned: 9, delivered: 2 } })], opts).rewards, null);
});
test('html carries no names, emails or ids, and escapes company names', () => {
  const users = mk('x', 12);
  const r = orgRollupRow(users, { orgCode: 'x', company: '<b>Evil</b> & Co' });
  const html = renderPeoRollupHtml(buildPeoRollup([r], opts)).replace(/<style>.*<\/style>/, '');
  assert.match(html, /&lt;b&gt;Evil/);
  for (const bad of [/Pat\d/, /@x\.test/, /uid-secret/]) assert.doesNotMatch(html, bad);
  assert.match(html, /group totals only/i);
});
test('inputs are not mutated', () => {
  const users = mk('a', 12); const snap = JSON.stringify(users);
  orgRollupRow(users, { orgCode: 'a', company: 'A' });
  assert.equal(JSON.stringify(users), snap);
});

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const cli = new URL('./work-hr-report.mjs', import.meta.url).pathname;
test('CLI --peo is a fixture dry run by default and writes one rollup file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'peo-'));
  const r = spawnSync('node', [cli, '--peo', 'test-peo', '--out', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DRY RUN \(fixture\)/);
  const [f] = readdirSync(dir);
  assert.match(f, /^peo-test-peo-/);
  const html = readFileSync(join(dir, f), 'utf8');
  assert.match(html, /15 people in 2 companies/);
  assert.match(html, /Test Company/);
  assert.doesNotMatch(html, /Other Company|person\d+@/);
});
test('CLI --peo with an unknown id fails; --live without --out is refused', () => {
  assert.equal(spawnSync('node', [cli, '--peo', 'nope', '--out', tmpdir()], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync('node', [cli, '--peo', 'x', '--live'], { encoding: 'utf8' }).status, 2);
});
