// My4MLife at Work: family invite lookup (amendment 3b). Valid code -> {code, kind}; anything
// else -> null, silently. Never logs the raw code or any error detail.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

export type FamilyInvite = { code: string; kind: 'spouse' | 'parent' };

const FAMILY_TABLE = process.env.WORK_FAMILY_TABLE ?? 'WorkFamily';
const CODE_RE = /^[a-z0-9-]{4,40}$/;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

export async function resolveFamily(raw: unknown): Promise<FamilyInvite | null> {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toLowerCase();
  if (!CODE_RE.test(code)) return null;
  try {
    const res: any = await ddb.send(new GetCommand({ TableName: FAMILY_TABLE, Key: { code } }));
    const kind = res?.Item?.kind;
    return kind === 'spouse' || kind === 'parent' ? { code, kind } : null;
  } catch {
    return null;
  }
}
