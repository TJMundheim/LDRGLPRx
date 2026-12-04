import { describe, it, expect } from 'vitest';
import { emailTemplate, smsTemplate, CONSULT_URL, type NurtureStage } from './templates';

const ctx = { firstName: 'Sam', introZoomUrl: 'https://zoom.example/intro', topCategories: 'Gut, Sleep, Hormones' };
const STAGES: NurtureStage[] = [1, 2, 3];
// Stale or banned copy (2026-12-04 rewrite): men-only audience, prices,
// products, discounts, Rx links, the old 'concierge' sign-off.
const BANNED = [/\bmen\b/i, /\$/, /supplement/i, /discount/i, /\bRx\b/, /\/rx\//, /retatrutide/i, /concierge/i, /FDA/i, /\bOTC\b/];

describe('nurture templates (coordinator mode copy)', () => {
  for (const stage of STAGES) {
    describe(`stage ${stage}`, () => {
      const { subject, body } = emailTemplate(stage, ctx);
      const sms = smsTemplate(stage, ctx);

      it('carries no stale or banned wording', () => {
        for (const re of BANNED) {
          expect(subject).not.toMatch(re);
          expect(body).not.toMatch(re);
          expect(sms).not.toMatch(re);
        }
      });

      it('has exactly one link in the email, the free coordinator call', () => {
        const links = body.match(/https?:\/\/\S+/g) ?? [];
        expect(links).toEqual([CONSULT_URL]);
      });

      it('ends with the identity/dignity line and the Dr. TJ sign-off', () => {
        expect(body).toContain("Don't lose your identity and your dignity while you still have a choice.");
        expect(body.trim().endsWith('— Dr. TJ & the My4MLife team')).toBe(true);
      });

      it('keeps health data out of the SMS', () => {
        expect(sms).not.toContain('Gut');
        expect(sms).not.toContain('Sleep');
        expect(sms).not.toContain('Hormones');
        expect(sms).toContain(CONSULT_URL);
      });
    });
  }

  it('drops the intro Zoom link (one CTA only)', () => {
    for (const stage of STAGES) expect(emailTemplate(stage, ctx).body).not.toContain('zoom.example');
  });
});
