import type { Protege } from '../../api/operations.js';

export type ProgramFilter = 'everyone' | 'proteges' | 'atwork';

export const FILTERS: { id: ProgramFilter; label: string }[] = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'proteges', label: 'Protégés' },
  { id: 'atwork', label: 'At Work' },
];

export const isAtWork = (p: Pick<Protege, 'workGroup'>): boolean => !!p.workGroup;

export const programLabel = (p: Pick<Protege, 'workGroup'>): string =>
  p.workGroup ? `At Work · ${p.workGroup}` : 'Cohort';

/** Program filter plus the name/email search box. */
export function applyFilter(items: Protege[], filter: ProgramFilter, search: string): Protege[] {
  const q = search.trim().toLowerCase();
  return items.filter((p) => {
    if (filter === 'proteges' && isAtWork(p)) return false;
    if (filter === 'atwork' && !isAtWork(p)) return false;
    return !q || (p.firstName ?? '').toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
  });
}

/** Badge: count of the active filter over everything loaded so far (search does not change it). */
export const badgeCount = (items: Protege[], filter: ProgramFilter): number => applyFilter(items, filter, '').length;

export function emptyText(filter: ProgramFilter): string {
  if (filter === 'atwork') return 'No At Work sign-ups found.';
  if (filter === 'proteges') return 'No Protégés found.';
  return 'No sign-ups found.';
}
