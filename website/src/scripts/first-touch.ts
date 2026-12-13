// First-touch attribution. Privacy: only hostname, pathname, clean utm values, a click-type flag and a time. Never ids/queries/full URLs.
export interface FirstTouch {
  v: 1; at: string; landing: string; ref: string;
  utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string;
  click?: 'fb' | 'google' | 'ms';
}
export const FT_KEY = 'm4m-ft';
const MAX_AGE_MS = 90 * 86400000;
const UTMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;

function refHost(referrer: string): string {
  if (!referrer) return 'direct';
  try {
    const h = new URL(referrer).hostname.toLowerCase();
    if (!h) return 'direct';
    return h === 'my4mlife.com' || h.endsWith('.my4mlife.com') ? 'internal' : h.slice(0, 100);
  } catch { return 'direct'; }
}

export function buildFirstTouch(href: string, referrer: string, nowIso: string): FirstTouch {
  const u = new URL(href);
  const ft: FirstTouch = { v: 1, at: nowIso, landing: u.pathname.slice(0, 80), ref: refHost(referrer) };
  for (const k of UTMS) {
    const v = u.searchParams.get(k);
    if (v && v.length <= 60 && /^[A-Za-z0-9._-]+$/.test(v)) ft[k] = v;
  }
  const p = u.searchParams;
  if (p.has('fbclid')) ft.click = 'fb';
  else if (p.has('gclid')) ft.click = 'google';
  else if (p.has('msclkid')) ft.click = 'ms';
  return ft;
}

export function readFirstTouch(storage: Pick<Storage, 'getItem'>, nowMs: number): FirstTouch | null {
  try {
    const raw = storage.getItem(FT_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as Partial<FirstTouch> | null;
    if (!o || o.v !== 1 || typeof o.at !== 'string' || typeof o.landing !== 'string' || typeof o.ref !== 'string') return null;
    const t = Date.parse(o.at);
    if (Number.isNaN(t) || nowMs - t > MAX_AGE_MS) return null;
    return o as FirstTouch;
  } catch { return null; }
}

export function recordFirstTouch(storage: Pick<Storage, 'getItem' | 'setItem'>, href: string, referrer: string, now: Date): void {
  try {
    if (readFirstTouch(storage, now.getTime())) return;
    storage.setItem(FT_KEY, JSON.stringify(buildFirstTouch(href, referrer, now.toISOString())));
  } catch { /* storage unavailable (private mode) */ }
}
