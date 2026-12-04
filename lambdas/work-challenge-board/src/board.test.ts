import { describe, it, expect } from 'vitest';
import { rankCompanies, buildBoard, currentMonthWindow, type Row } from './board';

const reg = {
  a: { company: 'Alpha', peoId: 'p1' },
  b: { company: 'Beta', peoId: 'p1' },
  c: { company: 'Gamma', peoId: 'p1' },
  z: { company: 'Other PEO Co', peoId: 'p2' },
};
const win = { start: '2026-12-01', end: '2026-12-31' };
const mk = (n: number, code: string, peo = 'p1', tag = code) =>
  Array.from({ length: n }, (_, i) => ({ id: `${tag}${i}`, orgCode: code, peoId: peo }));
const row = (userId: string, date: string, v: number, a = 'count-steps'): Row => ({ userId, dateActionId: `${date}#${a}`, value: v });
const rowsFor = (users: { id: string }[], v: number) => users.map(u => row(u.id, '2026-12-05', v));

describe('rankCompanies', () => {
  it('ranks by average steps per participant, highest first', () => {
    const ua = mk(5, 'a'), ub = mk(5, 'b');
    const out = rankCompanies([...rowsFor(ua, 8000), ...rowsFor(ub, 9000)], [...ua, ...ub], reg, win, 'p1');
    expect(out.find(c => c.company === 'Beta')).toMatchObject({ rank: 1, avgSteps: 9000, status: 'ranked' });
    expect(out.find(c => c.company === 'Alpha')).toMatchObject({ rank: 2, avgSteps: 8000 });
    expect(out[0].company).toBe('Beta');
  });
  it('averages each participant over their own logged days, then across participants', () => {
    const ua = mk(5, 'a');
    const rows = [...rowsFor(ua, 6000), row('a0', '2026-12-06', 10000)];
    const out = rankCompanies(rows, ua, reg, win, 'p1');
    // a0 = 8000, others 6000 -> (8000+6000*4)/5 = 6400
    expect(out.find(c => c.company === 'Alpha')!.avgSteps).toBe(6400);
  });
  it('companies under 5 participants are warming-up with no rank or number', () => {
    const ua = mk(4, 'a');
    const out = rankCompanies(rowsFor(ua, 9000), ua, reg, win, 'p1');
    expect(out.find(c => c.company === 'Alpha')).toMatchObject({ rank: null, avgSteps: null, status: 'warming-up' });
  });
  it('tagged members with no steps rows in the window are not participants', () => {
    const ua = mk(6, 'a');
    const out = rankCompanies(rowsFor(ua.slice(0, 4), 9000), ua, reg, win, 'p1');
    expect(out.find(c => c.company === 'Alpha')!.status).toBe('warming-up');
  });
  it('ignores rows outside the window, non-steps actions, zero and missing values', () => {
    const ua = mk(5, 'a');
    const rows = [
      row('a0', '2026-11-30', 9000), row('a1', '2027-01-01', 9000), row('a2', '2026-12-05', 9000, 'count-water'),
      row('a3', '2026-12-05', 0), { userId: 'a4', dateActionId: '2026-12-05#count-steps', value: null },
    ];
    expect(rankCompanies(rows, ua, reg, win, 'p1').find(c => c.company === 'Alpha')!.status).toBe('warming-up');
  });
  it('window bounds are inclusive', () => {
    const ua = mk(5, 'a');
    const rows = ua.map((u, i) => row(u.id, i % 2 ? '2026-12-01' : '2026-12-31', 7000));
    expect(rankCompanies(rows, ua, reg, win, 'p1').find(c => c.company === 'Alpha')!.avgSteps).toBe(7000);
  });
  it('only counts people by CURRENT orgCode; people who left or moved are not counted', () => {
    const ua = mk(5, 'a');
    const left = [{ id: 'gone', orgCode: undefined as unknown as string, peoId: 'p1' }];
    const moved = [{ id: 'mv', orgCode: 'b', peoId: 'p1' }];
    const rows = [...rowsFor(ua, 5000), row('gone', '2026-12-05', 99999), row('mv', '2026-12-05', 99999)];
    const out = rankCompanies(rows, [...ua, ...left, ...moved], reg, win, 'p1');
    expect(out.find(c => c.company === 'Alpha')!.avgSteps).toBe(5000);
    expect(out.find(c => c.company === 'Beta')!.status).toBe('warming-up');
  });
  it('same PEO only: other PEO companies never appear', () => {
    const uz = mk(9, 'z', 'p2');
    const out = rankCompanies(rowsFor(uz, 9000), uz, reg, win, 'p1');
    expect(out.map(c => c.company).sort()).toEqual(['Alpha', 'Beta', 'Gamma']);
  });
  it('ignores users whose stored peoId disagrees with the registry', () => {
    const ua = mk(5, 'a', 'p2');
    expect(rankCompanies(rowsFor(ua, 9000), ua, reg, win, 'p1').find(c => c.company === 'Alpha')!.status).toBe('warming-up');
  });
  it('ties share a rank (competition ranking)', () => {
    const ua = mk(5, 'a'), ub = mk(5, 'b'), uc = mk(5, 'c');
    const out = rankCompanies([...rowsFor(ua, 8000), ...rowsFor(ub, 8000), ...rowsFor(uc, 5000)], [...ua, ...ub, ...uc], reg, win, 'p1');
    expect(out.map(c => c.rank)).toEqual([1, 1, 3]);
  });
  it('ranked companies precede warming-up ones', () => {
    const ub = mk(5, 'b'), ua = mk(2, 'a');
    const out = rankCompanies([...rowsFor(ub, 1000), ...rowsFor(ua, 9000)], [...ua, ...ub], reg, win, 'p1');
    expect(out[0].company).toBe('Beta');
    expect(out[out.length - 1].status).toBe('warming-up');
  });
  it('output has no person-level data', () => {
    const ua = mk(5, 'a');
    const json = JSON.stringify(rankCompanies(rowsFor(ua, 8123), ua, reg, win, 'p1'));
    expect(json).not.toMatch(/a0|userId|"id"|orgCode/);
    for (const c of rankCompanies(rowsFor(ua, 8123), ua, reg, win, 'p1'))
      expect(Object.keys(c).sort()).toEqual(['avgSteps', 'company', 'rank', 'status']);
  });
});

