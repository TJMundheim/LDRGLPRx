import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { RECORD_SK, encounterSk } from '@my4mlife/patient-record';
import type { HealthFields } from './validate';
import { buildRecordUpdates } from './upsert';
import type { ShipTo, StripeShipping } from './ship';
import { stackKind, type OrderQuote } from '@my4mlife/push-patch-checkout';

export const CONSENT_KEY = 'consent-telehealth-push-patch-v1';
export const GLP1_CONSENT_KEY = 'consent-telehealth-glp1-v1';
export const CONSENT_KEY_V2 = 'consent-telehealth-push-patch-v2';
export const GLP1_CONSENT_KEY_V2 = 'consent-telehealth-glp1-v2';
// v3 (2026-12-18): auto-ship refills are charged at the medicine's full monthly price, also shown at checkout.
export const GLP1_CONSENT_KEY_V3 = 'consent-telehealth-glp1-v3';
// v4 (2026-12-18): auto-ship refills are charged at the medicine's auto-ship price ($50 off every order), also shown at checkout.
// Push Patch v3 (2026-12-18): auto-ship wording (a new set at the auto-ship price every 6 weeks until cancel or refills run out).
export const CONSENT_KEY_V3 = 'consent-telehealth-push-patch-v3';
export const GLP1_CONSENT_KEY_V4 = 'consent-telehealth-glp1-v4';
export type IntakeLane = 'push-patch' | 'glp1';
export const laneOf = (s: { metadata?: Record<string, string> | null }): IntakeLane => (s.metadata?.['lane'] === 'glp1' ? 'glp1' : 'push-patch');

const REGION = process.env.AWS_REGION ?? 'us-east-2';
const TABLE = process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));

export interface PaidSession {
  id: string;
  payment_status?: string | null;
  payment_intent?: string | { id: string } | null;
  amount_total?: number | null;
  currency?: string | null;
  metadata?: Record<string, string> | null;
  customer_details?: { email?: string | null; name?: string | null; phone?: string | null } | null;
  shipping_details?: StripeShipping | null;
  livemode?: boolean;
}

/** Charge-on-approval fields stored on the encounter (new flow only). */
export interface ApprovalFields {
  stripeMode: 'test' | 'live'; stripeCustomerId: string; paymentMethodId: string; quote: OrderQuote; walkthrough?: boolean;
}

const isConditional = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';

/** Deterministic: `pp-${sessionId}` so a second submit collides on the conditional put. */
export const encounterIdFor = (sessionId: string, lane: IntakeLane = 'push-patch'): string => `${lane === 'glp1' ? 'g1' : 'pp'}-${sessionId}`;

/** Conditional put of the Encounter. Runs FIRST so a duplicate never touches the record or consent. */
export async function createEncounter(a: {
  contactId: string; encounterId: string; sku: string; sessionId: string; paymentIntentId: string; shipTo: ShipTo; ts: string;
  amountCents?: number | null; currency?: string | null; testOrder?: boolean; lane?: IntakeLane; approval?: ApprovalFields; followUpCall?: boolean; warnings?: string[];
}): Promise<'created' | 'duplicate'> {
  try {
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: {
        contactId: a.contactId, sk: encounterSk(a.encounterId), encounterId: a.encounterId,
        lane: a.lane ?? 'push-patch', category: a.lane ?? 'push-patch', visitType: 'async', sku: a.sku,
        sessionId: a.sessionId, paymentIntentId: a.paymentIntentId, shipTo: a.shipTo, state: 'sent-to-provider',
        amountCents: a.amountCents, currency: a.currency,
        ...(a.testOrder ? { testOrder: true } : {}),
        ...(a.followUpCall ? { followUpCall: true } : {}),
        ...(a.warnings?.length ? { activeOrderWarnings: a.warnings } : {}), // what was found when the order came in; shown in the packet
        ...(a.approval ? {
          paymentFlow: 'charge-on-approval', chargeStatus: 'awaiting-approval', stripeMode: a.approval.stripeMode,
          stripeCustomerId: a.approval.stripeCustomerId, paymentMethodId: a.approval.paymentMethodId, quote: a.approval.quote,
          ...(a.approval.walkthrough ? { walkthrough: true } : {}),
        } : {}),
        createdAt: a.ts, updatedAt: a.ts,
      },
      ConditionExpression: 'attribute_not_exists(sk)',
    }));
    return 'created';
  } catch (e) {
    if (isConditional(e)) return 'duplicate';
    throw e;
  }
}

/** Retry gap: remove a just-created encounter (only while still sent-to-provider) so the buyer can resubmit. */
export async function deleteEncounter(contactId: string, encounterId: string): Promise<void> {
  try {
    await ddb.send(new DeleteCommand({
      TableName: TABLE,
      Key: { contactId, sk: encounterSk(encounterId) },
      ConditionExpression: '#s = :sent',
      ExpressionAttributeNames: { '#s': 'state' },
      ExpressionAttributeValues: { ':sent': 'sent-to-provider' },
    }));
  } catch (e) {
    if (!isConditional(e)) console.error('[push-patch-intake] rollback failed', { encounterId });
  }
}

/** True once the Encounter for this session exists (the intake was submitted, by either path). */
export async function encounterExists(contactId: string, sessionId: string, lane: IntakeLane = 'push-patch'): Promise<boolean> {
  const r = await ddb.send(new GetCommand({
    TableName: TABLE, Key: { contactId, sk: encounterSk(encounterIdFor(sessionId, lane)) }, ConsistentRead: true,
  }));
  return !!r.Item;
}

/** Upsert the root PatientRecord without removing existing data: nested SETs only (see upsert.ts). */
export async function upsertRecord(a: {
  contactId: string; name: string; email: string; body: HealthFields; shipTo: ShipTo; screening: unknown;
  ts: string; consentAt: string; lane?: IntakeLane; v2Consent?: boolean; consentVersion?: string; sku: string; encounterId: string;
}): Promise<void> {
  const { contactId, name, email, body, shipTo, screening, ts, consentAt } = a;
  const glp1 = a.lane === 'glp1';
  const consentKey = a.consentVersion ? a.consentVersion : a.v2Consent ? (glp1 ? GLP1_CONSENT_KEY_V2 : CONSENT_KEY_V2) : glp1 ? GLP1_CONSENT_KEY : CONSENT_KEY;
  const [first = '', ...rest] = name.trim().split(/\s+/);
  const updates = buildRecordUpdates({
    demographics: {
      firstName: first, lastName: rest.join(' '), email: email.trim().toLowerCase(),
      phone: body.phone, dob: body.dob, sex: body.sex,
      state: shipTo.state,
    },
    history: { medications: body.medications, allergies: body.allergies, conditions: body.conditions },
    screening,
    screeningKey: glp1 ? 'glp1' : 'pushPatch',
    // A stack consent is kept per order (its own key), so a later stack never replaces it. Plain GLP and patch consents are stored as before.
    consentKey: stackKind(a.sku) ? `${consentKey}#${a.encounterId}` : consentKey,
    consent: { version: consentKey, agreed: true, name: body.consentName, at: consentAt, ...(stackKind(a.sku) ? { sku: a.sku, encounterId: a.encounterId } : {}) },
    ts,
  });
  for (const u of updates) await ddb.send(new UpdateCommand({ TableName: TABLE, Key: { contactId, sk: RECORD_SK }, ...u }));
}
