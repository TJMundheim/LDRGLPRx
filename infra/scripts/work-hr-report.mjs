#!/usr/bin/env node
// HR aggregate report for My4MLife at Work. Default: dry run on fixture data.
// Usage: node infra/scripts/work-hr-report.mjs --org CODE [--company "Name"] [--headcount N] [--out DIR] [--live]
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

let users, challengeMap = {};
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
      ProjectionExpression: 'orgCode, mindspanScore, mindspanBand, auditTop3, intakeAnswers', // no PII fetched
    }));
    users.push(...(r.Items ?? [])); key = r.LastEvaluatedKey;
  } while (key);
} else {
  const fx = JSON.parse(readFileSync(new URL('./fixtures/work-hr-report/users.json', import.meta.url), 'utf8'));
  users = fx.users; challengeMap = fx.challenge ?? {};
}
const report = buildOrgReport(users, { orgCode: org, company: opt('--company', org), headcount: opt('--headcount'), challenge: challengeMap[org] });
mkdirSync(out, { recursive: true });
const file = `${out.replace(/\/$/, '')}/${org}-${report.generatedAt.slice(0, 7)}.html`;
writeFileSync(file, renderOrgReportHtml(report));
console.log(`${live ? 'LIVE' : 'DRY RUN (fixture)'}: wrote ${file} (${report.suppressed ? 'suppressed' : report.enrolled + ' enrolled'})`);
