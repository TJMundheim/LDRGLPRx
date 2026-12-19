import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { upsertContact } from '@my4mlife/contact-upsert';
import type { resolveOrg } from './orgs';
import { isDemoOrg } from './demoOrg';

type Ddb = { send: (cmd: any) => Promise<any> };

export type AssessmentContact = {
  ddb: Ddb;
  table: string;
  contactId: string;
  email: string;
  firstName: string;
  phone: string;
  top3: unknown;
  src: unknown;
  consent: unknown;
  aiComms: boolean;
  protege: boolean;
  now: string;
  /** Result of resolveOrg(); a tag only, never an access gate. */
  org?: ReturnType<typeof resolveOrg>;
  /** From resolveSignupTrack: spouse/partner/reader signups with no org. */
  workTrack?: boolean;
  audience?: 'employee' | 'family' | 'partner' | 'reader';
};

/** `src` is a campaign tag (e.g. "uninsured-decade"); anything odd falls back. */
export function cleanSource(src: unknown): string {
  const s = typeof src === 'string' ? src.trim().toLowerCase().slice(0, 64) : '';
  return /^[a-z0-9][a-z0-9:_.-]*$/.test(s) ? s : 'assessment';
}

/** Category slugs only: never scores, labels, or answers. */
export function top3Slugs(top3: unknown): string[] {
  if (!Array.isArray(top3)) return [];
  const slugs = top3.map((t) => (typeof t === 'string' ? t : (t as { slug?: unknown } | null)?.slug));
  return slugs.filter((s): s is string => typeof s === 'string' && /^[a-z0-9-]{1,48}$/.test(s));
}

/**
 * Marketing-list write for a finished assessment. No answers or scores reach
 * Contact (they live in Users). Founder rule 2026-10-15: finishing the
 * assessment makes you a Protégé, so stage 'protege' (never demotes a
 * customer) plus protege:true (protegeSince, independent of lifecycleStage).
 */
export async function recordAssessmentContact(a: AssessmentContact): Promise<void> {
  await upsertContact(a.ddb, {
    email: a.email,
    source: cleanSource(a.src),
    ...(a.firstName ? { firstName: a.firstName } : {}),
    ...(a.phone ? { phone: a.phone } : {}),
    tags: [...top3Slugs(a.top3), ...(a.org ? [`org:${a.org.orgCode}`] : [])],
    stage: 'protege',
    protege: true,
    event: { type: 'assessment-complete', at: a.now },
  }, { table: a.table, now: a.now });

  if (a.org || a.workTrack) await tagWork(a);

  if (!a.consent) return;
  // Compliance record: the first consent captured is kept, never overwritten.
  await a.ddb.send(new UpdateCommand({
    TableName: a.table,
    Key: { contactId: a.contactId },
    UpdateExpression: 'SET #c = if_not_exists(#c, :c), #at = if_not_exists(#at, :at), #ai = if_not_exists(#ai, :ai), #pr = if_not_exists(#pr, :pr)',
    ExpressionAttributeNames: { '#c': 'consent', '#at': 'consentedAt', '#ai': 'aiCommsConsent', '#pr': 'protegeConsent' },
    ExpressionAttributeValues: { ':c': JSON.stringify(a.consent), ':at': a.now, ':ai': a.aiComms, ':pr': a.protege },
  }));
}

/**
 * At Work label (2026-12-19): workSince set once, workGroup = display label. protegeSince/lifecycleStage
 * are untouched. Org: plain SET (changing employers re-tags and relabels). No org: label set once.
 */
async function tagWork(a: AssessmentContact): Promise<void> {
  const names: Record<string, string> = { '#ws': 'workSince', '#wg': 'workGroup' };
  const vals: Record<string, unknown> = { ':ws': a.now };
  let expr = 'SET #ws = if_not_exists(#ws, :ws)';
  if (a.org) {
    names['#oc'] = 'orgCode'; names['#peo'] = 'peoId';
    vals[':oc'] = a.org.orgCode; vals[':peo'] = a.org.peoId;
    vals[':wg'] = isDemoOrg(a.org.orgCode) ? 'Demo company' : a.org.company;
    expr += ', #oc = :oc, #peo = :peo, #wg = :wg';
  } else {
    vals[':wg'] = a.audience === 'reader' ? 'Book readers' : 'Spouses and partners';
    expr += ', #wg = if_not_exists(#wg, :wg)';
  }
  await a.ddb.send(new UpdateCommand({
    TableName: a.table, Key: { contactId: a.contactId },
    UpdateExpression: expr, ExpressionAttributeNames: names, ExpressionAttributeValues: vals,
  }));
}
