#!/usr/bin/env node
// Coordinator tool: add or manage a My4MLife at Work company with NO deploy. DRY RUN by default; --apply writes.
//   node infra/scripts/work-org.mjs create --code acme --company "Acme Co" [--peo <peoId>] [--hr-email a@b.com] [--peo-report-email ops@peo.com] [--headcount 120]
//        [--card --leader-name "Jane Doe" --leader-title "CEO"] [--apply]
//   node infra/scripts/work-org.mjs list
//   node infra/scripts/work-org.mjs deactivate --code acme [--apply]
//   node infra/scripts/work-org.mjs rename --code acme --company "Acme Corp" [--apply]
// Writes org-level fields to the WorkOrg table only (never employee data). Codes are never reused (attribute_not_exists).
// audit-complete reads WorkOrg (cached ~5 min) with orgs.ts as fallback. Needs AWS credentials for --apply and list.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ORGS_FILE = new URL('../../lambdas/audit-complete/src/orgs.ts', import.meta.url);
const CARD_DIR = fileURLToPath(new URL('../../docs/at-work/insert-card/', import.meta.url));
const CODE_RE = /^[a-z0-9-]{2,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FLAGS = new Set(['apply', 'card']);

/** Reads the ORGS constant from orgs.ts: { code: { company, peoId } }. */
export function knownOrgs() {
  const body = readFileSync(ORGS_FILE, 'utf8').split('export const ORGS')[1]?.split('\n};')[0] ?? '';
  const out = {};
  for (const m of body.matchAll(/^\s*(?:'([a-z0-9-]+)'|([a-z0-9]+))\s*:\s*\{\s*company:\s*'([^']*)',\s*peoId:\s*'([^']*)'/gm)) out[m[1] ?? m[2]] = { company: m[3], peoId: m[4] };
  return out;
}

export function parseArgs(argv) {
  const o = { cmd: argv[0] };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`unexpected argument "${a}"`);
    const k = a.slice(2);
    o[k] = FLAGS.has(k) ? true : argv[++i];
  }
  return o;
}

export function validateCode(code, orgs, { allowKnown = false } = {}) {
  if (typeof code !== 'string' || !CODE_RE.test(code)) throw new Error('--code must be 2-32 chars of a-z, 0-9, hyphen');
  if (!allowKnown && Object.prototype.hasOwnProperty.call(orgs, code)) throw new Error(`code "${code}" is already in orgs.ts; codes are never reused`);
  return code;
}
const company = (c) => {
  if (typeof c !== 'string' || !c.trim() || c.length > 80 || /[\u0000-\u001f]/.test(c)) throw new Error('--company "Name" is required (1-80 chars)');
  return c.trim();
};

export function buildCreate(o, orgs, now) {
  const orgCode = validateCode(o.code, orgs);
  const peoId = o.peo ?? orgCode;
  if (!CODE_RE.test(peoId)) throw new Error('--peo must be 2-32 chars of a-z, 0-9, hyphen');
  const item = { orgCode, company: company(o.company), peoId, active: true, createdAt: now, updatedAt: now };
  if (o['hr-email'] !== undefined) { if (!EMAIL_RE.test(o['hr-email'])) throw new Error('--hr-email is not a valid email'); item.hrEmail = o['hr-email']; }
  if (o['peo-report-email'] !== undefined) { // PEO-wide monthly rollup contact (sent once per PEO, to the first valid contact among its clients)
    if (!EMAIL_RE.test(o['peo-report-email'])) throw new Error('--peo-report-email is not a valid email');
    item.peoReportEmail = o['peo-report-email']; item.peoReportsEnabled = true;
  }
  if (o.headcount !== undefined) { if (!/^[1-9]\d*$/.test(o.headcount)) throw new Error('--headcount must be a positive integer'); item.headcount = Number(o.headcount); }
  return item;
}

/** UpdateItem for deactivate/rename. Codes that live only in orgs.ts get a full record so WorkOrg can override them. */
export function buildUpdate(o, orgs, now, kind) {
  const code = validateCode(o.code, orgs, { allowKnown: true });
  const fb = Object.prototype.hasOwnProperty.call(orgs, code) ? orgs[code] : null;
  const name = kind === 'rename' ? company(o.company) : fb?.company;
  const sets = kind === 'rename' ? ['company = :c'] : ['active = :f', 'company = if_not_exists(company, :c)'];
  const vals = { ':c': name ?? '', ':p': fb?.peoId ?? code, ':n': now };
  if (kind === 'deactivate') vals[':f'] = false;
  const req = { kind: 'update', TableName: 'WorkOrg', Key: { orgCode: code },
    UpdateExpression: `SET ${sets.join(', ')}, peoId = if_not_exists(peoId, :p), updatedAt = :n`, ExpressionAttributeValues: vals };
  if (kind === 'deactivate' && !fb) { delete vals[':c']; req.UpdateExpression = req.UpdateExpression.replace(', company = if_not_exists(company, :c)', ''); }
  if (!fb) req.ConditionExpression = 'attribute_exists(orgCode)';
  return req;
}

