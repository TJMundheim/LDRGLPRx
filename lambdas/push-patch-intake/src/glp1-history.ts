// "First GLP order?" for the $50 offer. Reads this contact's encounters, not Contact.skusPurchased: order-handler adds the
// sku there as soon as a card is saved, before any approval or charge, so a declined patient would lose the discount.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
type Enc = { lane?: string; paymentFlow?: string; chargeStatus?: string; stripeMode?: string; testOrder?: boolean; state?: string };

/** Paid, or still heading for a charge (that order already holds the $50). Declined, failed and closed orders do not count. */
const counts = (e: Enc, mode: 'test' | 'live'): boolean => {
  if (e.lane !== 'glp1' || e.testOrder || (e.stripeMode ?? 'live') !== mode) return false;
  if (e.paymentFlow === 'charge-on-approval') return ['paid', 'charging', 'awaiting-approval'].includes(e.chargeStatus ?? '');
  return e.state !== 'declined'; // pay-first orders and refills were paid up front; a decline was refunded
};

/** Throws when the read fails: the caller must refuse, never guess a price. */
export async function hasPriorGlp1Order(contactId: string, mode: 'test' | 'live'): Promise<boolean> {
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await ddb.send(new QueryCommand({
      TableName: TABLE, ConsistentRead: true, ExclusiveStartKey,
      KeyConditionExpression: 'contactId = :c AND begins_with(sk, :p)', ExpressionAttributeValues: { ':c': contactId, ':p': 'encounter#' },
      ProjectionExpression: 'lane, paymentFlow, chargeStatus, stripeMode, testOrder, #s', ExpressionAttributeNames: { '#s': 'state' }, // no health data
    }));
    if (((r.Items ?? []) as Enc[]).some((e) => counts(e, mode))) return true;
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return false;
}
