#!/usr/bin/env node
// Store an employer's chosen, employer-funded reward on its WorkOrg item. DRY RUN by default; --apply writes.
//   node infra/scripts/work-reward-config.mjs --org loman --reward "Gift card" --milestone points:500 \
//     --cap 2 --starts 2027-01-01 --ends 2027-03-31 --hr hr@example.com --headcount 120 [--apply]
//   node infra/scripts/work-reward-config.mjs --org loman --off [--apply]      (turns rewards off)
// Turning rewards on for an org needs Dr. TJ's OK. The employer never edits the table; items hold no employee field.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ORGS_FILE = new URL('../../lambdas/audit-complete/src/orgs.ts', import.meta.url);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function knownOrgs() {
  const body = readFileSync(ORGS_FILE, 'utf8').split('export const ORGS')[1]?.split('};')[0] ?? '';
  return [...body.matchAll(/^\s*(?:'([a-z0-9-]+)'|([a-z0-9]+))\s*:\s*\{/gm)].map((m) => m[1] ?? m[2]);
}

/** orgs.ts codes, plus active WorkOrg companies (added with work-org.mjs), minus deactivated ones. */
export function mergeOrgs(fileOrgs, items = []) {
  const set = new Set(fileOrgs);
  for (const it of items) {
    if (!it?.orgCode) continue;
    if (it.active === false) set.delete(it.orgCode);
    else if (it.company) set.add(it.orgCode);
  }
  return [...set];
}

async function liveOrgs() {
  try {
    const req = createRequire(fileURLToPath(new URL('../../lambdas/work-points-scorer/package.json', import.meta.url)));
    const { DynamoDBClient } = req('@aws-sdk/client-dynamodb');
    const { DynamoDBDocumentClient, ScanCommand } = req('@aws-sdk/lib-dynamodb');
    const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' }));
    const items = [];
    let ExclusiveStartKey;
    do {
      const r = await db.send(new ScanCommand({ TableName: 'WorkOrg', ProjectionExpression: 'orgCode, company, active', ExclusiveStartKey }));
      items.push(...(r.Items ?? []));
      ExclusiveStartKey = r.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return mergeOrgs(knownOrgs(), items);
  } catch (e) {
    console.error(`note: could not read WorkOrg (${e.name ?? e.message}); checking orgs.ts only`);
    return knownOrgs();
  }
}

export function parseArgs(argv) {
  const o = { milestones: [], apply: false, off: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--apply') o.apply = true;
    else if (a === '--off') o.off = true;
    else if (a === '--milestone') o.milestones.push(argv[++i]);
    else if (a.startsWith('--')) o[a.slice(2)] = argv[++i];
  }
  return o;
}

export function buildItem(o, { orgs, now }) {
  if (!o.org || !orgs.includes(o.org)) throw new Error(`unknown org "${o.org ?? ''}" (not in orgs.ts or WorkOrg; add it with work-org.mjs)`);
  if (o.off) return { orgCode: o.org, off: true };
  if (!o.reward) throw new Error('--reward "label" is required');
  if (!/^\d+$/.test(o.cap ?? '')) throw new Error('--cap N (max rewards per member) is required');
  if (!DATE.test(o.starts ?? '') || !DATE.test(o.ends ?? '')) throw new Error('--starts and --ends must be YYYY-MM-DD');
  if (o.ends < o.starts) throw new Error('--ends is before --starts');
  if (!o.milestones.length) throw new Error('at least one --milestone points:N or weeks:N is required');
  const milestones = o.milestones.map((m) => {
    const hit = /^(points|weeks):([1-9]\d*)$/.exec(m ?? '');
    if (!hit) throw new Error(`milestone "${m}" must be points:N or weeks:N`);
    return { key: `${hit[1]}-${hit[2]}`, kind: hit[1], threshold: Number(hit[2]), rewardLabel: o.reward };
  });
  return {
    orgCode: o.org, hrEmail: o.hr, headcount: o.headcount ? Number(o.headcount) : undefined,
    reward: { active: true, startsAt: o.starts, endsAt: o.ends, perMemberCap: Number(o.cap), milestones },
    updatedAt: now, updatedBy: 'drtj',
  };
}

/** Two UpdateItem steps: DynamoDB cannot set reward.active when `reward` does not exist yet. */
export function offSteps(now) {
  return [
    { UpdateExpression: 'SET reward = if_not_exists(reward, :empty)', ExpressionAttributeValues: { ':empty': { active: false } } },
    { UpdateExpression: 'SET reward.active = :f, updatedAt = :n, updatedBy = :b', ExpressionAttributeValues: { ':f': false, ':n': now, ':b': 'drtj' } },
  ];
}

async function write(item) {
  const req = createRequire(fileURLToPath(new URL('../../lambdas/work-points-scorer/package.json', import.meta.url)));
  const { DynamoDBClient } = req('@aws-sdk/client-dynamodb');
  const { DynamoDBDocumentClient, UpdateCommand } = req('@aws-sdk/lib-dynamodb');
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' }));
  const now = new Date().toISOString();
  const Key = { orgCode: item.orgCode };
  if (item.off) { // works even when the org has no reward map yet: create an empty one first, then switch it off
    for (const step of offSteps(now)) await db.send(new UpdateCommand({ TableName: 'WorkOrg', Key, ...step }));
    return;
  }
  const sets = { expr: 'SET reward = :r, updatedAt = :n, updatedBy = :b' + (item.hrEmail ? ', hrEmail = :h' : '') + (item.headcount ? ', headcount = :c' : ''),
    vals: { ':r': item.reward, ':n': now, ':b': 'drtj', ...(item.hrEmail && { ':h': item.hrEmail }), ...(item.headcount && { ':c': item.headcount }) } };
  await db.send(new UpdateCommand({ TableName: 'WorkOrg', Key, UpdateExpression: sets.expr, ExpressionAttributeValues: sets.vals }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = parseArgs(process.argv.slice(2));
  try {
    const item = buildItem(o, { orgs: await liveOrgs(), now: new Date().toISOString() });
    console.log(`${o.apply ? 'APPLY' : 'DRY RUN (nothing written)'}: WorkOrg item\n${JSON.stringify(item, null, 2)}`);
    if (!o.apply) console.log('Re-run with --apply to write. Turning rewards on for an org needs Dr. TJ\'s OK.');
    else { await write(item); console.log('Written to WorkOrg.'); }
  } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
}
