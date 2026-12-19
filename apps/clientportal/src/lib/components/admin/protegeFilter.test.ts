import { describe, it, expect } from 'vitest';
import { applyFilter, badgeCount, programLabel, emptyText } from './protegeFilter';

const p = (id: string, workGroup: string | null, firstName = id): any => ({ contactId: id, email: `${id}@x.co`, firstName, phone: null, createdAt: '', daysAsProtege: 0, workGroup });
const rows = [p('ann', null), p('bob', 'Demo company'), p('cy', 'Example Manufacturing')];

describe('protegeFilter', () => {
  it('filters by program', () => {
    expect(applyFilter(rows, 'everyone', '').length).toBe(3);
    expect(applyFilter(rows, 'proteges', '').map((r) => r.contactId)).toEqual(['ann']);
    expect(applyFilter(rows, 'atwork', '').map((r) => r.contactId)).toEqual(['bob', 'cy']);
  });
  it('combines with search', () => {
    expect(applyFilter(rows, 'atwork', 'CY').map((r) => r.contactId)).toEqual(['cy']);
    expect(applyFilter(rows, 'proteges', 'bob')).toEqual([]);
  });
  it('badge ignores search', () => {
    expect(badgeCount(rows, 'atwork')).toBe(2);
    expect(badgeCount(rows, 'proteges')).toBe(1);
  });
  it('labels', () => {
    expect(programLabel(rows[0])).toBe('Cohort');
    expect(programLabel(rows[1])).toBe('At Work · Demo company');
    expect(emptyText('atwork')).toMatch(/At Work/);
  });
});
