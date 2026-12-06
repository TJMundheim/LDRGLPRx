import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const start = read('../src/pages/work/start.astro');
const peo = read('../src/pages/work/partners/peo/start.astro');
const form = read('../src/components/WorkSignupForm.astro');
const script = read('../src/scripts/work-signup.ts');
const home = read('../src/pages/work.astro');
const pilot = read('../src/pages/work/pilot.astro');
const launch = read('../src/pages/work/launch.astro');
const all = start + peo + form + script;

describe('self-serve pages', () => {
  it('use WorkLayout, shared data and the signup form', () => {
    for (const s of [start, peo]) { expect(s).toContain('WorkLayout'); expect(s).toContain('WorkSignupForm'); expect(s).toContain("data/work'"); }
    expect(start).toContain('kind="employer"');
    expect(peo).toContain('kind="peo"');
  });
  it('say free pilot, no price, no dollar figure, no banned strings', () => {
    expect(start).toMatch(/free pilot/i);
    expect(peo).toMatch(/free 90-day pilot|PILOT\.line/);
    expect(all).not.toMatch(/\$\s?\d|per employee|PEPM|per-employee/i);
    expect(all).not.toMatch(/FDA-approved|retatrutide|coming soon|discount/i);
    expect(all).not.toMatch(/, DC/);
  });
  it('never exposes the internal address or any email address', () => {
    expect(all).not.toMatch(/drtj@|@my4mlife\.com/i);
  });
  it('keeps privacy rules and routes to the talk-to-us forms', () => {
    expect(start).toContain('PRIVACY_RULES');
    expect(start).toContain('/work/pilot#pilot-signup');
    expect(peo).toContain('/work/partners/peo#peo-form');
  });
  it('form has honeypot, consent, and reads the endpoint from env', () => {
    expect(script).toContain('attachHoneypot');
    expect(script).toContain('botFields');
    expect(script).toContain('PUBLIC_WORK_SIGNUP_API_URL');
    expect(script).toContain('/api/work/org-signup');
    expect(form).toContain('type="checkbox"');
  });
  it('result links: join QR and prefilled launch kit; PEO link; peo param forwarded', () => {
    expect(script).toContain('qrSvg');
    expect(script).toContain('data.kitLink');
    expect(script).toContain('data.peoLink');
    expect(script).toContain("get('peo')");
  });
  it('/work and /work/pilot point to /work/start; lead form stays as talk to us', () => {
    for (const s of [home, pilot]) { expect(s).toContain('href="/work/start"'); expect(s).toContain('Start your free pilot now'); }
    expect(home).toContain('Talk to our team');
    expect(home).toContain('WorkLeadForm');
    expect(pilot).toContain('WorkLeadForm');
  });
  it('launch kit prefills from ?code= and ?company=', () => {
    expect(launch).toContain("qp.get('company')");
    expect(launch).toContain("qp.get('code')");
  });
  it('launch kit shows the PEO logo beside ours, https only', () => {
    expect(launch).toContain("qp.get('logo')");
    expect(launch).toContain("qp.get('peo')");
    expect(launch).toContain('^https:');
    expect(launch).toContain('peoLogo');
  });
});
