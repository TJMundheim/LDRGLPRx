// node --test infra/scripts/work-reward-config.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { parseArgs, buildItem, knownOrgs, offSteps, mergeOrgs } from './work-reward-config.mjs';

const ARGS = ['--org', 'loman', '--reward', 'Gift card', '--milestone', 'points:500', '--cap', '2', '--starts', '2027-01-01', '--ends', '2027-03-31', '--hr', 'hr@example.com', '--headcount', '120'];
const orgs = ['test-co', 'loman'];
const build = (a) => buildItem(parseArgs(a), { orgs, now: '2026-12-05T00:00:00Z' });
const swap = (flag, val) => { const a = [...ARGS]; a[a.indexOf(flag) + 1] = val; return a; };
const without = (flag) => { const a = [...ARGS]; a.splice(a.indexOf(flag), 2); return a; };

test('knownOrgs reads the real registry', () => { assert.ok(knownOrgs().includes('loman')); });

test('builds the WorkOrg item with the reward and milestone', () => {
  const it = build(ARGS);
  assert.equal(it.orgCode, 'loman');
  assert.deepEqual(it.reward, { active: true, startsAt: '2027-01-01', endsAt: '2027-03-31', perMemberCap: 2,
    milestones: [{ key: 'points-500', kind: 'points', threshold: 500, rewardLabel: 'Gift card' }] });
  assert.equal(it.hrEmail, 'hr@example.com'); assert.equal(it.headcount, 120);
  assert.ok(!JSON.stringify(it).match(/userId|firstName|deliverTo|primaryEmail/));
});
test('weeks milestone accepted', () => assert.equal(build([...ARGS, '--milestone', 'weeks:8']).reward.milestones[1].key, 'weeks-8'));
test('rejects unknown org, bad dates, bad milestone, missing cap', () => {
  assert.throws(() => build(swap('--org', 'nope')), /unknown org/i);
  assert.throws(() => build(swap('--ends', '2026-12-01')), /before/i);
  assert.throws(() => build(swap('--milestone', 'steps:5')), /points:N or weeks:N/);
  assert.throws(() => build(without('--cap')), /--cap/);
});
test('--off builds an off patch, no other reward fields required', () => {
  const it = buildItem(parseArgs(['--org', 'loman', '--off']), { orgs, now: 'x' });
  assert.deepEqual(it, { orgCode: 'loman', off: true });
});
test('CLI dry run by default writes nothing and says so; no attorney wording', () => {
  const r = spawnSync('node', [new URL('./work-reward-config.mjs', import.meta.url).pathname, ...ARGS], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DRY RUN/); assert.doesNotMatch(r.stdout, /attorney/i);
  assert.match(r.stdout, /Dr\. TJ/);
});
test('--off first creates an empty reward map if missing, then sets active false (works with no reward map)', () => {
  const [a, b] = offSteps('2026-12-05T00:00:00Z');
  assert.match(a.UpdateExpression, /reward = if_not_exists\(reward, :empty\)/);
  assert.deepEqual(a.ExpressionAttributeValues[':empty'], { active: false });
  assert.match(b.UpdateExpression, /reward\.active = :f/);
  assert.equal(b.ExpressionAttributeValues[':f'], false);
});

test('mergeOrgs adds active WorkOrg companies and drops deactivated codes', () => {
  const out = mergeOrgs(['loman', 'test-co'], [
    { orgCode: 'acme', company: 'Acme' },
    { orgCode: 'test-co', company: 'Test', active: false },
    { orgCode: 'rewards-only' },
  ]);
  assert.deepEqual(out.sort(), ['acme', 'loman']);
});
