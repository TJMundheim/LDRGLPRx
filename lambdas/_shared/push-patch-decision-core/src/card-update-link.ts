// Signed update-card link for charge-on-approval. HMAC-SHA256 with the same secret as refill-link.ts, scoped
// with a 'cardupdate|' prefix so a refill link can never be replayed here. Token = base64url(json).hexsig. Expires 8 days.
import { createHmac, timingSafeEqual } from 'crypto';
import { refillLinkKey } from './refill-link';

const TTL_SEC = 8 * 86400;
const mac = (payload: string, key: string) => createHmac('sha256', key).update(`cardupdate|${payload}`).digest('hex');

export async function buildCardUpdateUrl(contactId: string, encounterId: string, now: number = Date.now(), key?: string): Promise<string> {
  const payload = Buffer.from(JSON.stringify({ c: contactId, e: encounterId, exp: Math.floor(now / 1000) + TTL_SEC })).toString('base64url');
  const token = `${payload}.${mac(payload, key ?? await refillLinkKey())}`;
  const base = process.env.CARD_UPDATE_BASE_URL;
  if (!base) throw new Error('CARD_UPDATE_BASE_URL missing');
  return `${base}${base.includes('?') ? '&' : '?'}${new URLSearchParams({ t: token })}`;
}

export async function verifyCardUpdateToken(token: string, now: number = Date.now(), key?: string): Promise<{ contactId: string; encounterId: string } | null> {
  const [payload, sig, extra] = (token ?? '').split('.');
  if (!payload || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(payload, key ?? await refillLinkKey()));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const { c, e, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (typeof c !== 'string' || typeof e !== 'string' || typeof exp !== 'number' || exp < Math.floor(now / 1000)) return null;
    return { contactId: c, encounterId: e };
  } catch { return null; }
}
