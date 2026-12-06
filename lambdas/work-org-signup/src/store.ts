import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { upsertContact } from '@my4mlife/contact-upsert';
import { contactInput } from './contact';
import type { Deps } from './signup';

const REGION = process.env.AWS_REGION ?? 'us-east-2';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
const lambda = new LambdaClient({ region: REGION });
const ORG_TABLE = () => process.env.WORK_ORG_TABLE ?? 'WorkOrg';

export const realDeps = (): Deps => ({
  store: {
    get: async (code) => (await ddb.send(new GetCommand({ TableName: ORG_TABLE(), Key: { orgCode: code } }))).Item,
    put: async (Item) => {
      try { await ddb.send(new PutCommand({ TableName: ORG_TABLE(), Item, ConditionExpression: 'attribute_not_exists(orgCode)' })); return 'ok'; }
      catch (e: any) { if (e?.name === 'ConditionalCheckFailedException') return 'exists'; throw e; }
    },
  },
  // Identity, source and consent only. No health data.
  contact: async (s) => {
    await upsertContact(ddb, contactInput(s), { table: process.env.CONTACT_TABLE ?? 'Contact' });
  },
  mail: async (to, subject, text, html) => {
    const res = await lambda.send(new InvokeCommand({
      FunctionName: process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender', InvocationType: 'RequestResponse',
      Payload: Buffer.from(JSON.stringify({ kind: 'info', to, subject, html, text })),
    }));
    if (res.FunctionError) throw new Error('email-sender failed');
  },
  now: () => new Date().toISOString(),
});
