/**
 * My4MLife at Work: company code registry (code -> company name, PEO id).
 *
 * RULE (TJ 2026-12-03): every employee OWNS their account and keeps it after
 * leaving the company. orgCode/peoId are only a TAG on the person, never an
 * access gate. Nothing may check org or employment before creating the
 * account, sending results, or seeding the profile; an unknown or invalid org
 * still gets the full normal Protege signup. A new company code re-tags the
 * person (plain SET, not if_not_exists).
 *
 * Beta company codes are added here when TJ sends the list.
 */
export const ORGS: Record<string, { company: string; peoId: string }> = {
  'test-co': { company: 'Test Company', peoId: 'test-peo' },
  // Beta placeholder (TJ 2026-12-05): Matt Loman, CEO. Rename company/peoId when the real names are known; keep the code.
  loman: { company: 'Matt Loman', peoId: 'loman' },
  // Second beta company (TJ 2026-12-06): Fidelity Title, DFW. CEO Paula Hester. Direct employer (no PEO), free pilot.
  'fidelity-title': { company: 'Fidelity Title', peoId: 'fidelity-title' },
  // Employer demo (TJ 2026-12-09): /work/try. Own peoId so demo people never join a real company's board or report. Never give it a WorkOrg row with reportsEnabled/hrEmail.
  demo: { company: 'Your company', peoId: 'demo' },
};

const ORG_RE = /^[a-z0-9-]{2,32}$/;

/** Re-validates server-side. Unknown/invalid -> null (caller ignores silently, never logs the raw value). */
export function resolveOrg(raw: unknown): { orgCode: string; company: string; peoId: string } | null {
  if (typeof raw !== 'string') return null;
  const orgCode = raw.trim().toLowerCase();
  if (!ORG_RE.test(orgCode) || !Object.prototype.hasOwnProperty.call(ORGS, orgCode)) return null;
  return { orgCode, ...ORGS[orgCode] };
}
