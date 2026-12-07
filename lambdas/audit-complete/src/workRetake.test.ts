import { describe, it, expect } from 'vitest';
import { isWorkRetake, buildWorkRetakeHtml, WORK_RETAKE_SUBJECT } from './workRetake';

const NOW = '2026-12-07T12:00:00.000Z';
const ago = (h: number) => new Date(Date.parse(NOW) - h * 3600e3).toISOString();

describe('isWorkRetake', () => {
  it('new account (just started) is a welcome', () => {
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: NOW }, NOW)).toBe(false);
  });
  it('existing consumer joining work for the first time is a welcome', () => {
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: NOW }, NOW)).toBe(false);
    expect(isWorkRetake({ programTrack: 'standard' }, NOW)).toBe(false);
  });
  it('same-day double submit is a welcome', () => {
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: ago(3) }, NOW)).toBe(false);
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: ago(24) }, NOW)).toBe(false);
  });
  it('work member 30 days in is a retake', () => {
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: ago(24 * 30) }, NOW)).toBe(true);
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: ago(24.5) }, NOW)).toBe(true);
  });
  it('partner / family 30 days in is a retake', () => {
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: ago(24 * 30), familyTag: 'acme' } as any, NOW)).toBe(true);
  });
  it('missing or bad data is a welcome', () => {
    expect(isWorkRetake(null, NOW)).toBe(false);
    expect(isWorkRetake({ programTrack: 'work' }, NOW)).toBe(false);
    expect(isWorkRetake({ programTrack: 'work', workStartedAt: 'junk' }, NOW)).toBe(false);
  });
});

const base = {
  firstName: 'Pat', company: 'Test Company', top3: [{ label: 'Gut' }], breakdown: [{ id: 'a', label: 'Q1', pillar: 'mind', score: 3 }],
  totalScore: 62, band: 'Moderate', nextStep: false, audience: 'employee' as const,
};

describe('buildWorkRetakeHtml', () => {
  const h = buildWorkRetakeHtml(base);
  it('subject', () => expect(WORK_RETAKE_SUBJECT).toBe('Your MindSpan retest: your new results'));
  it('keeps', () => {
    for (const s of ['Your new results, Pat.', 'Here is your MindSpan retest. Open the app to see how it compares with where you started.',
      'Private and yours', 'Your Top 3 Priorities', 'Your Full Results', 'These are your new results. The app shows them next to your first ones.',
      'https://app.my4mlife.com/?from=work', "Don't lose your identity and your dignity while you still have a choice.", '&mdash; The My4MLife at Work team']) {
      expect(h).toContain(s);
    }
  });
  it('drops', () => {
    for (const s of ['Welcome', 'is offering My4MLife at Work', 'complete baseline', 'week 18', 'first step this week', 'the 32', 'Welcome Book', 'weekly group session', 'Dr. TJ']) {
      expect(h).not.toContain(s);
    }
  });
  it('care coordinator line only with nextStep', () => {
    expect(h).not.toContain('care coordinator');
    expect(buildWorkRetakeHtml({ ...base, nextStep: true })).toContain('care coordinator');
  });
});
