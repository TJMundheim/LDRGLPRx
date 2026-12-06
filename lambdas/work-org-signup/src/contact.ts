import type { Signup } from './validate';

/** Shared Contact record: identity, source and consent only. No health data. */
export function contactInput(s: Signup) {
  const [firstName, ...rest] = s.name.split(/\s+/);
  return {
    email: s.email, firstName, ...(rest.length ? { lastName: rest.join(' ') } : {}), source: 'work-signup',
    tags: ['work-signup', `work-${s.kind}`], event: { type: 'work-signup' },
    marketingConsent: { status: 'opted_in' as const, source: 'work-signup' },
  };
}
