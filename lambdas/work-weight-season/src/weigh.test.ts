import { describe, it, expect } from 'vitest';
import { series, personPct, consistentWeeks, heldItOff, companyStats, inSeason } from './weigh';
import { seasonAt } from './season';

const row = (userId: string, date: string, value: number | null, a = 'count-weight') => ({ userId, dateActionId: `${date}#${a}`, value });
const ws = (...p: [string, number][]) => p.map(([date, v]) => ({ date, v }));

describe('series', () => {
  it('ignores other actions, bad values and future dates, sorts by date', () => {
    const m = series([row('u', '2027-01-10', 190), row('u', '2027-01-02', 200), row('u', '2027-01-03', 5, 'count-steps'),
      row('u', '2027-01-04', null), row('u', '2027-02-01', 150)], '2027-01-15');
    expect(m.get('u')).toEqual(ws(['2027-01-02', 200], ['2027-01-10', 190]));
  });
});

describe('personPct', () => {
  it('needs 2 weigh-ins >= 7 days apart', () => {
    expect(personPct(ws(['2027-01-02', 200]))).toBeNull();
    expect(personPct(ws(['2027-01-02', 200], ['2027-01-08', 190]))).toBeNull();
    expect(personPct(ws(['2027-01-02', 200], ['2027-01-09', 190]))).toEqual({ pct: 5, lbs: 10 });
  });
  it('rounds to 1 decimal and clamps gains to 0 but keeps lbs', () => {
    expect(personPct(ws(['2027-01-02', 187], ['2027-01-20', 180]))?.pct).toBe(3.7);
    expect(personPct(ws(['2027-01-02', 180], ['2027-01-20', 185]))).toEqual({ pct: 0, lbs: -5 });
  });
});

describe('consistentWeeks', () => {
  it('counts distinct ISO weeks', () => {
    expect(consistentWeeks(ws(['2027-01-04', 1], ['2027-01-06', 1], ['2027-01-11', 1]))).toBe(2);
  });
});

describe('heldItOff', () => {
  const k2 = ws(['2027-01-02', 200], ['2027-03-30', 190]);
  it('qualifies when >=1% lost and still at/below the finish', () => {
    expect(heldItOff(k2, ws(['2027-06-01', 190]))).toBe(true);
    expect(heldItOff(k2, ws(['2027-06-01', 189]))).toBe(true);
  });
  it('fails on regain, <1% loss, or no data', () => {
    expect(heldItOff(k2, ws(['2027-06-01', 191]))).toBe(false);
    expect(heldItOff(ws(['2027-01-02', 200], ['2027-03-30', 198.5]), ws(['2027-06-01', 190]))).toBe(false);
    expect(heldItOff([], [])).toBe(false);
  });
  it('no weigh-in in season k-1 does not qualify', () => {
    expect(heldItOff(k2, [])).toBe(false);
  });
});

describe('companyStats / inSeason', () => {
  it('nets lbs (may be negative), averages clamped pct, skips nulls', () => {
    expect(companyStats([{ pct: 5, lbs: 10 }, { pct: 0, lbs: -4 }, null])).toEqual({ participants: 2, lbsTogether: 6, avgPct: 2.5 });
    expect(companyStats([])).toEqual({ participants: 0, lbsTogether: 0, avgPct: 0 });
  });
  it('inSeason filters by season bounds', () => {
    expect(inSeason(ws(['2026-12-31', 1], ['2027-01-01', 2]), seasonAt(0))).toEqual(ws(['2027-01-01', 2]));
  });
});
