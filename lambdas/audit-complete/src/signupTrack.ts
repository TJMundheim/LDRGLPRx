// My4MLife at Work: decides org tag and work-track for a signup POST (TJ 2026-12-05, amendment 3).
// Family/partner signups get the work track but NO orgCode and NO peoId, so they never enter
// company totals, challenges or rewards. `fam` (app invite) wins over `org`; `rel` counts only
// when exactly 'partner'. Without rel/fam the result is the old behavior: org tag only.
import { resolveOrg } from './orgs';
import { resolveFamily } from './family';

export type SignupTrack = {
  org: ReturnType<typeof resolveOrg>;
  workTrack: boolean;
};

export async function resolveSignupTrack(parsed: any): Promise<SignupTrack> {
  const hasFam = typeof parsed?.fam === 'string' && parsed.fam.trim() !== '';
  if (hasFam) {
    const fam = await resolveFamily(parsed.fam);
    return { org: null, workTrack: !!fam };
  }
  if (parsed?.rel === 'partner') return { org: null, workTrack: true };
  return { org: resolveOrg(parsed?.org), workTrack: false };
}
