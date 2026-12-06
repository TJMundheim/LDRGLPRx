// WorkFamily access: one code per (inviter, kind), at most 3 per inviter. The code is the only
// thing that leaves the table; it carries no org, company or email.
import { randomBytes } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.WORK_FAMILY_TABLE ?? 'WorkFamily';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export const MAX_CODES = 3;
export type Kind = 'spouse' | 'parent';

export const newCode = (): string =>
  Array.from(randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join('');

/** Returns the member's code for this kind, creating it when missing; null when they are at the cap. */
export async function getOrCreateCode(sub: string, kind: Kind): Promise<string | null> {
  const res: any = await ddb.send(new QueryCommand({
    TableName: TABLE, IndexName: 'byInviter',
    KeyConditionExpression: 'inviterId = :s', ExpressionAttributeValues: { ':s': sub },
  }));
  const items: any[] = res?.Items ?? [];
  const mine = items.find((i) => i.kind === kind);
  if (mine) return mine.code;
  if (items.length >= MAX_CODES) return null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode();
    try {
      await ddb.send(new PutCommand({
        TableName: TABLE,
        Item: { code, inviterId: sub, kind, createdAt: new Date().toISOString() },
        ConditionExpression: 'attribute_not_exists(code)',
      }));
      return code;
    } catch (e: any) {
      if (e?.name !== 'ConditionalCheckFailedException') throw e;
    }
  }
  throw new Error('code collision');
}
