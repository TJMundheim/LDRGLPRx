import { createHash } from 'node:crypto';
import { candidates } from './slug';
import { ORGS } from '../../audit-complete/src/orgs';
import type { Signup } from './validate';
import { welcomeMail, internalMail } from './mail';

export type Store = {
  get: (code: string) => Promise<Record<string, any> | undefined>;
  put: (item: Record<string, any>) => Promise<'ok' | 'exists'>;
};
export type Deps = {
  store: Store;
  contact: (s: Signup) => Promise<void>;
  mail: (to: string, subject: string, text: string, html: string) => Promise<void>;
  now: () => string;
};
export type Result = { orgCode: string; kind: 'employer' | 'peo'; existing: boolean; joinLink: string; kitLink: string; peoLink?: string; peoCompany?: string; peoLogoUrl?: string };

const SITE = 'https://www.my4mlife.com';
type Peo = { id: string; company: string; logoUrl?: string };
export const links = (code: string, company: string, kind: string, peo?: Peo) => ({
  joinLink: `${SITE}/work/join?org=${code}`,
  // A PEO kit never prefills code/company: the PEO enters each client's own code, so joiners tag to the client.
  kitLink: `${SITE}/work/launch?${kind === 'peo' ? '' : `code=${code}&company=${encodeURIComponent(company)}`}${peo ? `${kind === 'peo' ? '' : '&'}peo=${encodeURIComponent(peo.company)}${peo.logoUrl ? `&logo=${encodeURIComponent(peo.logoUrl)}` : ''}` : ''}#generator`,
  ...(kind === 'peo' ? { peoLink: `${SITE}/work/start?peo=${code}` } : {}),
});

async function findPeo(s: Signup, deps: Deps): Promise<Peo | undefined> {
  if (s.kind !== 'employer' || !s.peoId) return undefined;
  const p = await deps.store.get(s.peoId).catch(() => undefined);
  if (!p || typeof p.company !== 'string' || p.active === false || p.orgKind !== 'peo') return undefined;
  const logoUrl = typeof p.logoUrl === 'string' && /^https:\/\/[^\s"'<>]+$/.test(p.logoUrl) ? p.logoUrl : undefined;
  return { id: s.peoId, company: p.company, ...(logoUrl ? { logoUrl } : {}) };
}

/** Org-level record only: never reward, never reportsEnabled. A PEO also opts into its own monthly rollup. */
function build(s: Signup, code: string, key: string, deps: Deps, peo?: Peo) {
  const now = deps.now();
  return {
    orgCode: code, company: s.company, peoId: peo?.id ?? code, active: true, createdAt: now, updatedAt: now, hrEmail: s.email,
    ...(s.headcount ? { headcount: s.headcount } : {}),
    ...(s.kind === 'peo' ? { orgKind: 'peo', peoReportEmail: s.email, peoReportsEnabled: true } : {}),
    ...(s.logoUrl ? { logoUrl: s.logoUrl } : {}),
    source: 'work-signup', signupKey: key,
  };
}

export async function signup(s: Signup, deps: Deps): Promise<Result> {
  const key = createHash('sha256').update(`${s.email}|${s.company.toLowerCase()}`).digest('hex').slice(0, 32);
  const found = await findPeo(s, deps);
  const self = (code: string, logoUrl?: string): Peo | undefined => (s.kind === 'peo' ? { id: code, company: s.company, ...(logoUrl ? { logoUrl } : {}) } : found);
  const peo = found;
  // Codes in the static registry (ORGS) belong to real clients: never claim them.
  for (const code of candidates(s.company, 25).filter((c) => !Object.prototype.hasOwnProperty.call(ORGS, c))) {
    const item = build(s, code, key, deps, peo);
    const r = await deps.store.put(item);
    if (r === 'exists') {
      const have = await deps.store.get(code);
      if (have?.signupKey === key) return { orgCode: code, kind: have.orgKind === 'peo' ? 'peo' : 'employer', existing: true, ...links(code, have.company ?? s.company, have.orgKind === 'peo' ? 'peo' : 'employer', have.orgKind === 'peo' ? self(code, have.logoUrl) : peo), ...(peo ? { peoCompany: peo.company, ...(peo.logoUrl ? { peoLogoUrl: peo.logoUrl } : {}) } : {}) };
      continue;
    }
    const l = links(code, s.company, s.kind, self(code, s.logoUrl));
    const best = async (f: () => Promise<void>) => { try { await f(); } catch { console.error('[work-org-signup] side-effect-failed'); } };
    await best(() => deps.contact(s));
    const w = welcomeMail(s, l); await best(() => deps.mail(s.email, w.subject, w.text, w.html));
    const n = internalMail(s, code); await best(() => deps.mail(n.to, n.subject, n.text, n.html));
    return { orgCode: code, kind: s.kind, existing: false, ...l, ...(peo ? { peoCompany: peo.company, ...(peo.logoUrl ? { peoLogoUrl: peo.logoUrl } : {}) } : {}) };
  }
  throw new Error('no free code');
}
