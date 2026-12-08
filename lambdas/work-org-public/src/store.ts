import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import type { Get } from './lookup';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

/** Only the five non-sensitive attributes are ever read from WorkOrg. */
export const realGet: Get = async (code) =>
  (await ddb.send(new GetCommand({
    TableName: process.env.WORK_ORG_TABLE ?? 'WorkOrg',
    Key: { orgCode: code },
    ProjectionExpression: 'company, logoUrl, active, peoId, orgKind',
  }))).Item;
