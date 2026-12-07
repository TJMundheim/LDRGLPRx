/** The one consent line shown beside the checkbox. Bump the version on any wording change. */
export const SMS_CONSENT_VERSION = 'sms-consent-2026-12-05-v1';
export const SMS_CONSENT_TEXT =
  'Text me a daily reminder. No health details, ever. Reply STOP to quit. Msg & data rates may apply.';
export const E164 = /^\+[1-9]\d{7,14}$/;

/** Turn what a member types into E.164: "(512) 555-0123" or "512.555.0123" → "+15125550123"
 *  (US default); "+44 20 7946 0958" keeps its country code. Returns null if it can't be a phone. */
export function toE164(raw: string): string | null {
  const t = raw.trim();
  const digits = t.replace(/\D/g, '');
  let out: string;
  if (t.startsWith('+')) out = '+' + digits;
  else if (digits.length === 10) out = '+1' + digits;
  else if (digits.length === 11 && digits.startsWith('1')) out = '+' + digits;
  else return null;
  return E164.test(out) ? out : null;
}
