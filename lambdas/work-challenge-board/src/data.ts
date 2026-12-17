import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import type { Row, UserTag, Window } from './board';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const USERS = process.env.USERS_TABLE ?? 'Users';
const ADHERENCE = process.env.ADHERENCE_TABLE ?? 'Adherence';

export async function getUser(id: string): Promise<UserTag | null> {
  const r = await db.send(new GetCommand({ TableName: USERS, Key: { id }, ProjectionExpression: 'id, orgCode, peoId, familyTag' }));
  return (r.Item as UserTag) ?? null;
}

/** All members tagged into one PEO. Users has no orgCode/peoId GSI; a filtered scan is fine at beta scale. */
export type PeoUser = UserTag & { firstName?: string | null; prefs?: { showOnBoard?: boolean; boardName?: string | null } | null };

export async function usersInPeo(peoId: string): Promise<PeoUser[]> {
  const out: PeoUser[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await db.send(new ScanCommand({
      TableName: USERS, ExclusiveStartKey: key, ProjectionExpression: 'id, orgCode, peoId, familyTag, firstName, #p',
      FilterExpression: 'peoId = :p', ExpressionAttributeNames: { '#p': 'prefs' }, ExpressionAttributeValues: { ':p': peoId },
    }));
    out.push(...((r.Items ?? []) as PeoUser[]));
    key = r.LastEvaluatedKey;
  } while (key);
  return out;
}

/** Adherence PK userId, SK `YYYY-MM-DD#actionId`: one key-range Query per member for the window. */
async function rowsFor(userId: string, w: Window, actionId: string): Promise<Row[]> {
  const rows: Row[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await db.send(new QueryCommand({
      TableName: ADHERENCE, ExclusiveStartKey: key, ProjectionExpression: 'userId, dateActionId, #v',
      KeyConditionExpression: 'userId = :u AND dateActionId BETWEEN :s AND :e',
      ExpressionAttributeNames: { '#v': 'value' },
      ExpressionAttributeValues: { ':u': userId, ':s': w.start, ':e': `${w.end}~` },
    }));
    // dateActionId is the sort key: DynamoDB forbids filtering on it, so match in code.
    rows.push(...((r.Items ?? []) as Row[]).filter(i => String(i.dateActionId).includes(`#${actionId}`)));
    key = r.LastEvaluatedKey;
  } while (key);
  return rows;
}

export async function metricRows(userIds: string[], w: Window, actionId = 'count-steps'): Promise<Row[]> {
  const out: Row[] = [];
  for (let i = 0; i < userIds.length; i += 20)
    out.push(...(await Promise.all(userIds.slice(i, i + 20).map(id => rowsFor(id, w, actionId)))).flat());
  return out;
}