describe('buildBoard', () => {
  const ua = mk(5, 'a'), ub = mk(5, 'b');
  const rows = [...rowsFor(ua, 8000), ...rowsFor(ub, 9000)];
  it('returns contract shape with mine', () => {
    const b = buildBoard(rows, [...ua, ...ub], reg, win, 'a', '2026-12-10T00:00:00.000Z')!;
    expect(b.peoId).toBe('p1');
    expect(b.window).toEqual(win);
    expect(b.mine).toEqual({ orgCode: 'a', company: 'Alpha', rank: 2, status: 'ranked' });
    expect(b.updatedAt).toBe('2026-12-10T00:00:00.000Z');
    expect(b.companies).toHaveLength(3);
  });
  it('mine is warming-up with null rank when own company is small', () => {
    const b = buildBoard(rows, [...ua, ...ub], reg, win, 'c', 'x')!;
    expect(b.mine).toEqual({ orgCode: 'c', company: 'Gamma', rank: null, status: 'warming-up' });
  });
  it('unknown org returns null', () => {
    expect(buildBoard(rows, [], reg, win, 'nope', 'x')).toBeNull();
  });
});

describe('currentMonthWindow', () => {
  it('spans the calendar month (UTC)', () => {
    expect(currentMonthWindow(new Date('2026-02-14T12:00:00Z'))).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(currentMonthWindow(new Date('2026-12-03T00:00:00Z'))).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });
});
