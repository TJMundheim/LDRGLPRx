import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildKit } from '../src/scripts/work-launch-kit';

const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const kit = buildKit({ company: 'Acme', leader: 'Sam', title: 'CEO', code: 'acme', launch: '2027-01-04' });

describe('launch kit emails', () => {
  const warm = kit.emails.find((e) => e.id === 'warm')!.body;
  it('warm email counts the hours between last bite and first, not sleep', () => {
    expect(warm).toContain('how many hours you go between your last bite and your first');
    expect(warm).not.toContain('rest overnight');
  });
  it('warm email does not say "only for you"', () => {
    expect(warm).not.toContain('only for you');
    expect(warm).toContain('something that is for you');
  });
  it('every email has the easy opt-out line', () => {
    for (const e of kit.emails) expect(e.body).toContain('Not for you? Ignore this. Nobody tracks who joins.');
  });
});

describe('family line in emails and Slack', () => {
  it('points spouses at the partner join link, not /work/family', () => {
    for (const t of [...kit.emails.map((e) => e.body), kit.slack]) {
      expect(t).toContain('my4mlife.com/work/join?rel=partner');
      expect(t).not.toContain('/work/family');
    }
  });
});

describe('launch page', () => {
  const l = src('../src/pages/work/launch.astro');
  it('day-14 line is consistent', () => {
    expect(l).not.toContain('Registration window closes. Anyone can still join');
    expect(l).toContain('Launch window closes. Late joiners are still welcome');
  });
  it('poster sends spouses to the partner join link', () => {
    expect(l).toContain('Spouses and partners: my4mlife.com/work/join?rel=partner');
    expect(l).not.toContain('Spouses and partners: my4mlife.com/work/family');
  });
});

describe('pilot page window label', () => {
  it('uses launch window wording', () => {
    expect(src('../src/pages/work/pilot.astro')).toContain("'Launch window closes (late joiners still welcome)'");
  });
});

describe('PEO signup result', () => {
  const s = src('../src/scripts/work-signup.ts');
  it('only says the logo is saved when one was given', () => {
    expect(s).not.toContain('<p class="wk-note">Your co-brand logo is saved. We emailed');
    expect(s).toMatch(/v\('logo'\)\s*\?\s*'Your co-brand logo is saved\. '/);
  });
});

describe('At Work sub-menu scroll cue on phones', () => {
  const css = src('../src/styles/work.css');
  it('has a right-edge fade and chevron at 768px and below', () => {
    expect(css).toMatch(/@media \(max-width: 768px\)\s*\{[^@]*\.wk-subnav::after/);
    expect(css).toContain('›');
    expect(css).toMatch(/\.wk-subnav::after\s*\{[^}]*pointer-events:\s*none/);
  });
  it('layout hides the cue at the end of the strip', () => {
    expect(src('../src/layouts/WorkLayout.astro')).toContain('wk-subnav-end');
  });
});

describe('one disclaimer at the bottom of each At Work page', () => {
  it('layout no longer renders the short fine print; the footer keeps the full wording', () => {
    expect(src('../src/layouts/WorkLayout.astro')).not.toContain('<p>{FINE_PRINT}</p>');
    const f = src('../src/components/WorkFooter.astro');
    expect(f).toContain('Medical care, diagnosis, and prescriptions are provided by a contracted licensed telemedicine practice');
  });
});

describe('shift-work page for employees', () => {
  const sw = src('../src/pages/shift-work.astro');
  it('uses the logo-only bar and clears the fixed header', () => {
    expect(sw).toContain('logoOnlyNav');
    expect(sw).toMatch(/\.sw-page\s*\{[^}]*padding:\s*calc\(72px \+ 2rem\)/);
  });
  it('keeps the affiliate disclosure', () => {
    expect(sw).toContain('AFFILIATE_DISCLOSURE');
  });
});

describe('employee wording', () => {
  it('privacy page does not promise a Logbook', () => {
    const p = src('../src/pages/work/privacy.astro');
    expect(p).toContain('your results and your history.');
    expect(p).not.toContain('Logbook');
  });
  it('no "cohort" on At Work pages or scripts', () => {
    for (const f of ['pilot.astro', 'privacy.astro', 'launch.astro', 'cost.astro', 'how-it-works.astro', 'trust.astro']) {
      expect(src('../src/pages/work/' + f).toLowerCase()).not.toContain('cohort');
    }
    expect(src('../src/pages/work/pilot.astro')).toContain('group report');
  });
});

describe('table scroll cue on phones', () => {
  const css = src('../src/styles/work.css');
  it('has fade and chevron for wrapped tables at 768px and below', () => {
    expect(css).toMatch(/@media \(max-width: 768px\)\s*\{[^@]*\.wk-tw-cue::after/);
    expect(css).toMatch(/\.wk-tw-cue::after\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toContain('.wk-tw-cue.wk-tw-end::after');
  });
  it('layout wraps tables and hides the cue at the end', () => {
    const l = src('../src/layouts/WorkLayout.astro');
    expect(l).toContain('wk-tw-cue');
    expect(l).toContain('wk-tw-end');
  });
});
