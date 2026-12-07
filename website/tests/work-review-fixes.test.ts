import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildKit, FAMILY_URL } from '../src/scripts/work-launch-kit';
import { pilotDates, firstReportDate } from '../src/scripts/work-pilot-dates';

const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('B3: the company link is for employees; family has its own way in', () => {
  const kit = buildKit({ company: 'Acme', leader: 'Sam', title: 'CEO', code: 'acme', launch: '2027-01-04' });
  it('every leader email and the Slack post say the link is for employees and point family to /work/family', () => {
    for (const t of [...kit.emails.map((e) => e.body), kit.slack]) {
      expect(t).toContain('(employees)');
      expect(t).toContain(FAMILY_URL);
      expect(t).toMatch(/own link/);
    }
    expect(kit.emails.some((e) => /spouse/i.test(e.body))).toBe(true);
  });
  it('poster says for employees of the company and gives the partner join link', () => {
    const l = src('../src/pages/work/launch.astro');
    expect(l).toContain('For employees of ${esc(company)}');
    expect(l).toContain('Spouses and partners: my4mlife.com/work/join?rel=partner');
  });
  it('kickoff guide tells spouses to use /work/family', () => {
    expect(src('../../docs/at-work/operations/run-the-kickoff-talk.md')).toMatch(/my4mlife\.com\/work\/family/);
  });
});

describe('S2: partner link carries no org code', () => {
  const f = src('../src/pages/work/family.astro');
  it('is /work/join?rel=partner only', () => {
    expect(f).toContain("var partner = '/work/join?rel=partner'");
    expect(f).not.toMatch(/org=/);
  });
});

describe('join page for family', () => {
  const j = src('../src/pages/work/join.astro');
  it('says invited by family, never your company, when rel=partner or fam', () => {
    expect(j).toContain('You were invited by family. This is free.');
    expect(j).toContain("rel === 'partner' || FAM_RE.test(fam)");
  });
});

describe('S4/S5 copy', () => {
  it('reporting sample has no "since October" trend claim', () => {
    const r = src('../src/pages/work/reporting.astro');
    expect(r).not.toMatch(/since October/);
    expect(r).toContain('Current group average');
    expect(r).toMatch(/retook MindSpan at week 18/);
  });
  it('pilot day-90 does not promise a score trend', () => {
    const p = src('../src/pages/work/pilot.astro');
    expect(p).not.toMatch(/group MindSpan trend/);
    expect(p).toMatch(/retake is at week 18/);
    expect(p).toContain('aria-describedby="pl-start-hint"');
  });
  it('mindspan-score describes the assessment, not habits or streaks', () => {
    const m = src('../src/pages/work/mindspan-score.astro');
    expect(m).not.toMatch(/daily habits|The streak/);
    expect(m).toMatch(/14 modifiable risk factors/);
    expect(m).toMatch(/Lower is better/);
  });
});

describe('first report date', () => {
  it('is the 1st of the month after the first full month', () => {
    expect(firstReportDate('2027-01-04')).toBe('2027-03-01');
    expect(firstReportDate('2027-02-01')).toBe('2027-03-01');
    expect(firstReportDate('2027-12-20')).toBe('2028-02-01');
    expect(pilotDates('2027-01-18').firstReport).toBe('2027-03-01');
  });
});

describe('a11y: cost results live region exists before it is filled', () => {
  it('aria-live wrapper is visible; the hidden section sits inside it', () => {
    const c = src('../src/pages/work/cost.astro');
    expect(c).toMatch(/<div id="cost-live" aria-live="polite"[^>]*>\s*<section[^>]*id="cost-result"[^>]*hidden>/);
  });
});
