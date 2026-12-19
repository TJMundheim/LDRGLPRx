// "Does this patient already have a GLP?" Asked once when a GLP order is finalized. It never refuses the order (they may be switching): it returns
// plain lines for the physician email, the order alert and the encounter (packet). Product names, plan and date only: no health answers.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { deriveContactId } from '@my4mlife/contact-id';
import { GLP1_PRODUCT_NAMES, isGlp1Sku, isPushPatchSku, stackKind } from '@my4mlife/push-patch-checkout';
import { BLEND_NAMES } from './provider-email';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
const DAY_MS = 86_400_000;

interface Auth { status?: string; mode?: string; refillsUsed?: number; refillsAuthorized?: number; expiresAt?: string; authorizedAt?: string; lastShippedAt?: string; product?: string; sku?: string }
interface Enc {
  sk: string; lane?: string; sku?: string; state?: string; sessionId?: string; paymentFlow?: string; chargeStatus?: string; stripeMode?: string; testOrder?: boolean;
  refundStatus?: string; refillOf?: string; refillBlockedReason?: string; createdAt?: string; genesisOrderSentAt?: string; refillAuth?: Auth;
}
// Only what the check needs: no address, no dose, no card ids.
const FIELDS = ['sk', 'lane', 'sku', 'state', 'sessionId', 'paymentFlow', 'chargeStatus', 'stripeMode', 'testOrder', 'refundStatus', 'refillOf', 'refillBlockedReason', 'createdAt', 'genesisOrderSentAt',
  ...['status', 'mode', 'refillsUsed', 'refillsAuthorized', 'expiresAt', 'authorizedAt', 'lastShippedAt', 'product', 'sku'].map((f) => `refillAuth.${f}`)];
const NAMES = Object.fromEntries(FIELDS.flatMap((f) => f.split('.')).map((n) => [`#${n}`, n]));
const PROJECTION = FIELDS.map((f) => f.split('.').map((n) => `#${n}`).join('.')).join(', ');

async function encounters(contactId: string): Promise<Enc[]> {
  const out: Enc[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await ddb.send(new QueryCommand({
      TableName: process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords', ConsistentRead: true, ExclusiveStartKey,
      KeyConditionExpression: 'contactId = :c AND begins_with(#sk, :p)', ExpressionAttributeValues: { ':c': contactId, ':p': 'encounter#' },
      ProjectionExpression: PROJECTION, ExpressionAttributeNames: NAMES,
    }));
    out.push(...((r.Items ?? []) as Enc[]));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return out;
}

/** What is still running on this order, or null. `weeks` = how long one box lasts. */
function running(e: Enc, weeks: number, now: Date): string | null {
  if (e.refundStatus || e.state === 'declined' || e.chargeStatus === 'closed' || e.chargeStatus === 'not-charged') return null;
  if (e.state === 'sent-to-provider') return 'another order waiting for review';
  if (e.refillOf) return null; // a shipped refill: the first order carries the authorization
  const a = e.refillAuth;
  if (a?.status === 'cancelled') return null;
  if (a && (a.status === 'active' || a.status === 'paused') && (a.refillsUsed ?? 0) < (a.refillsAuthorized ?? 0) && String(a.expiresAt) > now.toISOString()) {
    return a.mode === 'auto' ? `auto-ship ${a.status === 'paused' ? 'paused' : 'on'}` : `refills left${a.status === 'paused' ? ' (paused)' : ''}`;
  }
  if (e.state !== 'script-written' && e.state !== 'fulfilled') return null;
  if (e.paymentFlow === 'charge-on-approval' && e.chargeStatus !== 'paid') return 'approved, payment not finished';
  const last = Date.parse(a?.lastShippedAt ?? e.genesisOrderSentAt ?? e.createdAt ?? '');
  return now.getTime() - last < weeks * 7 * DAY_MS ? `a box ordered in the last ${weeks} weeks` : null;
}

const since = (iso: string | undefined): string => (iso && !Number.isNaN(Date.parse(iso))
  ? `, since ${new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'short', day: 'numeric' })}` : '');

function warningFor(e: Enc, withPatch: boolean, now: Date): string | null {
  const sku = [e.refillAuth?.product, e.sku, e.refillAuth?.sku].find((s) => isGlp1Sku(s) || isPushPatchSku(s));
  const glp = e.lane === 'glp1' || isGlp1Sku(sku);
  if (!glp && !(withPatch && (e.lane === 'push-patch' || isPushPatchSku(sku)))) return null;
  const what = running(e, glp ? 4 : 6, now);
  if (!what) return null;
  const tail = `${what}${since(e.refillAuth?.authorizedAt ?? e.createdAt)}. Approving this adds`;
  return glp ? `ALREADY HAS AN ACTIVE GLP: ${GLP1_PRODUCT_NAMES[sku ?? ''] ?? 'GLP'}, ${tail} a second GLP unless the first is stopped.`
    : `ALREADY HAS AN ACTIVE PUSH PATCH: Push Patch${BLEND_NAMES[sku ?? ''] ? ` (${BLEND_NAMES[sku ?? '']})` : ''}, ${tail} more patches unless the first is stopped.`;
}

/** One line per order still running; empty when there is none. Never throws: a failed read becomes a line that says the check failed. */
export async function activeOrderWarnings(a: {
  contactId: string; emails: (string | null | undefined)[]; encounterId: string; sku: string; mode: 'test' | 'live'; now?: Date;
}): Promise<string[]> {
  const now = a.now ?? new Date(), withPatch = stackKind(a.sku) === 'super', lines: string[] = [];
  let failed = false;
  // Every intake derives the id from the email; an old checkout could carry an id its page sent, so the email's own id is read too.
  const ids = new Set([a.contactId, ...a.emails.filter((e): e is string => !!e?.trim()).map(deriveContactId)]);
  for (const id of ids) {
    try {
      for (const e of await encounters(id)) {
        const mode = e.stripeMode ?? (e.sessionId?.startsWith('cs_test_') ? 'test' : 'live');
        if (e.sk === `encounter#${a.encounterId}` || e.testOrder || mode !== a.mode) continue;
        const w = warningFor(e, withPatch, now);
        if (w) lines.push(w);
      }
    } catch (e) { failed = true; console.error('[push-patch-intake] active order check failed', { error: (e as Error)?.name ?? 'Error' }); }
  }
  return failed ? [...lines, `WARNING: could not check for an existing GLP order${withPatch ? ' or Push Patch' : ''}. Check this patient’s other orders before approving.`] : lines;
}
