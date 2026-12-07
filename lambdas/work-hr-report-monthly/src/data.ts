import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { ORGS as FALLBACK } from '../../audit-complete/src/orgs';
import { buildBoard, type Row, type UserTag } from '../../work-challenge-board/src/board';
import { metricRows, usersInPeo } from '../../work-challenge-board/src/data';
import type { Deps, OrgCfg } from './run';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const lambda = new LambdaClient({});
const T = (k: string, d: string) => process.env[k] ?? d;

async function scan(table: string, filter?: [string, Record<string, string>], proj?: string) {
  const items: Record<string, unknown>[] = []; let key: Record<string, unknown> | undefined;
  do {
    const r = await db.send(new ScanCommand({ TableName: table, ExclusiveStartKey: key, ProjectionExpression: proj,
      ...(filter ? { FilterExpression: filter[0], ExpressionAttributeValues: filter[1] } : {}) }));
    items.push(...(r.Items ?? [])); key = r.LastEvaluatedKey;
  } while (key);
  return items;
}
const count = async (orgCode: string, status: string) => (await db.send(new QueryCommand({
  TableName: T('WORK_REWARDS_TABLE', 'WorkRewards'), IndexName: 'byOrg', Select: 'COUNT',
  KeyConditionExpression: 'orgCode = :o AND #s = :st', ExpressionAttributeNames: { '#s': 'status' }, ExpressionAttributeValues: { ':o': orgCode, ':st': status },
}))).Count ?? 0;
const window = (month: string) => ({ start: `${month}-01`, end: `${month}-${String(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate()).padStart(2, '0')}` });

let ORGS: Record<string, { company: string; peoId: string }> = FALLBACK; // refreshed by listOrgs
export const deps: Deps = {
  listOrgs: async () => (ORGS = await loadOrgRegistry(), await scan(T('WORK_ORG_TABLE', 'WorkOrg'))) as unknown as OrgCfg[],
  registry: async () => ORGS,
  company: (code) => ORGS[code]?.company ?? code,
  async users(code) { // no PII fetched; scoreHistory = this member's scores, oldest first (for like-for-like change)
    const rows = await scan(T('USERS_TABLE', 'Users'), ['orgCode = :o', { ':o': code }], 'id, orgCode, familyTag, mindspanScore, auditTop3, intakeAnswers');
    const hist = T('ASSESSMENT_HISTORY_TABLE', 'AssessmentHistory');
    return Promise.all(rows.map(async (u) => {
      const r = await db.send(new QueryCommand({ TableName: hist, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': u.id }, ProjectionExpression: 'score', ScanIndexForward: true }));
      const { id: _id, ...rest } = u; // the id never leaves this function
      return { ...rest, scoreHistory: (r.Items ?? []).map((i) => i.score).filter((n) => typeof n === 'number') };
    }));
  },
  async extras(code, month) {
    const [open, done] = [await count(code, 'earned'), await count(code, 'fulfilled')];
    const reg = ORGS[code]; let challenge = null; let daily: number | null = null;
    if (reg) {
      const w = window(month);
      const members = (await usersInPeo(reg.peoId)) as UserTag[];
      const rows = (await metricRows(members.map((u) => u.id), w, 'count-steps')) as Row[];
      const b = buildBoard(rows, members, ORGS, w, code, new Date().toISOString());
      if (b?.mine.rank) challenge = { rank: b.mine.rank, of: b.companies.filter((c) => c.status === 'ranked').length };
      const mine = members.filter((u) => u.orgCode === code).map((u) => u.id);
      const counted = await metricRows(mine, w, 'count-');
      const days = new Map<string, Set<string>>();
      counted.forEach((r) => { const s = days.get(r.userId) ?? new Set(); s.add(r.dateActionId.slice(0, 10)); days.set(r.userId, s); });
      daily = mine.length ? Math.round(([...days.values()].filter((s) => s.size >= 10).length / mine.length) * 100) : null;
    }
    return { rewards: { earned: open + done, delivered: done }, daily, challenge };
  },
  async getMarker(orgCode, month) {
    return ((await db.send(new GetCommand({ TableName: T('SENT_TABLE', 'SentLog'), Key: { key: `work-hr-report#${orgCode}#${month}` } }))).Item as { avg?: number | null; n?: number; sentAt?: string }) ?? null;
  },
  async putMarker(orgCode, month, avg, n) {
    await db.send(new PutCommand({ TableName: T('SENT_TABLE', 'SentLog'), Item: { key: `work-hr-report#${orgCode}#${month}`, orgCode, month, avg, ...(n !== undefined ? { n } : {}), sentAt: new Date().toISOString() } }));
  },
  async send(to, subject, html) { // same internal sender as other operational email; default info@ identity, never a personal address
    await lambda.send(new InvokeCommand({ FunctionName: 'my4mlife-email-sender', InvocationType: 'Event', Payload: Buffer.from(JSON.stringify({ kind: 'info', to, subject, html })) }));
  },
};
