import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { MISSION, PILOT, WORK_NAV, DIFFERENTIATORS, PRIVACY_RULES, FAMILY, COBRAND, INCENTIVES } from '../src/data/work';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const data = read('../src/data/work.ts');
const layout = read('../src/layouts/WorkLayout.astro');
const form = read('../src/components/WorkLeadForm.astro');

describe('work.ts source of truth', () => {
  it('mission is exact', () => {
    expect(MISSION).toBe("Don't lose your identity and your dignity while you still have a choice.");
  });
  it('never publishes a price', () => {
    expect(data).not.toMatch(/\$\s?\d/);
    expect(JSON.stringify({ PILOT, FAMILY, COBRAND, INCENTIVES, DIFFERENTIATORS, PRIVACY_RULES })).not.toMatch(/\$|\bper employee\b/i);
  });
  it('pilot is 90 days, free, unlimited', () => {
    expect(PILOT.days).toBe(90);
    expect(PILOT.price).toBe('free');
    expect(PILOT.employees).toBe('unlimited');
    expect(PILOT.label).toBe('Free 90-day pilot');
    expect(PILOT.reach).toBe('Every employee can join. No cap.');
  });
  it('has 5 privacy rules and 9 differentiators, no banned words', () => {
    expect(PRIVACY_RULES).toHaveLength(5);
    expect(DIFFERENTIATORS).toHaveLength(9);
    expect(data).not.toMatch(/FDA-approved|retatrutide|coming soon|, DC/i);
  });
  it('every nav entry starts with /work and is live', () => {
    expect(WORK_NAV).toHaveLength(10);
    for (const n of WORK_NAV) { expect(n.href.startsWith('/work')).toBe(true); expect(n.live).toBe(true); }
    expect(WORK_NAV.find((n) => n.href === '/work/pilot')?.button).toBe(true);
  });
});

describe('WorkLayout', () => {
  it('uses the logo-only bar and the mission + fine print', () => {
    expect(layout).toContain('logoOnlyNav');
    expect(layout).toContain('{MISSION}');
    expect(layout).not.toContain('<p>{FINE_PRINT}</p>'); // the footer carries the one disclaimer
  });
  it("renders the sub-nav only for audience === 'employer'", () => {
    expect(layout).toMatch(/audience === 'employer' && \(\s*<nav/);
    expect(layout).toContain("audience = 'employer'");
  });
});

describe('WorkLeadForm', () => {
  it('has the five interest options', () => {
    for (const v of ['pilot', 'decide', 'partner', 'talk', 'kit']) expect(form).toContain(`v: '${v}'`);
  });
  it('has both consent strings and prefixed ids', () => {
    expect(form).toContain('I agree to be contacted by My4MLife about a pilot.');
    expect(form).toContain('I agree to be contacted by My4MLife about this request.');
    expect(form).toContain('Required.');
    expect(form).toContain('id={`${id}-form`}');
  });
  it('keeps bot fields and analytics', () => {
    expect(form).toContain('attachHoneypot');
    expect(form).toContain('botFields');
    expect(form).toContain("'work_pilot_submitted', { interest }");
  });
});

describe('privacy rules: small companies get the full report (TJ 2026-12-06)', () => {
  it('states the 3-person health rule and the inside-a-company fold, with no company-level 10 floor', () => {
    const t = PRIVACY_RULES.join(' ');
    expect(t).toContain('Small companies get the same full report as large ones.');
    expect(t).toContain('Health averages appear once 3 people have results.');
    expect(t).toContain('Inside a larger company, any office or team under 10 people is folded into the company total.');
    expect(t).not.toMatch(/Nothing is reported for any group under 10/);
  });
});
