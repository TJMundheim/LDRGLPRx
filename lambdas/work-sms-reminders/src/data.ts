import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { SNSClient, PublishCommand, CheckIfPhoneNumberIsOptedOutCommand } from '@aws-sdk/client-sns';

const REGION = process.env.AWS_REGION ?? 'us-east-2';
const USERS = process.env.USERS_TABLE ?? 'Users';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
// Same SNS client and Publish call as lambdas/nurture-worker; optional origination number.
const sns = new SNSClient({ region: REGION });

/** Only the consent, phone and timing fields. Never profile, score or adherence data. */
export async function scanOptedIn(): Promise<Record<string, any>[]> {
  const out: Record<string, any>[] = [];
  let key: Record<string, any> | undefined;
  do {
    const r = await ddb.send(new ScanCommand({
      TableName: USERS, ExclusiveStartKey: key,
      FilterExpression: 'prefs.smsOptIn = :t',
      ProjectionExpression: 'id, phone, prefs',
      ExpressionAttributeValues: { ':t': true },
    }));
    out.push(...(r.Items ?? []));
    key = r.LastEvaluatedKey;
  } while (key);
  return out;
}

/** SendLog guard on the user item: true only for the first claim of a local date. */
export async function claimDay(id: string, date: string): Promise<boolean> {
  try {
    await ddb.send(new UpdateCommand({
      TableName: USERS, Key: { id },
      UpdateExpression: 'SET smsSendLog = :d',
      ConditionExpression: 'attribute_not_exists(smsSendLog) OR smsSendLog < :d',
      ExpressionAttributeValues: { ':d': date },
    }));
    return true;
  } catch (e: any) {
    if (e?.name === 'ConditionalCheckFailedException') return false;
    throw e;
  }
}

export async function optedOut(phone: string): Promise<boolean> {
  const r = await sns.send(new CheckIfPhoneNumberIsOptedOutCommand({ phoneNumber: phone }));
  return r.isOptedOut === true;
}

export async function sendText(phone: string, message: string): Promise<void> {
  const num = process.env.ORIGINATION_NUMBER;
  await sns.send(new PublishCommand({
    PhoneNumber: phone, Message: message,
    ...(num ? { MessageAttributes: { 'AWS.MM.SMS.OriginationNumber': { DataType: 'String', StringValue: num } } } : {}),
  }));
}
