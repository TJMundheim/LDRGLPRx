// My4MLife at Work: dynamic company registry. WorkOrg (PK orgCode) is the source of truth for new companies;
// the ORGS constant in orgs.ts is the fallback so existing codes keep working with no migration.
// An item counts as a registry record only when it has a `company` (reward-config items may exist without one).
// active === false rejects the code even if ORGS still lists it. Org is a TAG only, never an access gate:
// any lookup failure falls back to ORGS and the caller still gets the normal signup.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { ORGS } from './orgs';

export type OrgInfo = { company: string; peoId: string };
export type OrgSource = {
  get: (code: string) => Promise<Record<string, any> | undefined>;
  scan: () => Promise<Record<string, any>[]>;
};

const ORG_RE = /^[a-z0-9-]{2,32}$/;
export const ORG_CACHE_MS = 5 * 60 * 1000;
const TABLE = () => process.env.WORK_ORG_TABLE ?? 'WorkOrg';
let ddb: DynamoDBDocumentClient | undefined;
const db = () => (ddb ??= DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' })));

const defaultSource: OrgSource = {
  get: async (code) => (await db().send(new GetCommand({ TableName: TABLE(), Key: { orgCode: code } }))).Item,
  scan: async () => {
    const out: Record<string, any>[] = [];
    let key: Record<string, any> | undefined;
    do {
      const r = await db().send(new ScanCommand({ TableName: TABLE(), ExclusiveStartKey: key }));
      out.push(...(r.Items ?? [])); key = r.LastEvaluatedKey;
    } while (key);
    return out;
  },
};

let source = defaultSource;
let clock = () => Date.now();
const one = new Map<string, { at: number; v: OrgInfo | null }>();
let all: { at: number; v: Record<string, OrgInfo> } | undefined;

/** Test hook: swap the data source / clock and clear caches. Call with no args to restore defaults. */
export function configureOrgLookup(s?: OrgSource, now?: () => number) {
  source = s ?? defaultSource; clock = now ?? (() => Date.now()); one.clear(); all = undefined;
}

const fromItem = (code: string, it: Record<string, any> | undefined): OrgInfo | null | undefined => {
  if (!it || typeof it.company !== 'string' || !it.company) return undefined; // not a registry record: use fallback
  if (it.active === false) return null;
  return { company: it.company, peoId: typeof it.peoId === 'string' && it.peoId ? it.peoId : code };
};
const fallback = (code: string): OrgInfo | null =>
  Object.prototype.hasOwnProperty.call(ORGS, code) ? ORGS[code] : null;

/** Re-validates server-side. Unknown/invalid/inactive -> null (caller ignores silently, never logs the raw value). */
export async function resolveOrgDynamic(raw: unknown): Promise<{ orgCode: string; company: string; peoId: string } | null> {
  if (typeof raw !== 'string') return null;
  const orgCode = raw.trim().toLowerCase();
  if (!ORG_RE.test(orgCode)) return null;
  const hit = one.get(orgCode);
  let v: OrgInfo | null;
  if (hit && clock() - hit.at < ORG_CACHE_MS) v = hit.v;
  else {
    try { const r = fromItem(orgCode, await source.get(orgCode)); v = r === undefined ? fallback(orgCode) : r; }
    catch { v = fallback(orgCode); }
    one.set(orgCode, { at: clock(), v });
  }
  return v ? { orgCode, ...v } : null;
}

/** Whole registry (ORGS overlaid by active WorkOrg records, inactive removed) for boards and reports. */
export async function loadOrgRegistry(): Promise<Record<string, OrgInfo>> {
  if (all && clock() - all.at < ORG_CACHE_MS) return all.v;
  const reg: Record<string, OrgInfo> = { ...ORGS };
  try {
    for (const it of await source.scan()) {
      const code = String(it.orgCode ?? '');
      if (!ORG_RE.test(code)) continue;
      const r = fromItem(code, it);
      if (r === null) delete reg[code]; else if (r) reg[code] = r;
    }
  } catch { /* keep ORGS fallback */ }
  all = { at: clock(), v: reg };
  return reg;
}
