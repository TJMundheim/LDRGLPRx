import { describe, it, expect } from 'vitest';
import { weekImageSrc, splitMoveTitle, dayStreak, countsLoggedOn, heroModel } from './workHome.js';
import { WORK_MOVES, WORK_BRIDGE } from './program.js';

const row = (date: string, action: string) => ({ dateActionId: `${date}#${action}` });

describe('weekImageSrc', () => {
  it('weeks 1-18 map to a zero-padded file under /images/weeks', () => {
    expect(weekImageSrc(1)).toBe('/images/weeks/week-01.jpg');
    expect(weekImageSrc(12)).toBe('/images/weeks/week-12.jpg');
    expect(weekImageSrc(18)).toBe('/images/weeks/week-18.jpg');
  });
  it('no image request outside 1-18', () => {
    expect(weekImageSrc(0)).toBeNull();
    expect(weekImageSrc(19)).toBeNull();
    expect(weekImageSrc(Number.NaN)).toBeNull();
  });
});

describe('splitMoveTitle', () => {
  it('splits "The 32 — chew ..." into a short name and a one-line sentence', () => {
    expect(splitMoveTitle(WORK_MOVES[0].title)).toEqual({ name: 'The 32', line: 'Chew each bite 32 times, fork down between bites.' });
  });
  it('a title with no dash is all name, no line', () => {
    expect(splitMoveTitle('10 sit-to-stands')).toEqual({ name: '10 sit-to-stands', line: '' });
  });
  it('every work and bridge week has a non-empty name', () => {
    for (const m of [...WORK_MOVES, ...WORK_BRIDGE]) expect(splitMoveTitle(m.title).name.length).toBeGreaterThan(0);
  });
});

describe('dayStreak', () => {
  it('0 with nothing logged; workday preference never counts', () => {
    expect(dayStreak([], '2026-12-10')).toBe(0);
    expect(dayStreak([row('2026-12-10', 'pref-workday')], '2026-12-10')).toBe(0);
  });
  it('counts consecutive days ending today', () => {
    const e = [row('2026-12-08', 'count-chews'), row('2026-12-09', 'count-steps'), row('2026-12-10', 'morning-routine')];
    expect(dayStreak(e, '2026-12-10')).toBe(3);
  });
  it('still alive when today is not logged yet (counts back from yesterday)', () => {
    const e = [row('2026-12-08', 'count-chews'), row('2026-12-09', 'count-steps')];
    expect(dayStreak(e, '2026-12-10')).toBe(2);
  });
  it('a gap breaks it', () => {
    const e = [row('2026-12-06', 'count-chews'), row('2026-12-08', 'count-chews'), row('2026-12-10', 'count-chews')];
    expect(dayStreak(e, '2026-12-10')).toBe(1);
  });
  it('crosses a month boundary', () => {
    const e = [row('2026-11-30', 'count-chews'), row('2026-12-01', 'count-chews')];
    expect(dayStreak(e, '2026-12-01')).toBe(2);
  });
});

describe('countsLoggedOn', () => {
  it('true only for a count row on that date', () => {
    expect(countsLoggedOn([row('2026-12-10', 'count-chews')], '2026-12-10')).toBe(true);
    expect(countsLoggedOn([row('2026-12-09', 'count-chews')], '2026-12-10')).toBe(false);
    expect(countsLoggedOn([row('2026-12-10', 'morning-routine')], '2026-12-10')).toBe(false);
  });
  it('a weekly weigh-in is not a daily count', () => {
    expect(countsLoggedOn([row('2026-12-10', 'count-weight')], '2026-12-10')).toBe(false);
    const m = heroModel({ week: 1, title: WORK_MOVES[0].title, theme: 'MITIGATE', entries: [row('2026-12-10', 'count-weight')], today: '2026-12-10' });
    expect(m.ctaLabel).toBe("Log today's first count");
  });
});

describe('heroModel', () => {
  const base = { week: 1, title: WORK_MOVES[0].title, theme: 'MITIGATE', entries: [] as { dateActionId: string }[], today: '2026-12-10' };

  it('brand-new week 1: welcome, "Week 1 of 18", one first action, start-your-streak', () => {
    const m = heroModel(base);
    expect(m.welcome).toBe(true);
    expect(m.weekLabel).toBe('Week 1 of 18');
    expect(m.weekName).toBe('The 32');
    expect(m.moveLine).toBe('Chew each bite 32 times, fork down between bites.');
    expect(m.ctaLabel).toBe("Log today's first count");
    expect(m.streakLabel).toBe('Start your streak today');
    expect(m.image).toBe('/images/weeks/week-01.jpg');
    expect(m.tone).toBe('mitigate');
    expect(m.progressPct).toBeGreaterThan(0);
  });

  it('after a first log: no welcome, update wording, a 1-day streak', () => {
    const m = heroModel({ ...base, entries: [row('2026-12-10', 'count-chews')] });
    expect(m.welcome).toBe(false);
    expect(m.ctaLabel).toBe("Update today's counts");
    expect(m.streakLabel).toBe('1-day streak');
  });

  it('later week, nothing yet today: plain log wording', () => {
    const m = heroModel({ ...base, week: 3, title: WORK_MOVES[2].title, theme: 'MUSCLE', entries: [row('2026-12-09', 'count-chews')] });
    expect(m.ctaLabel).toBe("Log today's counts");
    expect(m.weekLabel).toBe('Week 3 of 18');
    expect(m.welcome).toBe(false);
  });

  it('past week 18: no "of 18", no image, full progress', () => {
    const m = heroModel({ ...base, week: 25, title: 'Keep what you’ve built', theme: '' });
    expect(m.weekLabel).toBe('Week 25');
    expect(m.image).toBeNull();
    expect(m.progressPct).toBe(100);
    expect(m.tone).toBe('mind');
  });

  it('copy rules: no age range, price, "coming soon" or "workbook"', () => {
    for (const w of [1, 2, 13, 18, 30]) {
      const m = heroModel({ ...base, week: w });
      const t = Object.values(m).join(' ');
      expect(t).not.toMatch(/\$\d|coming soon|workbook|\b\d{2}\s*[–-]\s*\d{2}\b/i);
    }
  });
});
