import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { metricRows } from '../../work-challenge-board/src/data';
import { loadOrg } from '../../work-team-board/src/store';
import type { Deps } from './run';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const lambda = new LambdaClient({});

/** Users.primaryEmail is where the app's account email lives (audit-complete writes it). Only the fields needed. */
export const contact: Deps['contact'] = async (id) => {
  const r = await db.send(new GetCommand({ TableName: process.env.USERS_TABLE ?? 'Users', Key: { id },
    ProjectionExpression: 'primaryEmail, familyTag, emailOptOut, prefs' }));
  const u = r.Item ?? {};
  return { email: u.primaryEmail, familyTag: u.familyTag, emailOptOut: u.emailOptOut === true || u.prefs?.emailOptOut === true };
};

export const orgs: Deps['orgs'] = async () => Object.keys(await loadOrgRegistry()); // includes demo
export { loadOrg, metricRows };
export const rows: Deps['rows'] = (ids, win) => metricRows(ids, win, 'count-steps');

export const send: Deps['send'] = async (to, subject, html) => {
  await lambda.send(new InvokeCommand({ FunctionName: process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender', InvocationType: 'Event',
    Payload: Buffer.from(JSON.stringify({ kind: 'info', to, subject, html })) }));
};
