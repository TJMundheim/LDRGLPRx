import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { defaultStart, addDays, isMonday, pilotDates, programCalendar, parseISO, PILOT_DAYS } from '../src/scripts/work-pilot-dates';
import { buildKit, cleanCode, joinLink } from '../src/scripts/work-launch-kit';
import { qrMatrix, qrSvg } from '../src/scripts/qr/qr';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const data = read('../src/data/work.ts');
const kitMod = read('../src/scripts/work-launch-kit.ts');
const pages = {
  launch: read('../src/pages/work/launch.astro') + '\n' + kitMod,
  pilot: read('../src/pages/work/pilot.astro'),
  incentives: read('../src/pages/work/incentives.astro'),
};
const COMPETITORS = /Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i;

describe('B3 pages: common rules', () => {
  for (const [name, src] of Object.entries(pages)) {
    describe(`/work/${name}`, () => {
      it('uses WorkLayout for the employer audience with a canonical and description', () => {
        expect(src).toContain('<WorkLayout');
        expect(src).toContain('audience="employer"');
        expect(src).toContain(`canonical="https://www.my4mlife.com/work/${name}"`);
        expect(src).toMatch(/description="[^"]{20,}"/);
        expect(src).toContain('WorkLeadForm');
      });
      it('has no dollar figure or banned strings', () => {
        expect(src).not.toMatch(/\$\s?\d/);
        expect(src).not.toContain('$0');
        expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
        expect(src).not.toMatch(/\d+%\s*off/i);
      });
      it('names no competitor', () => {
        expect(src).not.toMatch(COMPETITORS);
      });
    });
  }
  it('/work/launch has the kit promises', () => {
    const s = pages.launch;
    expect(s).toContain('work_kit_generated');
    expect(s).toContain('/work/join?org=');
    expect(s).toContain('Your company opened a door');
    expect(s).not.toContain('invested in you');
    expect(s).toContain('someone from our team will reply within one business day');
    expect(s).toContain('Launch it yourself, in a week.');
    expect(s).toContain('defaultInterest="kit"');
    expect(s).toContain('FileReader');
    expect(s).toContain('Your company sees group totals only. Never you.');
    expect(s).not.toMatch(/https?:\/\/(cdn|unpkg|cdnjs)/);
  });
  it('/work/pilot has the offer', () => {
    expect(pages.pilot).toContain('Free 90-day pilot');
    expect(pages.pilot).toContain('Every employee can join');
    expect(pages.pilot).toContain('defaultInterest="pilot"');
    expect(pages.pilot).toContain('Your logo beside ours');
  });
  it('/work/incentives has the privacy promises', () => {
    const s = pages.incentives + data;
    expect(pages.incentives).toContain('never see a name');
    expect(s).toContain('never for health results');
    expect(pages.incentives).toContain('defaultInterest="pilot"');
  });
});

describe('work-pilot-dates', () => {
  it('day 90 is start + 89 days', () => {
    expect(PILOT_DAYS).toBe(90);
    expect(addDays('2027-01-04', 89)).toBe('2027-04-03');
    expect(pilotDates('2027-01-04').day90).toBe('2027-04-03');
    expect(pilotDates('2027-01-04').registrationCloses).toBe('2027-01-17');
  });
  it('default start is a Monday at least 14 days out', () => {
    for (const today of ['2026-12-05', '2026-12-07', '2026-12-08', '2027-02-28', '2027-03-01', '2028-02-27']) {
      const s = defaultStart(today);
      expect(isMonday(s)).toBe(true);
      expect(parseISO(s)!.getTime()).toBeGreaterThanOrEqual(parseISO(addDays(today, 14))!.getTime());
      expect(parseISO(s)!.getTime()).toBeLessThan(parseISO(addDays(today, 21))!.getTime());
    }
    expect(defaultStart('2026-12-05')).toBe('2026-12-21');
  });
  it('math is not moved by daylight-saving changes', () => {
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2027-11-06', 1)).toBe('2027-11-07');
  });
  it('rejects bad dates', () => {
    expect(parseISO('2027-02-30')).toBeNull();
    expect(parseISO('nope')).toBeNull();
  });
  it('program calendar has 18 weekly rows from the start date', () => {
    const rows = programCalendar('2027-01-04');
    expect(rows).toHaveLength(18);
    expect(rows[0]).toMatchObject({ week: 1, start: '2027-01-04', end: '2027-01-10', phase: 'Daily counts' });
    expect(rows[12].phase).toBe('The bridge');
    expect(rows[17].title).toMatch(/Retake MindSpan/);
    expect(rows[1].start).toBe('2027-01-11');
  });
});

describe('launch kit builder and QR', () => {
  it('cleans the company code and builds the link', () => {
    expect(cleanCode('Acme_Corp!! 7')).toBe('acmecorp7');
    expect(joinLink('Acme-7')).toBe('https://www.my4mlife.com/work/join?org=acme-7');
    expect(joinLink('')).toBe('[your company link]');
  });
  it('writes three emails, four huddles and a post in employee voice', () => {
    const k = buildKit({ company: 'Acme', leader: 'Pat Lee', title: 'CEO', code: 'acme', launch: '2027-01-04' });
    expect(k.emails).toHaveLength(3);
    expect(k.huddles.map((h) => h.week)).toEqual([1, 2, 3, 4]);
    const all = JSON.stringify(k);
    expect(all).toContain('Acme opened a door');
    expect(all).toContain('Your company sees group totals only. Never you.');
    expect(all).toContain('https://www.my4mlife.com/work/join?org=acme');
    expect(all).not.toMatch(/\bROI\b|\bcost|productiv|invested in you/i);
  });
  it('QR encoder returns a square matrix and an svg', () => {
    const m = qrMatrix('https://www.my4mlife.com/work/join?org=acme');
    expect(m.length).toBe(33);
    expect(m.every((r) => r.length === m.length)).toBe(true);
    expect(qrSvg('https://www.my4mlife.com/work/join?org=acme')).toMatch(/^<svg/);
    expect(() => qrMatrix('x'.repeat(400))).toThrow();
  });
});
