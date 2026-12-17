import { describe, it, expect } from 'vitest';
import { buildAwards } from './awards';
import { seasonAt } from './season';

const ws = (...p: [string, number][]) => p.map(([date, v]) => ({ date, v }));
const S3 = seasonAt(2);
const people = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bob' }, { id: 'c', name: 'Cy' }];

describe('buildAwards', () => {
  const all = new Map([
    ['a', ws(['2027-07-01', 200], ['2027-07-20', 190])],                                    // 5%, 2 weeks
    ['b', ws(['2027-07-01', 100], ['2027-07-08', 99], ['2027-07-15', 98], ['2027-07-22', 97])], // 3%, 4 weeks
    ['c', ws(['2027-07-01', 100], ['2027-07-15', 101])],                                    // gain -> 0
  ]);
  const r = buildAwards(people, all, S3);
  it('leaders are pct>0 desc; top is first', () => {
    expect(r.leaders).toEqual([{ name: 'Ann', pct: 5 }, { name: 'Bob', pct: 3 }]);
    expect(r.awards.top).toEqual({ name: 'Ann', pct: 5 });
  });
  it('consistent = most weeks, ties by pct then name', () => {
    expect(r.awards.consistent).toEqual({ name: 'Bob', weeks: 4 });
    const tie = buildAwards([people[0], people[2]], new Map([['a', ws(['2027-07-01', 100], ['2027-07-02', 90])], ['c', ws(['2027-07-01', 100], ['2027-07-02', 95])]]), S3);
    expect(tie.awards.consistent?.name).toBe('Ann');
  });
  it('top is null with no one above 0', () => {
    expect(buildAwards([people[2]], new Map([['c', all.get('c')!]]), S3).awards.top).toBeNull();
  });
  it('caps leaders at 10', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `P${String(i).padStart(2, '0')}` }));
    const m = new Map(many.map((p, i) => [p.id, ws(['2027-07-01', 200], ['2027-07-20', 190 - i])]));
    expect(buildAwards(many, m, S3).leaders).toHaveLength(10);
  });
  it('heldItOff: season 3 judges season 1 (k-2) through end of season 2', () => {
    const h = new Map([
      ['a', ws(['2027-01-02', 200], ['2027-03-30', 190], ['2027-06-20', 189])],
      ['b', ws(['2027-01-02', 200], ['2027-03-30', 190], ['2027-06-20', 195])],
      ['c', ws(['2027-07-01', 100], ['2027-07-20', 90])],
    ]);
    h.set('d', ws(['2027-01-02', 200], ['2027-03-30', 190]));
    expect(buildAwards(people, h, S3).awards.heldItOff).toEqual({ season: 'Season 1', names: ['Ann'] });
  });
  it('heldItOff null when k-2 has no data; preseason is judged for season 2', () => {
    expect(r.awards.heldItOff).toBeNull();
    const h = new Map([['a', ws(['2026-10-05', 200], ['2026-12-20', 190], ['2027-03-20', 190])]]);
    expect(buildAwards(people, h, seasonAt(1)).awards.heldItOff).toEqual({ season: 'Preseason', names: ['Ann'] });
  });
});
