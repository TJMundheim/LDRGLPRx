// Optional "how did you hear about us / who referred you" answers. Not health data: never goes to provider email or PatientRecords.
export interface Heard { how?: string; who?: string; email?: string }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HOWS = ['friend', 'facebook', 'instagram', 'google', 'talk', 'book', 'trainer', 'other'];

export function parseHeard(raw: unknown): Heard {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const o = raw as Record<string, unknown>;
  const out: Heard = {};
  if (typeof o['how'] === 'string' && HOWS.includes(o['how'])) out.how = o['how'];
  if (typeof o['who'] === 'string') {
    const who = o['who'].replace(/[^\p{L}\p{N} .'&,-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
    if (who) out.who = who;
  }
  if (typeof o['email'] === 'string') {
    const email = o['email'].trim().toLowerCase();
    if (email.length <= 120 && EMAIL_RE.test(email)) out.email = email;
  }
  return out;
}

export function heardMetadata(h: Heard): Record<string, string> {
  return { ...(h.how ? { heard_how: h.how } : {}), ...(h.who ? { referred_by: h.who } : {}), ...(h.email ? { referrer_email: h.email } : {}) };
}

/** Merge heard_* into session params' metadata (and subscription_data.metadata when present) without clobbering existing keys. */
export function withHeard<P>(params: P, h: Heard): P {
  const add = heardMetadata(h);
  if (!Object.keys(add).length || !params || typeof params !== 'object') return params;
  const p = params as { metadata?: Record<string, string>; subscription_data?: { metadata?: Record<string, string> } };
  const out = { ...p, metadata: { ...add, ...p.metadata } };
  if (p.subscription_data) out.subscription_data = { ...p.subscription_data, metadata: { ...add, ...p.subscription_data.metadata } };
  return out as P;
}
