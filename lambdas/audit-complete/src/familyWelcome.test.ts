import { describe, it, expect } from 'vitest';
import { buildWorkWelcomeHtml } from './workWelcome';

const base = { firstName: 'Pat', company: 'Your company', top3: [], breakdown: [], totalScore: 60, band: 'Steady', src: '', nextStep: false, bookUrl: '' };

describe('work welcome wording by audience', () => {
  it('employee wording is unchanged (default and explicit)', () => {
    const want = 'Your company is offering My4MLife at Work to you, free.';
    expect(buildWorkWelcomeHtml(base)).toContain(want);
    expect(buildWorkWelcomeHtml({ ...base, audience: 'employee' })).toContain(want);
  });
  it('family invite says a family member invited you', () => {
    const h = buildWorkWelcomeHtml({ ...base, audience: 'family' });
    expect(h).toContain('Your family member invited you to My4MLife at Work, free.');
    expect(h).not.toContain('is offering');
  });
  it('partner link says your partner invited you', () => {
    const h = buildWorkWelcomeHtml({ ...base, audience: 'partner' });
    expect(h).toContain('Your partner invited you to My4MLife at Work, free.');
    expect(h).not.toContain('is offering');
  });
});
