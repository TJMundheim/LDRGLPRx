// Referrals table: pk = referrer email, sk = buyer email. One row per (referrer, buyer): the thank-you de-dupe
// and the seed for a future referral reward system.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { OrderPayload } from './compose';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
const TableName = () => process.env.REFERRALS_TABLE ?? 'Referrals';

/** 'new' if this referrer/buyer pair was not seen before, 'duplicate' otherwise. Other errors throw. */
export async function recordReferral(p: OrderPayload, thanksOn: boolean): Promise<'new' | 'duplicate'> {
  const item = {
    pk: p.heard.email!.toLowerCase(), sk: p.buyerEmail.toLowerCase(),
    referredByName: p.heard.who ?? '', buyerFirst: p.buyerFirst, lane: p.lane, sessionId: p.sessionId,
    createdAt: new Date().toISOString(), thanked: false, ...(thanksOn ? {} : { reason: 'thanks-off' }),
  };
  try {
    await ddb.send(new PutCommand({ TableName: TableName(), Item: item, ConditionExpression: 'attribute_not_exists(pk)' }));
    return 'new';
  } catch (e) {
    if ((e as Error).name === 'ConditionalCheckFailedException') return 'duplicate';
    throw e;
  }
}

export async function markThanked(p: OrderPayload): Promise<void> {
  await ddb.send(new UpdateCommand({
    TableName: TableName(), Key: { pk: p.heard.email!.toLowerCase(), sk: p.buyerEmail.toLowerCase() },
    UpdateExpression: 'SET thanked = :t, thankedAt = :at',
    ExpressionAttributeValues: { ':t': true, ':at': new Date().toISOString() },
  }));
}
