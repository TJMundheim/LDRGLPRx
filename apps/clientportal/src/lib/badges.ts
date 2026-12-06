import { badgeFacts, type EntryRow } from '@my4mlife/work-points';

export type BadgeKind = 'weeks' | 'streak';
export interface BadgeDef { id: string; kind: BadgeKind; threshold: number; label: string; meaning: string }
export interface Badge extends BadgeDef { earned: boolean }

export const BADGES: BadgeDef[] = [
  { id: 'week-4', kind: 'weeks', threshold: 4, label: 'First month at sea', meaning: 'You kept your counts for 4 full weeks.' },
  { id: 'week-12', kind: 'weeks', threshold: 12, label: 'Twelve weeks strong', meaning: 'You kept your counts for 12 full weeks.' },
  { id: 'week-18', kind: 'weeks', threshold: 18, label: 'Eighteen weeks in', meaning: 'You kept your counts for 18 full weeks.' },
  { id: 'week-52', kind: 'weeks', threshold: 52, label: 'A full year', meaning: 'You kept your counts for 52 full weeks.' },
  { id: 'streak-7', kind: 'streak', threshold: 7, label: 'One week running', meaning: 'You counted 7 days in a row.' },
  { id: 'streak-14', kind: 'streak', threshold: 14, label: 'Two weeks running', meaning: 'You counted 14 days in a row.' },
  { id: 'streak-30', kind: 'streak', threshold: 30, label: 'Thirty days running', meaning: 'You counted 30 days in a row.' },
  { id: 'streak-60', kind: 'streak', threshold: 60, label: 'Sixty days running', meaning: 'You counted 60 days in a row.' },
  { id: 'streak-100', kind: 'streak', threshold: 100, label: 'One hundred days', meaning: 'You counted 100 days in a row.' },
];

const toDay = (d: Date | string): string => (typeof d === 'string' ? d : d.toISOString()).slice(0, 10);

/** Pure. Earned badges are based on the longest streak, so a missed day never removes one.
 * createdAt is accepted for the caller's convenience; the facts come from the entries alone. */
export function badgesFor(entries: EntryRow[], _createdAt: Date | string, now: Date | string): Badge[] {
  const f = badgeFacts({ entries, today: toDay(now) });
  return BADGES.map((b) => ({ ...b, earned: (b.kind === 'weeks' ? f.weeksCompleted : f.longest) >= b.threshold }));
}
