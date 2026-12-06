import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, DeleteCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { Member, TeamDef } from './teams';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TEAMS_TABLE ?? 'WorkTeams';

/** One Query per company: PK orgCode, SK `team#<id>` or `member#<teamId>#<userId>`. Small by construction. */
export async function loadOrg(orgCode: string): Promise<{ teams: TeamDef[]; members: Member[] }> {
  const teams: TeamDef[] = [], members: Member[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await db.send(new QueryCommand({ TableName: TABLE, ExclusiveStartKey: key, KeyConditionExpression: 'orgCode = :o',
      ExpressionAttributeValues: { ':o': orgCode } }));
    for (const it of r.Items ?? []) {
      const sk = String(it.sk);
      if (sk.startsWith('team#')) teams.push({ teamId: sk.slice(5), name: it.name, joinCode: it.joinCode });
      else if (sk.startsWith('member#')) { const [, teamId, userId] = sk.split('#'); members.push({ userId, teamId }); }
    }
    key = r.LastEvaluatedKey;
  } while (key);
  return { teams, members };
}

export async function putTeam(orgCode: string, teamId: string, t: { name: string; joinCode: string }, createdBy: string) {
  await db.send(new PutCommand({ TableName: TABLE, ConditionExpression: 'attribute_not_exists(sk)',
    Item: { orgCode, sk: `team#${teamId}`, name: t.name, joinCode: t.joinCode, createdBy, createdAt: new Date().toISOString() } }));
  await putMember(orgCode, teamId, createdBy);
}

export const putMember = (orgCode: string, teamId: string, userId: string) =>
  db.send(new PutCommand({ TableName: TABLE, Item: { orgCode, sk: `member#${teamId}#${userId}`, userId, joinedAt: new Date().toISOString() } }));

export const delMember = (orgCode: string, teamId: string, userId: string) =>
  db.send(new DeleteCommand({ TableName: TABLE, Key: { orgCode, sk: `member#${teamId}#${userId}` } }));
