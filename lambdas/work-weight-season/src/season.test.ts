import { describe, it, expect } from 'vitest';
import { seasonFor, seasonAt, isoWeek, addDays } from './season';

describe('seasonFor', () => {
  it('S1 spans 2027-01-01..2027-03-31', () => {
    expect(seasonFor('2027-01-01')).toEqual({ index: 0, label: 'Season 1', start: '2027-01-01', end: '2027-03-31', day: 1 });
    expect(seasonFor('2027-03-31')).toMatchObject({ index: 0, day: 90 });
  });
  it('S2 spans 2027-04-01..2027-06-29, S3 starts 06-30', () => {
    expect(seasonFor('2027-04-01')).toMatchObject({ index: 1, label: 'Season 2', start: '2027-04-01', end: '2027-06-29', day: 1 });
    expect(seasonFor('2027-06-29')).toMatchObject({ index: 1, day: 90 });
    expect(seasonFor('2027-06-30')).toMatchObject({ index: 2, label: 'Season 3', start: '2027-06-30' });
  });
  it('preseason is 2026-10-03..2026-12-31', () => {
    expect(seasonFor('2026-12-31')).toEqual({ index: -1, label: 'Preseason', start: '2026-10-03', end: '2026-12-31', day: 90 });
    expect(seasonFor('2026-10-03')).toMatchObject({ index: -1, day: 1 });
    expect(seasonFor('2026-12-17')).toMatchObject({ label: 'Preseason', day: 76 });
  });
  it('every block is 90 days', () => {
    for (const i of [-1, 0, 1, 5]) { const s = seasonAt(i); expect(addDays(s.start, 89)).toBe(s.end); }
  });
});

describe('isoWeek', () => {
  it('groups Mon..Sun and handles year edges', () => {
    expect(isoWeek('2027-01-04')).toBe(isoWeek('2027-01-10'));
    expect(isoWeek('2027-01-10')).not.toBe(isoWeek('2027-01-11'));
    expect(isoWeek('2027-01-01')).toBe('2026-W53');
    expect(isoWeek('2027-01-04')).toBe('2027-W01');
  });
});
