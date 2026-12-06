import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import type { EntryRow } from '@my4mlife/work-points';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const T = (n: string, d: string) => process.env[n] ?? d;
export interface Member { id: string; orgCode?: string; familyTag?: string; primaryEmail?: string; firstName?: string }

async function all<T>(cmd: (k?: Record<string, unknown>) => Promise<{ Items?: unknown[]; LastEvaluatedKey?: Record<string, unknown> }>): Promise<T[]> {
  const out: T[] = [];
  let key: Record<string, unknown> | undefined;
  do { const r = await cmd(key); out.push(...((r.Items ?? []) as T[])); key = r.LastEvaluatedKey; } while (key);
  return out;
}

export const listActiveOrgs = () => all<{ orgCode: string; reward?: { active?: boolean } }>(k => db.send(new ScanCommand({
  TableName: T('WORK_ORG_TABLE', 'WorkOrg'), ExclusiveStartKey: k,
}))).then(rows => rows.filter(o => o.reward?.active === true));

/** Users has no orgCode index; a filtered scan is fine at beta scale. */
export const listOrgMembers = (orgCode: string) => all<Member>(k => db.send(new ScanCommand({
  TableName: T('USERS_TABLE', 'Users'), ExclusiveStartKey: k, FilterExpression: 'orgCode = :o',
  ExpressionAttributeValues: { ':o': orgCode }, ProjectionExpression: 'id, orgCode, familyTag, primaryEmail, firstName',
})));

export async function loadActivity(userId: string): Promise<{ entries: EntryRow[]; assessments: string[] }> {
  const entries = await all<EntryRow>(k => db.send(new QueryCommand({
    TableName: T('ADHERENCE_TABLE', 'Adherence'), ExclusiveStartKey: k, KeyConditionExpression: 'userId = :u',
    ProjectionExpression: 'dateActionId, completedAt', ExpressionAttributeValues: { ':u': userId },
  })));
  const hist = await all<{ takenAt: string }>(k => db.send(new QueryCommand({
    TableName: T('ASSESSMENT_HISTORY_TABLE', 'AssessmentHistory'), ExclusiveStartKey: k, KeyConditionExpression: 'userId = :u',
    ProjectionExpression: 'takenAt', ExpressionAttributeValues: { ':u': userId },
  })));
  return { entries, assessments: hist.map(h => h.takenAt) };
}

/** The member's whole point ledger (eventKey, points, earnedAt) so milestones can honor the reward start date. */
export const loadLedger = (userId: string) => all<{ eventKey: string; points: number; earnedAt?: string }>(k => db.send(new QueryCommand({
  TableName: T('WORK_POINTS_TABLE', 'WorkPoints'), ExclusiveStartKey: k, KeyConditionExpression: 'userId = :u',
  ProjectionExpression: 'eventKey, points, earnedAt', ExpressionAttributeValues: { ':u': userId },
})));

/** Milestone keys this member already holds for this org (counts against perMemberCap). */
export const listMemberRewardKeys = (userId: string, orgCode: string) => all<{ milestoneKey: string }>(k => db.send(new QueryCommand({
  TableName: T('WORK_REWARDS_TABLE', 'WorkRewards'), IndexName: 'byUser', ExclusiveStartKey: k, KeyConditionExpression: 'userId = :u',
  FilterExpression: 'orgCode = :o', ProjectionExpression: 'milestoneKey', ExpressionAttributeValues: { ':u': userId, ':o': orgCode },
}))).then(rows => rows.map(r => r.milestoneKey));

/** Conditional put: true when newly written, false when it already existed. */
async function putOnce(table: string, item: Record<string, unknown>, key: string): Promise<boolean> {
  try {
    await db.send(new PutCommand({ TableName: table, Item: item, ConditionExpression: 'attribute_not_exists(#k)', ExpressionAttributeNames: { '#k': key } }));
    return true;
  } catch (e) {
    if ((e as { name?: string }).name === 'ConditionalCheckFailedException') return false;
    throw e;
  }
}
export const putPoint = (r: Record<string, unknown>) => putOnce(T('WORK_POINTS_TABLE', 'WorkPoints'), r, 'eventKey');
export const putReward = (r: Record<string, unknown>) => putOnce(T('WORK_REWARDS_TABLE', 'WorkRewards'), r, 'rewardId');
