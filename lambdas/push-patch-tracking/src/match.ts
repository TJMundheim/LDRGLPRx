// Find unshipped, non-test Push Patch orders (and patch sets from GLP stacks) whose patient name matches the parsed tracking email.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { STACK_PATCH_SKU } from '@my4mlife/push-patch-decision-core/stacks';
import { stackStamp, stackUnstamp } from '@my4mlife/push-patch-decision-core/patch-tracking';
import { STACK_FILTER, openStackPatch, pickWithStack } from './stack-match';

export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
const TABLE = () => process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';

// ref = the order number on the form. stack = the patch set of a GLP stack box: sku is the patch, and it has its own tracking fields.
export interface Candidate { contactId: string; sk: string; sku: string; firstName: string; lastName: string; email: string; decidedAt: string; genesisOrderSentAt: string; ref: string; stack?: true }

const norm = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const isCondFail = (e: unknown) => (e as { name?: string }).name === 'ConditionalCheckFailedException';

async function scanAll(FilterExpression: string, names: Record<string, string> | undefined, values: Record<string, unknown>): Promise<any[]> {
  const out: any[] = []; let key: Record<string, unknown> | undefined;
  do {
    const r = await ddb.send(new ScanCommand({ TableName: TABLE(), ExclusiveStartKey: key, FilterExpression, ExpressionAttributeNames: names, ExpressionAttributeValues: values }));
    out.push(...(r.Items ?? [])); key = r.LastEvaluatedKey;
  } while (key);
  return out;
}

/** True when some Push Patch order or stack patch set already carries this tracking number (repeat delivery of the same email). */
export async function isKnownTracking(t: string): Promise<boolean> {
  const items = await scanAll('(begins_with(sk, :p) AND trackingNumber = :t) OR patchTrackingNumber = :t', undefined, { ':p': 'encounter#pp-', ':t': t });
  return items.some((i) => i.trackingNumber === t || i.patchTrackingNumber === t);
}

export const WINDOW_DAYS = 30;

/** Unshipped orders sent to Genesis in the last 30 days whose patient name matches, oldest genesisOrderSentAt first (Novo ships in order). */
export async function findCandidates(first: string, last: string, now: () => Date = () => new Date()): Promise<Candidate[]> {
  const cutoff = new Date(now().getTime() - WINDOW_DAYS * 86400000).toISOString();
  const encs = await scanAll(
    'begins_with(sk, :p) AND #st = :s AND attribute_not_exists(trackingNumber) AND (attribute_not_exists(testOrder) OR testOrder = :f) AND attribute_exists(genesisOrderSentAt) AND genesisOrderSentAt >= :cut',
    { '#st': 'state' }, { ':p': 'encounter#pp-', ':s': 'script-written', ':f': false, ':cut': cutoff });
  const stacks = (await scanAll(STACK_FILTER, undefined, { ':cut': cutoff })).filter((e) => openStackPatch(e, cutoff));
  const out: Candidate[] = [];
  for (const e of [...encs.filter((x) => !x.testOrder && !x.trackingNumber && x.genesisOrderSentAt && String(x.genesisOrderSentAt) >= cutoff), ...stacks]) {
    const stack = stacks.includes(e);
    const d = (await ddb.send(new GetCommand({ TableName: TABLE(), Key: { contactId: e.contactId, sk: 'record' } }))).Item?.demographics ?? {};
    if (norm(d.lastName) !== norm(last) || (first && norm(d.firstName) !== norm(first)) || !d.email) continue;
    out.push({ contactId: e.contactId, sk: e.sk, sku: stack ? STACK_PATCH_SKU : String(e.sku ?? ''), firstName: String(d.firstName ?? ''), lastName: String(d.lastName ?? ''), email: d.email, 
      decidedAt: String((stack ? e.patchOrderAt : e.decidedAt) ?? ''), genesisOrderSentAt: String(stack ? e.patchOrderAt : e.genesisOrderSentAt), ref: String((stack ? e.patchOrderRef : e.sessionId) ?? ''), ...(stack ? { stack } : {}) });
  }
  return out.sort((a, b) => a.genesisOrderSentAt.localeCompare(b.genesisOrderSentAt));
}

/** Auto-send target: the oldest candidate when all belong to one contact; null (needs review) when none or 2+ different contacts. */
export function pickAutoSend(cands: Candidate[], refs?: string[], noticeAt?: string): Candidate | null {
  if (cands.some((c) => c.stack)) return pickWithStack(cands, refs, noticeAt);
  if (!cands.length || cands.some((c) => c.contactId !== cands[0].contactId)) return null;
  return cands[0];
}

// true = stamped; false = already has tracking (duplicate) or is no longer in the approved state.
export async function stampTracking(c: { contactId: string; sk: string; stack?: true }, t: string, carrier: string): Promise<boolean> {
  const now = new Date().toISOString();
  try {
    await ddb.send(new UpdateCommand({
      TableName: TABLE(), Key: { contactId: c.contactId, sk: c.sk },
      ...(c.stack ? stackStamp(t, carrier, now) : {
        UpdateExpression: 'SET trackingNumber = :t, carrier = :k, shippedAt = :now, updatedAt = :now',
        ConditionExpression: 'attribute_not_exists(trackingNumber) AND #st = :s',
        ExpressionAttributeNames: { '#st': 'state' },
        ExpressionAttributeValues: { ':t': t, ':k': carrier, ':now': now, ':s': 'script-written' },
      }),
    }));
    return true;
  } catch (e) {
    if (isCondFail(e)) return false;
    throw e;
  }
}

/** Undo our own stamp after a failed send, so a retry can send. Only removes this exact tracking number. */
export async function unstampTracking(c: { contactId: string; sk: string; stack?: true }, t: string): Promise<void> {
  try {
    await ddb.send(new UpdateCommand({
      TableName: TABLE(), Key: { contactId: c.contactId, sk: c.sk },
      ...(c.stack ? stackUnstamp(t) : {
        UpdateExpression: 'REMOVE trackingNumber, carrier, shippedAt', ConditionExpression: 'trackingNumber = :t',
        ExpressionAttributeValues: { ':t': t },
      }),
    }));
  } catch (e) {
    if (!isCondFail(e)) throw e;
  }
}
