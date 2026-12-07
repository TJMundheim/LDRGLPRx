import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { defaultStart, MIN_LEAD_DAYS } from '../src/scripts/work-pilot-dates';
const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pg = (p: string) => src('../src/pages/work/' + p);

describe('self-serve one-week launch copy', () => {
  it('launch plan is a one-week runway', () => {
    const s = pg('launch.astro');
    expect(s).toContain("day: 'Day -7', what: 'You sign up and get your link, QR code and kit at once.");
    expect(s).toContain("day: 'Day -6'");
    expect(s).toContain("day: 'Day -5'");
    expect(s).not.toMatch(/Day -14|Day -12|Day -10/);
    expect(s).toContain('One week to launch, then a two-week registration window.');
  });
  it('faq says about a week', () => {
    expect(pg('faq.astro')).toContain("a: 'About a week. Your link, QR code and launch kit are ready the moment you sign up");
  });
  it('small teams is self-serve', () => {
    const s = pg('for/small-teams.astro');
    expect(s).toContain('<h1>No HR team? It runs itself.</h1>');
    expect(s).toContain('Four steps. One week.');
    expect(s).toContain('<a href="/work/start">Start your free pilot');
    expect(s).not.toMatch(/14 days|Fourteen|We run it/);
  });
  it('for index and how-it-works say we run the program', () => {
    expect(pg('for/index.astro')).toContain('It runs itself. A ready launch kit, one week, and we run the program.');
    const h = pg('how-it-works.astro');
    expect(h).toContain('You launch it. We run the program.');
    expect(h).not.toContain('We run it.');
  });
  it('pilot planner leads by a week', () => {
    expect(MIN_LEAD_DAYS).toBe(7);
    expect(defaultStart('2026-12-07')).toBe('2026-12-14');
    const s = pg('pilot.astro');
    expect(s).not.toContain('14 days out');
    expect(s.match(/at least a week out/g)?.length).toBe(3);
  });
  it('midlife, caregivers, brokers, peo copy', () => {
    expect(pg('for/midlife-workforce.astro')).toContain('often decades, before symptoms');
    const c = pg('caregivers.astro');
    expect(c).toContain('{FAMILY} They are counted separately');
    expect(c).toContain('<a href="/work/family">Bring your family</a>');
    expect(pg('partners/brokers.astro')).not.toContain('<p class="wk-intro">{COBRAND}');
    const p = pg('partners/peo.astro');
    expect(p).toContain('<li>Any team under 5 people is hidden from the board.</li>');
    expect(p).toContain('shows up in the renewal');
  });
  it('family parent button has its own status', () => {
    const f = pg('family.astro');
    expect(f).toContain('id="par-status"');
    expect(f).toContain("wire('par-copy', 'par-share', 'par-status'");
    expect(f).toContain("wire('fam-copy', 'fam-share', 'fam-status'");
  });
});

describe('two-business-day promise and no age bracket on cost', () => {
  it('launch page promises two business days', () => {
    const s = pg('launch.astro');
    expect(s).toContain('reply within two business days');
    expect(s).not.toContain('one business day');
  });
  it('cost page label has no age bracket', () => {
    const s = pg('cost.astro');
    expect(s).toContain('Share of employees in midlife:');
    expect(s).not.toContain('aged 40');
    expect(s).toContain('id="c-40"');
  });
});

describe('caregivers page promises only what exists', () => {
  it('no separate caregiver guide; one family page instead', () => {
    const c = pg('caregivers.astro');
    expect(c).not.toMatch(/caregiver guide/i);
    expect(c).not.toContain('gives them a guide');
    expect(c).toContain("h: 'One page for the whole family'");
    expect(c).toContain('<a href="/work/family">Bring your family</a>');
  });
});
