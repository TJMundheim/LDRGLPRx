// Marks a stack encounter as having a patch order, with the order number Genesis gets. Tracking is matched on this mark only.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

export async function stampPatchOrder(contactId: string, encounterId: string, ref: string): Promise<void> {
  await ddb.send(new UpdateCommand({
    TableName: process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords', Key: { contactId, sk: `encounter#${encounterId}` },
    UpdateExpression: 'SET patchOrderAt = :at, patchOrderRef = :ref, updatedAt = :at',
    ExpressionAttributeValues: { ':at': new Date().toISOString(), ':ref': ref },
  }));
}
