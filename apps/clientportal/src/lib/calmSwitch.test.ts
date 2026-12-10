import { describe, it, expect, beforeEach } from 'vitest';
import { PRACTICES, resetSteps, RESET_SECONDS, phaseAt, readResets, recordReset, resetsThisWeek, RESETS_KEY } from './calmSwitch.js';

describe('calmSwitch data', () => {
  it('has the 9 practices in library order, each with 4M, time and how', () => {
    expect(PRACTICES).toHaveLength(9);
    expect(PRACTICES[0].name).toBe('Hum Break');
    for (const p of PRACTICES) { expect(p.name && p.fourM && p.time && p.how).toBeTruthy(); }
    expect(PRACTICES.map(p => p.fourM)).toContain('Mitigate');
  });
  it('cold splash carries the safety line', () => {
    const c = PRACTICES.find(p => p.name === 'Cold Splash')!;
    expect(c.how).toMatch(/heart condition, ask your doctor/);
    expect(c.how).toMatch(/cool, not icy/);
  });
  it('no prices, ages, workbook or Amazon', () => {
    const all = JSON.stringify([PRACTICES, resetSteps()]);
    expect(all).not.toMatch(/\$\d|workbook|amazon|\bDC\b/i);
  });
});

describe('resetSteps', () => {
  it('is three one-minute steps totalling 180s', () => {
    const s = resetSteps();
    expect(s.map(x => x.name)).toEqual(['The Long Exhale', 'Hum Break', 'Just breathe']);
    expect(s.every(x => x.seconds === 60)).toBe(true);
    expect(s.reduce((a, x) => a + x.seconds, 0)).toBe(180);
    expect(RESET_SECONDS).toBe(180);
    expect(s[2].inSec).toBe(0);
    expect(s[2].cue).toBe('Just breathe. Notice your shoulders.');
  });
});

describe('phaseAt', () => {
  it('breathes in for 4 then out for 8', () => {
    expect(phaseAt(0)).toMatchObject({ step: 0, phase: 'in', secondsLeft: 4, done: false });
    expect(phaseAt(3.2)).toMatchObject({ phase: 'in', secondsLeft: 1 });
    expect(phaseAt(4)).toMatchObject({ phase: 'out', secondsLeft: 8 });
    expect(phaseAt(11.5)).toMatchObject({ phase: 'out', secondsLeft: 1 });
    expect(phaseAt(12)).toMatchObject({ phase: 'in', secondsLeft: 4 });
  });
  it('moves to the hum step at 60s and quiet at 120s', () => {
    expect(phaseAt(60)).toMatchObject({ step: 1, phase: 'in' });
    expect(phaseAt(64)).toMatchObject({ step: 1, phase: 'out' });
    const q = phaseAt(125);
    expect(q).toMatchObject({ step: 2, phase: 'quiet' });
    expect(q.stepSecondsLeft).toBe(55);
  });
  it('is done at 180s; scale grows in and shrinks out', () => {
    expect(phaseAt(180).done).toBe(true);
    expect(phaseAt(179.9).done).toBe(false);
    expect(phaseAt(0).scale).toBeCloseTo(0.55);
    expect(phaseAt(4).scale).toBeCloseTo(1);
    expect(phaseAt(12).scale).toBeCloseTo(0.55);
    expect(phaseAt(8).scale).toBeLessThan(1);
  });
});

describe('local tally', () => {
  beforeEach(() => localStorage.clear());
  it('records and counts this week only', () => {
    expect(readResets()).toEqual([]);
    const now = new Date('2026-12-10T12:00:00');
    recordReset(now);
    recordReset(now);
    localStorage.setItem(RESETS_KEY, JSON.stringify([...readResets(), '2026-11-01T12:00:00.000Z']));
    expect(resetsThisWeek(now)).toBe(2);
  });
  it('survives corrupt storage', () => {
    localStorage.setItem(RESETS_KEY, '{bad');
    expect(readResets()).toEqual([]);
    expect(resetsThisWeek()).toBe(0);
  });
});
