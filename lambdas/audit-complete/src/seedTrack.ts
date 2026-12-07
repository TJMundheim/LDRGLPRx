// Decides the tags a signup writes to an existing or new profile. A company link or spouse/partner link
// switches the account to the work program (owner-approved 2026-12-07); parent invites stay standard.
export type Cur = { familyTag?: string; orgCode?: string } | undefined;

export function decideSeed<O, F>(a: { org: O | null; family: F | null; workTrack?: boolean; newAccount?: boolean; cur: Cur }) {
  const fresh = !!a.newAccount;
  return {
    // Family wins: an existing family-tagged account is never also tagged to a company.
    org: !fresh && a.cur?.familyTag ? null : a.org,
    // An existing company member keeps their company; an existing family-tagged account keeps its tag.
    family: fresh || (!a.cur?.orgCode && !a.cur?.familyTag) ? a.family : null,
    work: !!(a.org || a.workTrack),
  };
}
