import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const priv = read('../src/pages/work/privacy.astro');
const work = read('../src/pages/work.astro');
const join = read('../src/pages/work/join.astro');
const one = read('../src/pages/work-one-pager.astro');

describe('/work/privacy', () => {
  it('has the key lines', () => {
    expect(priv).toContain('Your employer never sees your data.');
    expect(priv).toContain('What your company never sees');
    expect(priv).toMatch(/3 people/);
    expect(priv).not.toMatch(/sees nothing at all/);
    expect(priv).toMatch(/hidden until 5 people join/);
    expect(priv).toContain('You own your account.');
    expect(priv).toContain("Don't lose your identity and your dignity while you still have a choice.");
    expect(priv).toMatch(/If you take the private mental-health screen/);
    expect(priv).toContain("Each company's average and rank in the company challenge.");
  });
  it('has no banned strings, price or credential suffix', () => {
    expect(priv).not.toMatch(/\$/);
    expect(priv).not.toMatch(/FDA-approved|retatrutide|coming soon/i);
    expect(priv).not.toMatch(/discount|\d+%\s*off/i);
    expect(priv).not.toMatch(/, DC/);
  });
  it('is linked from /work, join and one-pager', () => {
    expect(work).toContain('href="/work/privacy"');
    expect(work).toContain('See the employee privacy page');
    expect(join).toContain('href="/work/privacy"');
    expect(one).toContain('href="/work/privacy"');
  });
  it('/work has meta description and pilot form is labelled', () => {
    expect(work).toMatch(/description="[^"]{40,}"/);
    expect(work).toMatch(/title="[^"]+"/);
    expect(work).toContain('heading="Ask about a pilot"');
    expect(read('../src/components/WorkLeadForm.astro')).toContain('aria-label={heading}');
    expect(read('../src/components/SEO.astro')).toContain('og:title');
    expect(read('../src/components/SEO.astro')).toContain('og:description');
  });
  it('one-pager prints on Letter', () => {
    expect(one).toContain('size: Letter');
  });
});
