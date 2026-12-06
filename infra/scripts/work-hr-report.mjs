#!/usr/bin/env node
// HR aggregate report for My4MLife at Work. Default: dry run on fixture data.
// Usage: node infra/scripts/work-hr-report.mjs --org CODE [--company "Name"] [--headcount N] [--out DIR] [--detail full|participation] [--earned N --delivered N (fixture)] [--live]
// PEO rollup: node infra/scripts/work-hr-report.mjs --peo <peoId> [--out DIR] [--live]  (all clients sharing the peoId; dry run on fixtures unless --live)
// --live: read-only Scan of the Users table (requires --out). Never writes to AWS.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildOrgReport, renderOrgReportHtml } from './work-hr-report-core.mjs';
import { orgRollupRow, buildPeoRollup, renderPeoRollupHtml } from './work-peo-rollup-core.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const org = opt('--org');
const peo = opt('--peo');
const live = args.includes('--live');
const out = opt('--out', live ? undefined : './work-hr-reports');
if (!org && !peo) { console.error('usage: --org CODE | --peo ID [--company "Name"] [--headcount N] [--out DIR] [--live]'); process.exit(2); }
if (live && !opt('--out')) { console.error('--live requires --out DIR'); process.exit(2); }

/** Read-only AWS client (lambdas/audit-complete SDK). Never writes. */
function liveClient() {
  let ddbMod, libMod;
  try {
    const require = createRequire(new URL('../../lambdas/audit-complete/package.json', import.meta.url));
    ddbMod = require('@aws-sdk/client-dynamodb'); libMod = require('@aws-sdk/lib-dynamodb');
  } catch (e) { console.error('AWS SDK not resolvable from lambdas/audit-complete (run pnpm install there first):', e.message); process.exit(1); }
  return { libMod, ddb: libMod.DynamoDBDocumentClient.from(new ddbMod.DynamoDBClient({ region: 'us-east-2' })) };
}
async function fetchOrgLive({ libMod, ddb }, code) {
  const users = []; let key;
  do {
    const r = await ddb.send(new libMod.ScanCommand({
      TableName: process.env.USER_PROFILE_TABLE ?? 'Users', ExclusiveStartKey: key,
      FilterExpression: 'orgCode = :o', ExpressionAttributeValues: { ':o': code },
      ProjectionExpression: 'id, orgCode, familyTag, mindspanScore, mindspanBand, auditTop3, intakeAnswers', // no PII fetched
    }));
    users.push(...(r.Items ?? [])); key = r.LastEvaluatedKey;
  } while (key);
  // Like-for-like trend input: each member's scores, oldest first. The id is dropped right after.
  for (const u of users) {
    const h = await ddb.send(new libMod.QueryCommand({ TableName: process.env.ASSESSMENT_HISTORY_TABLE ?? 'AssessmentHistory', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': u.id }, ProjectionExpression: 'score' }));
    u.scoreHistory = (h.Items ?? []).map((i) => i.score).filter((n) => typeof n === 'number'); delete u.id;
  }
  // Counts only: Select COUNT on the byOrg GSI fetches no item fields at all.
  const count = async (status) => (await ddb.send(new libMod.QueryCommand({
    TableName: process.env.WORK_REWARDS_TABLE ?? 'WorkRewards', IndexName: 'byOrg', Select: 'COUNT',
    KeyConditionExpression: 'orgCode = :o AND #s = :st', ExpressionAttributeNames: { '#s': 'status' }, ExpressionAttributeValues: { ':o': code, ':st': status },
  }))).Count ?? 0;
  const [open, done] = [await count('earned'), await count('fulfilled')];
  return { users, rewards: { earned: open + done, delivered: done } };
}

if (peo) { // PEO rollup: every client sharing this peoId, pooled from members. Org-level fields only from WorkOrg.
  let clients, data; // clients: [{ orgCode, company, headcount }]; data: orgCode -> { users, rewards }
  if (live) {
    const c = liveClient(); clients = []; data = {}; let key;
    do {
      const r = await c.ddb.send(new c.libMod.ScanCommand({ TableName: process.env.WORK_ORG_TABLE ?? 'WorkOrg', ExclusiveStartKey: key, ProjectionExpression: 'orgCode, company, peoId, active, headcount' }));
      for (const it of r.Items ?? []) if (it.peoId === peo && it.active !== false && typeof it.company === 'string') clients.push({ orgCode: it.orgCode, company: it.company, headcount: it.headcount });
      key = r.LastEvaluatedKey;
    } while (key);
    for (const cl of clients) data[cl.orgCode] = await fetchOrgLive(c, cl.orgCode);
  } else {
    const fx = JSON.parse(readFileSync(new URL('./fixtures/work-hr-report/users.json', import.meta.url), 'utf8'));
    clients = Object.entries(fx.orgs ?? {}).filter(([, v]) => v.peoId === peo).map(([orgCode, v]) => ({ orgCode, company: v.company }));
    data = Object.fromEntries(clients.map((c) => [c.orgCode, { users: fx.users }]));
  }
  if (!clients.length) { console.error(`no companies found for peoId "${peo}"`); process.exit(1); }
  const rows = clients.map((c) => orgRollupRow(data[c.orgCode].users, { ...c, rewards: data[c.orgCode].rewards }));
  const rollup = buildPeoRollup(rows, { peoId: peo });
  mkdirSync(out, { recursive: true });
  const file = `${out.replace(/\/$/, '')}/peo-${peo}-${rollup.generatedAt.slice(0, 7)}.html`;
  writeFileSync(file, renderPeoRollupHtml(rollup));
  console.log(`${live ? 'LIVE' : 'DRY RUN (fixture)'}: wrote ${file} (${rollup.suppressed ? 'suppressed' : `${rollup.enrolled} enrolled in ${rollup.companiesLive} companies`})`);
  process.exit(0);
}

let users, challengeMap = {}, rewards;
if (live) {
  ({ users, rewards } = await fetchOrgLive(liveClient(), org));
} else {
  const fx = JSON.parse(readFileSync(new URL('./fixtures/work-hr-report/users.json', import.meta.url), 'utf8'));
  users = fx.users; challengeMap = fx.challenge ?? {};
  if (opt('--earned')) rewards = { earned: Number(opt('--earned')), delivered: Number(opt('--delivered', 0)) };
}
const report = buildOrgReport(users, { orgCode: org, company: opt('--company', org), headcount: opt('--headcount'), challenge: challengeMap[org], rewards, detail: opt('--detail', 'full') });
mkdirSync(out, { recursive: true });
const file = `${out.replace(/\/$/, '')}/${org}-${report.generatedAt.slice(0, 7)}.html`;
writeFileSync(file, renderOrgReportHtml(report));
console.log(`${live ? 'LIVE' : 'DRY RUN (fixture)'}: wrote ${file} (${report.suppressed ? 'suppressed' : report.enrolled + ' enrolled'})`);
