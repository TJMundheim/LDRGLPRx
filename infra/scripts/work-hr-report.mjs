#!/usr/bin/env node
// HR aggregate report for My4MLife at Work. Default: dry run on fixture data.
// Usage: node infra/scripts/work-hr-report.mjs --org CODE [--company "Name"] [--headcount N] [--out DIR] [--detail full|participation] [--earned N --delivered N (fixture)] [--live]
// --live: read-only Scan of the Users table (requires --out). Never writes to AWS.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildOrgReport, renderOrgReportHtml } from './work-hr-report-core.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const org = opt('--org');
const live = args.includes('--live');
const out = opt('--out', live ? undefined : './work-hr-reports');
if (!org) { console.error('usage: --org CODE [--company "Name"] [--headcount N] [--out DIR] [--live]'); process.exit(2); }
if (live && !opt('--out')) { console.error('--live requires --out DIR'); process.exit(2); }

let users, challengeMap = {}, rewards;
if (live) {
  let ddbMod, libMod;
  try {
    const require = createRequire(new URL('../../lambdas/audit-complete/package.json', import.meta.url));
    ddbMod = require('@aws-sdk/client-dynamodb'); libMod = require('@aws-sdk/lib-dynamodb');
  } catch (e) { console.error('AWS SDK not resolvable from lambdas/audit-complete (run pnpm install there first):', e.message); process.exit(1); }
  const ddb = libMod.DynamoDBDocumentClient.from(new ddbMod.DynamoDBClient({ region: 'us-east-2' }));
  users = []; let key;
  do {
    const r = await ddb.send(new libMod.ScanCommand({
      TableName: process.env.USER_PROFILE_TABLE ?? 'Users', ExclusiveStartKey: key,
      FilterExpression: 'orgCode = :o', ExpressionAttributeValues: { ':o': org },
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
    KeyConditionExpression: 'orgCode = :o AND #s = :st', ExpressionAttributeNames: { '#s': 'status' }, ExpressionAttributeValues: { ':o': org, ':st': status },
  }))).Count ?? 0;
  const [open, done] = [await count('earned'), await count('fulfilled')];
  rewards = { earned: open + done, delivered: done };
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
