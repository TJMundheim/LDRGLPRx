import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { composeDigest, AgentRun, ApprovalRequest, Contact, Event } from './compose.js';

const REGION = process.env.AWS_REGION ?? 'us-east-2';
const EMAIL_SENDER_FN = process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender';
const TO_EMAIL = process.env.DIGEST_TO ?? 'drtj@my4mlife.com';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
const lambda = new LambdaClient({ region: REGION });

async function scan<T>(TableName: string, FilterExpression: string, ExpressionAttributeNames: Record<string, string>, ExpressionAttributeValues: Record<string, unknown>): Promise<T[]> {
  const items: T[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const res: any = await ddb.send(new ScanCommand({ TableName, FilterExpression, ExpressionAttributeNames, ExpressionAttributeValues, ...(ExclusiveStartKey ? { ExclusiveStartKey } : {}) }));
    items.push(...((res.Items ?? []) as T[]));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

export const handler = async (): Promise<void> => {
  const now = new Date();
  const since = new Date(now.getTime() - 86_400_000).toISOString();
  const sevenDays = new Date(now.getTime() + 7 * 86_400_000).toISOString();

  const [runs, approvals, newProteges, upcomingEvents] = await Promise.all([
    scan<AgentRun>('AgentRuns', '#s >= :since', { '#s': 'startedAt' }, { ':since': since }),
    scan<ApprovalRequest>('ApprovalRequests', '#st = :pending', { '#st': 'status' }, { ':pending': 'pending' }),
    // Protégé = completed the assessment (banned excluded); workSince also matches so a Protégé whose employer joins later shows up as At Work (compose splits the two): protegeSince (any stage, so customers count) or, for legacy rows, stage 'protege' by createdAt.
    scan<Contact>('Contact', '(#ps >= :since OR #ws >= :since OR (attribute_not_exists(#ps) AND #ls = :protege AND #ca >= :since)) AND #ls <> :banned', { '#ls': 'lifecycleStage', '#ca': 'createdAt', '#ps': 'protegeSince', '#ws': 'workSince' }, { ':protege': 'protege', ':banned': 'banned', ':since': since }),
    scan<Event>('Events', '#st = :scheduled AND #sa <= :week', { '#st': 'status', '#sa': 'startsAt' }, { ':scheduled': 'scheduled', ':week': sevenDays }),
  ]);

  const { markdown, html } = composeDigest(runs, approvals, newProteges, upcomingEvents, now);
  const dateLabel = now.toISOString().slice(0, 10);

  const payload = {
    kind: 'info',
    to: TO_EMAIL,
    subject: `My4MLife Daily Digest — ${dateLabel}`,
    html,
    text: markdown,
  };

  await lambda.send(new InvokeCommand({
    FunctionName: EMAIL_SENDER_FN,
    InvocationType: 'Event',
    Payload: Buffer.from(JSON.stringify(payload)),
  }));
};