const joinLink = (code) => `https://www.my4mlife.com/work/join?org=${code}`;

export async function run(o, { db, orgs, now, log = console.log, cardDir = CARD_DIR }) {
  const mode = o.apply ? 'APPLY' : 'DRY RUN (nothing written; add --apply to write)';
  if (o.cmd === 'list') {
    const rows = new Map(Object.entries(orgs).map(([k, v]) => [k, { ...v, active: true, src: 'orgs.ts' }]));
    for (const it of (await db.send({ kind: 'scan', TableName: 'WorkOrg' })).Items ?? [])
      if (typeof it.company === 'string') rows.set(it.orgCode, { company: it.company, peoId: it.peoId ?? it.orgCode, active: it.active !== false, src: 'WorkOrg' });
    for (const [k, r] of [...rows].sort()) log(`${k.padEnd(34)} ${r.company}  (peo ${r.peoId}, ${r.src}${r.active ? '' : ', inactive'})`);
    return;
  }
  if (o.cmd === 'create') {
    const item = buildCreate(o, orgs, now);
    let card;
    if (o.card) {
      if (!o['leader-name'] || !o['leader-title']) throw new Error('--card needs --leader-name and --leader-title');
      card = { path: join(cardDir, `${item.orgCode}.json`), body: { code: item.orgCode, company: item.company, leaderName: o['leader-name'], leaderTitle: o['leader-title'] } };
      if (existsSync(card.path)) throw new Error(`${card.path} exists; not overwriting`);
    }
    log(`${mode}: WorkOrg item\n${JSON.stringify(item, null, 2)}`);
    if (o.apply) {
      await db.send({ kind: 'put', TableName: 'WorkOrg', Item: item, ConditionExpression: 'attribute_not_exists(orgCode)' });
      if (card) writeFileSync(card.path, JSON.stringify(card.body, null, 2) + '\n');
      log('Written. Live within about 5 minutes (Lambda cache); no deploy needed.');
    } else if (card) log(`Would write ${card.path}`);
    log(`\nJoin link: ${joinLink(item.orgCode)}\nNext steps:\n 1. Insert card: ${card ? `edit the "note" in ${card.path}, then ` : `create docs/at-work/insert-card/${item.orgCode}.json (copy test-co.json), then `}run: cd docs/at-work/insert-card && python3 make_card.py ${item.orgCode}.json\n 2. Test the join link in a private window, then follow docs/at-work/operations/onboard-a-company.md (launch kit, kickoff, rewards, HR reports).`);
    return;
  }
  if (o.cmd === 'deactivate' || o.cmd === 'rename') {
    const { kind: _k, ...req } = buildUpdate(o, orgs, now, o.cmd);
    log(`${mode}: ${o.cmd} ${o.code}\n${JSON.stringify(req, null, 2)}`);
    if (o.apply) { await db.send({ kind: 'update', ...req }); log('Written. Live within about 5 minutes.'); }
    return;
  }
  throw new Error('usage: work-org.mjs create|list|deactivate|rename (see header of this file)');
}

async function realDb() {
  const req = createRequire(fileURLToPath(new URL('../../lambdas/work-points-scorer/package.json', import.meta.url)));
  const { DynamoDBClient } = req('@aws-sdk/client-dynamodb');
  const { DynamoDBDocumentClient, PutCommand, UpdateCommand, ScanCommand } = req('@aws-sdk/lib-dynamodb');
  const d = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' }));
  return { async send({ kind, ...p }) {
    if (kind === 'put') return d.send(new PutCommand(p));
    if (kind === 'update') return d.send(new UpdateCommand(p));
    return d.send(new ScanCommand({ TableName: p.TableName, ProjectionExpression: 'orgCode, company, peoId, active' })); // org-level fields only
  } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    const needsDb = o.cmd === 'list' || o.apply;
    await run(o, { db: needsDb ? await realDb() : { send: async () => { throw new Error('no db in dry run'); } }, orgs: knownOrgs(), now: new Date().toISOString() });
  } catch (e) {
    console.error(e.name === 'ConditionalCheckFailedException' ? 'error: code already exists (or item missing); nothing changed' : `error: ${e.message}`);
    process.exit(1);
  }
}
