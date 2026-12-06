// node --test infra/scripts/work-org.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, validateCode, run, knownOrgs, buildCreate } from './work-org.mjs';

const mkdb = (items = []) => {
  const calls = [];
  return { calls, send: async (c) => { calls.push(c); return c.kind === 'scan' ? { Items: items } : {}; } };
};
const base = () => ({ orgs: { loman: { company: 'Matt Loman', peoId: 'loman' }, 'test-co': { company: 'Test Company', peoId: 'test-peo' } }, now: '2026-12-05T00:00:00.000Z', cardDir: mkdtempSync(join(tmpdir(), 'wo-')) });

test('knownOrgs reads the real registry', () => assert.ok(knownOrgs().loman));
test('validateCode', () => {
  const { orgs } = base();
  for (const c of ['acme', 'a1', 'acme-co-2', 'a'.repeat(32)]) assert.equal(validateCode(c, orgs), c);
  for (const c of ['A', 'a', 'a b', 'ac_me', '../x', 'a'.repeat(33), '', undefined]) assert.throws(() => validateCode(c, orgs));
  assert.throws(() => validateCode('loman', orgs), /already/);
});
test('create is a dry run by default: no db call, prints link and next steps', async () => {
  const db = mkdb(); const out = [];
  await run(parseArgs(['create', '--code', 'acme', '--company', 'Acme Co', '--peo', 'pay-peo', '--hr-email', 'hr@acme.com', '--headcount', '120']), { ...base(), db, log: (s) => out.push(s) });
  assert.equal(db.calls.length, 0);
  const t = out.join('\n');
  assert.match(t, /DRY RUN/);
  assert.match(t, /https:\/\/www\.my4mlife\.com\/work\/join\?org=acme/);
  assert.match(t, /make_card\.py/);
  assert.match(t, /"peoId": "pay-peo"/);
});
test('create --apply writes one WorkOrg item with attribute_not_exists and only org-level fields', async () => {
  const db = mkdb();
  await run(parseArgs(['create', '--code', 'acme', '--company', 'Acme Co', '--hr-email', 'hr@acme.com', '--headcount', '120', '--apply']), { ...base(), db, log() {} });
  assert.equal(db.calls.length, 1);
  const c = db.calls[0];
  assert.equal(c.kind, 'put'); assert.equal(c.TableName, 'WorkOrg');
  assert.equal(c.ConditionExpression, 'attribute_not_exists(orgCode)');
  assert.deepEqual(Object.keys(c.Item).sort(), ['active', 'company', 'createdAt', 'headcount', 'hrEmail', 'orgCode', 'peoId', 'updatedAt'].sort());
  assert.equal(c.Item.peoId, 'acme'); assert.equal(c.Item.active, true); assert.equal(c.Item.headcount, 120);
});
test('create never enables reports or rewards', async () => {
  const db = mkdb();
  await run(parseArgs(['create', '--code', 'acme', '--company', 'Acme Co', '--hr-email', 'hr@acme.com', '--apply']), { ...base(), db, log() {} });
  assert.ok(!('reportsEnabled' in db.calls[0].Item) && !('reward' in db.calls[0].Item));
});
test('create rejects bad input', async () => {
  for (const a of [['--code', 'loman', '--company', 'X'], ['--code', 'Bad Code', '--company', 'X'], ['--code', 'acme'], ['--code', 'acme', '--company', 'X', '--hr-email', 'nope'], ['--code', 'acme', '--company', 'X', '--headcount', '-3'], ['--code', 'acme', '--company', 'X', '--peo', 'BAD PEO']])
    await assert.rejects(run(parseArgs(['create', ...a, '--apply']), { ...base(), db: mkdb(), log() {} }));
});
test('--card writes <code>.json for make_card.py on apply only, and never overwrites', async () => {
  const b = base(); const f = join(b.cardDir, 'acme.json');
  const a = ['create', '--code', 'acme', '--company', 'Acme Co', '--card', '--leader-name', 'Jane Doe', '--leader-title', 'CEO'];
  await run(parseArgs(a), { ...b, db: mkdb(), log() {} });
  assert.ok(!existsSync(f));
  await run(parseArgs([...a, '--apply']), { ...b, db: mkdb(), log() {} });
  assert.deepEqual(JSON.parse(readFileSync(f, 'utf8')), { code: 'acme', company: 'Acme Co', leaderName: 'Jane Doe', leaderTitle: 'CEO' });
  await assert.rejects(run(parseArgs([...a, '--apply']), { ...b, db: mkdb(), log() {} }), /exists/);
});
test('--card requires leader name and title', async () => {
  await assert.rejects(run(parseArgs(['create', '--code', 'acme', '--company', 'A Co', '--card']), { ...base(), db: mkdb(), log() {} }), /leader/);
});
test('deactivate: dry run writes nothing; apply sets active=false, carrying ORGS company for constant codes', async () => {
  const db = mkdb();
  await run(parseArgs(['deactivate', '--code', 'loman']), { ...base(), db, log() {} });
  assert.equal(db.calls.length, 0);
  await run(parseArgs(['deactivate', '--code', 'loman', '--apply']), { ...base(), db, log() {} });
  const c = db.calls[0];
  assert.equal(c.kind, 'update'); assert.equal(c.Key.orgCode, 'loman');
  assert.match(c.UpdateExpression, /active = :f/);
  assert.equal(c.ExpressionAttributeValues[':c'], 'Matt Loman');
  assert.equal(c.ConditionExpression, undefined);
});
test('deactivate/rename of a non-ORGS code requires the item to exist', async () => {
  const db = mkdb();
  await run(parseArgs(['deactivate', '--code', 'acme', '--apply']), { ...base(), db, log() {} });
  assert.equal(db.calls[0].ConditionExpression, 'attribute_exists(orgCode)');
  await run(parseArgs(['rename', '--code', 'acme', '--company', 'Acme Corp', '--apply']), { ...base(), db, log() {} });
  assert.equal(db.calls[1].ExpressionAttributeValues[':c'], 'Acme Corp');
  assert.equal(db.calls[1].ConditionExpression, 'attribute_exists(orgCode)');
});
test('rename needs --company; unknown subcommand fails', async () => {
  await assert.rejects(run(parseArgs(['rename', '--code', 'acme']), { ...base(), db: mkdb(), log() {} }));
  await assert.rejects(run(parseArgs(['frobnicate']), { ...base(), db: mkdb(), log() {} }));
});
test('list merges WorkOrg with the ORGS fallback and prints no employee fields', async () => {
  const db = mkdb([{ orgCode: 'acme', company: 'Acme Co', peoId: 'p', active: true, hrEmail: 'hr@acme.com' }, { orgCode: 'loman', company: 'Loman Group', active: false }]);
  const out = []; await run(parseArgs(['list']), { ...base(), db, log: (s) => out.push(s) });
  const t = out.join('\n');
  assert.match(t, /acme.*Acme Co/); assert.match(t, /loman.*Loman Group.*inactive/); assert.match(t, /test-co/);
  assert.doesNotMatch(t, /hr@acme\.com/);
});

test('create --peo-report-email stores the PEO rollup contact and enables it; bad email is refused', () => {
  const item = buildCreate({ code: 'acme', company: 'Acme Co', peo: 'pay-peo', 'peo-report-email': 'ops@pay.com' }, {}, 'now');
  assert.equal(item.peoReportEmail, 'ops@pay.com');
  assert.equal(item.peoReportsEnabled, true);
  assert.throws(() => buildCreate({ code: 'acme', company: 'Acme Co', 'peo-report-email': 'nope' }, {}, 'now'), /peo-report-email/);
});
