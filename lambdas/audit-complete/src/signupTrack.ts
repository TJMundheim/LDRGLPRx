// My4MLife at Work: decides org tag, work-track and family tag for a signup POST (TJ 2026-12-05, amendment 3).
// Family/partner signups never get orgCode or peoId, so they never enter company totals, challenges or
// rewards. `fam` (app invite) wins over `org`; `rel` counts only when exactly 'partner'. A spouse invite
// or partner link gets the work track; a parent invite stays on the regular free program.
// Without rel/fam the result is the old behavior: org tag only.
import type { resolveOrg } from './orgs';
import { resolveOrgDynamic } from './orgLookup';
import { resolveFamily } from './family';

export type FamilyTag = { tag: string; kind: 'spouse' | 'parent' };
export type Audience = 'employee' | 'family' | 'partner' | 'reader';
export type SignupTrack = {
  org: ReturnType<typeof resolveOrg>;
  workTrack: boolean;
  family: FamilyTag | null;
  audience: Audience;
};

export async function resolveSignupTrack(parsed: any): Promise<SignupTrack> {
  const hasFam = typeof parsed?.fam === 'string' && parsed.fam.trim() !== '';
  if (hasFam) {
    const fam = await resolveFamily(parsed.fam);
    return {
      org: null, workTrack: fam?.kind === 'spouse',
      family: fam ? { tag: fam.code, kind: fam.kind } : null, audience: 'family',
    };
  }
  if (parsed?.rel === 'partner') {
    return { org: null, workTrack: true, family: { tag: 'partner', kind: 'spouse' }, audience: 'partner' };
  }
  if (parsed?.rel === 'reader') {
    // Bought the book, no employer: work track, but no org and no family tag, so never in any company total.
    return { org: null, workTrack: true, family: null, audience: 'reader' };
  }
  return { org: await resolveOrgDynamic(parsed?.org), workTrack: false, family: null, audience: 'employee' };
}
