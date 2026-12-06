#!/usr/bin/env node
// Seed one baseline AssessmentHistory row per existing member from Users.auditCompletedAt + mindspanScore.
// DRY RUN by default: reads Users (read-only Scan, no PII projected) and prints counts only.
// --apply writes the rows (conditional put: never overwrites an existing row). Never run without Dr. TJ's OK.
// Usage: node infra/scripts/work-assessment-backfill.mjs [--apply] [--help]
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node infra/scripts/work-assessment-backfill.mjs [--apply]\n  Default is a dry run (reads Users, prints a count, writes nothing).\n  --apply writes one baseline row per member with auditCompletedAt (no overwrite).');
  process.exit(0);
}
const apply = args.includes('--apply');
const require = createRequire(new URL('../../lambdas/audit-complete/package.json', import.meta.url));
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, PutCommand } = require('@aws-sdk/lib-dynamodb');
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' }));

let eligible = 0, written = 0, key;
do {
  const r = await ddb.send(new ScanCommand({
    TableName: process.env.USER_PROFILE_TABLE ?? 'Users', ExclusiveStartKey: key,
    FilterExpression: 'attribute_exists(auditCompletedAt)',
    ProjectionExpression: 'userId, auditCompletedAt, mindspanScore, mindspanBand, auditTop3, intakeAnswers', // no PII
  }));
  for (const u of r.Items ?? []) {
    eligible++;
    if (!apply) continue;
    try {
      await ddb.send(new PutCommand({
        TableName: 'AssessmentHistory', ConditionExpression: 'attribute_not_exists(takenAt)',
        Item: {
          userId: u.userId, takenAt: u.auditCompletedAt, score: u.mindspanScore ?? null, band: u.mindspanBand ?? '',
          top3: JSON.stringify(u.auditTop3 ?? []), factorScores: JSON.stringify(u.intakeAnswers ?? {}), source: 'assessment',
        },
      }));
      written++;
    } catch (e) { if (e?.name !== 'ConditionalCheckFailedException') { console.error('write failed:', e?.name); process.exit(1); } }
  }
  key = r.LastEvaluatedKey;
} while (key);
console.log(apply ? `applied: ${written} new rows of ${eligible} eligible` : `dry run: ${eligible} members would get a baseline row (nothing written)`);
