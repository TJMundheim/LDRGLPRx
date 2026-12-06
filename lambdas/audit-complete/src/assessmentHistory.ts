// My4MLife at Work: dated MindSpan history (one AssessmentHistory row per completed assessment).
// Employee-owned data: no email, phone or name is ever stored here. Errors never carry the payload.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.ASSESSMENT_HISTORY_TABLE ?? 'AssessmentHistory';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

export type AssessmentRow = {
  sub: string; takenAt: string; score: number | null; band: string;
  top3: unknown[]; factorScores: Record<string, unknown>;
};

/** Conditional put: an existing (userId, takenAt) row is never overwritten. True if a row was written. */
export async function appendAssessment(r: AssessmentRow): Promise<boolean> {
  try {
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: {
        userId: r.sub, takenAt: r.takenAt, score: r.score, band: r.band,
        top3: JSON.stringify(r.top3 ?? []), factorScores: JSON.stringify(r.factorScores ?? {}),
        source: 'assessment',
      },
      ConditionExpression: 'attribute_not_exists(takenAt)',
    }));
    return true;
  } catch (e: any) {
    if (e?.name !== 'ConditionalCheckFailedException') console.warn('assessment history write failed', e?.name);
    return false;
  }
}

type UserRow = {
  userId?: string; auditCompletedAt?: string; mindspanScore?: number | null; mindspanBand?: string;
  auditTop3?: unknown[]; intakeAnswers?: Record<string, unknown>;
};

/** One baseline row per Users item that has auditCompletedAt. Returns how many rows were newly written. */
export async function backfillFromUsers(users: UserRow[]): Promise<number> {
  let written = 0;
  for (const u of users) {
    if (!u.userId || !u.auditCompletedAt) continue;
    const ok = await appendAssessment({
      sub: u.userId, takenAt: u.auditCompletedAt, score: u.mindspanScore ?? null, band: u.mindspanBand ?? '',
      top3: u.auditTop3 ?? [], factorScores: u.intakeAnswers ?? {},
    });
    if (ok) written++;
  }
  return written;
}
