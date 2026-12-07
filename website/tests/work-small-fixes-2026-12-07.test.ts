import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const a = src('../src/pages/assessment.astro');

describe('assessment time says 7 minutes', () => {
  it('how-it-works and mindspan-score', () => {
    for (const f of ['how-it-works', 'mindspan-score']) {
      const s = src(`../src/pages/work/${f}.astro`);
      expect(s).not.toMatch(/10[ -]minute/i);
      expect(s).toMatch(/7[ -]minute/);
    }
  });
});

describe('phone optional for work visits only', () => {
  it('label shows (optional) for work and star for consumers', () => {
    expect(a).toContain('Phone (optional)');
    expect(a).toMatch(/for-consumer">Phone <span aria-hidden="true">\*<\/span>/);
  });
  it('required is dropped for work visits', () => {
    expect(a).toMatch(/if \(isWork\(\)\)[^\n]*field-phone[^\n]*removeAttribute\('required'\)/);
  });
  it('validation lets an empty phone pass for work only', () => {
    expect(a).toContain('if (isWork() ? (rawPhone && !phoneE164) : (!rawPhone || !phoneE164))');
    expect(a).toContain("userPhone = phoneE164 || '';");
  });
});

describe('work footer audience', () => {
  const f = src('../src/components/WorkFooter.astro');
  it('hides the pilot link for employees', () => {
    expect(f).toMatch(/audience !== 'employee' && .*\/work\/start/s);
  });
  it('employee surfaces pass audience', () => {
    expect(a).toContain('<WorkFooter audience="employee" />');
    expect(src('../src/layouts/BaseLayout.astro')).toContain('footerAudience');
    expect(src('../src/layouts/WorkLayout.astro')).toContain('footerAudience={audience}');
    expect(src('../src/pages/work/join.astro')).toContain('footerAudience="employee"');
  });
});

describe('checkbox accessible names', () => {
  it('both checkboxes are tied to their text', () => {
    expect(a).toContain('aria-labelledby="field-protege-consent-text"');
    expect(a).toContain('id="field-protege-consent-text"');
    expect(a).toContain('aria-labelledby="field-consent-text"');
    expect(a).toContain('id="field-consent-text"');
  });
});

describe('shift-work has no sticky bar', () => {
  const sw = src('../src/pages/shift-work.astro');
  it('prop exists and is used', () => {
    expect(src('../src/layouts/BaseLayout.astro')).toMatch(/!hideChrome && !hideStickyCta && <StickyMobileCta/);
    expect(sw).toContain('hideStickyCta');
  });
  it('quiet text link to consult', () => {
    expect(sw).toContain('Want to talk it through?');
    expect(sw).toContain('href="/consult"');
  });
});
