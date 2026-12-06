/** Which At Work employee-app cards a member sees. Ordinary members: none. */
export type WorkCardName =
  | 'ThenVsNowCard' | 'RetakeReminderCard' | 'BadgeShelf' | 'PointsCard'
  | 'HelpParentCard' | 'SpouseInviteCard' | 'TeamChallengeCard';

export interface WorkContext {
  track?: string | null;
  orgCode?: string | null;
  familyTag?: string | null;
}

/** Work track or a family tag turns the extras on. */
export function isWorkMember(c: WorkContext): boolean {
  return c.track === 'work' || !!c.familyTag;
}

/** Company-only cards need an org code AND no family tag (spouses/parents are never in company totals). */
export function workCardsFor(c: WorkContext): WorkCardName[] {
  if (!isWorkMember(c)) return [];
  const cards: WorkCardName[] = ['ThenVsNowCard', 'RetakeReminderCard', 'BadgeShelf'];
  if (c.orgCode && !c.familyTag) cards.push('PointsCard');
  cards.push('HelpParentCard', 'SpouseInviteCard');
  if (c.orgCode && !c.familyTag) cards.push('TeamChallengeCard');
  return cards;
}
