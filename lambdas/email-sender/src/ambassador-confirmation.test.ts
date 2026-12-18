import { describe, it, expect } from 'vitest';
import { composeAmbassadorConfirmation as compose } from './ambassador-confirmation';

describe('composeAmbassadorConfirmation', () => {
  it('has the fixed subject, first-name greeting and sign-off', () => {
    const r = compose({ name: 'Robin Sample' });
    expect(r.subject).toBe('Your My4MLife ambassador application');
    for (const s of ['Hi Robin,', 'Dr. TJ']) {
      expect(r.text).toContain(s);
      expect(r.html).toContain(s);
    }
  });

  it('explains review, agreement, link and posts, and asks them not to post yet', () => {
    const t = compose({ name: 'Robin' }).text;
    for (const s of ['reviews every application personally', 'short agreement to sign', 'personal link', 'ready-to-use posts', "please don't post"]) expect(t).toContain(s);
    expect(t).toContain('Within two business days');
  });

  it('has no medicine names, prices or income claims, and escapes html', () => {
    const r = compose({ name: '<b>Eve</b>' });
    expect(r.html).not.toContain('<b>');
    expect(r.text).not.toMatch(/\$|reta|sema|tirz|earn|patch|GLP/i);
  });

  it('greets plainly without a name', () => {
    expect(compose({}).text.startsWith('Hi,')).toBe(true);
  });
});
