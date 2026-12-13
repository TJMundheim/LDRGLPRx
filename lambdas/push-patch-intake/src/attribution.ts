// Server-side re-validation of first-touch attribution. Privacy: hostname, pathname, clean utm values, click flag, time. Nothing else.
export interface Attribution {
  at: string; landing: string; ref: string;
  utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string;
  click?: 'fb' | 'google' | 'ms';
}
const UTMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;
const HOST = /^(?=.{1,100}$)[a-z0-9-]+(\.[a-z0-9-]+)*$/;

export function parseAttribution(raw: unknown): Attribution | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const { at, landing, ref } = o;
  if (typeof at !== 'string' || at.length > 40 || Number.isNaN(Date.parse(at))) return undefined;
  if (typeof landing !== 'string' || landing.length > 80 || !landing.startsWith('/') || /[?#\s]/.test(landing)) return undefined;
  if (typeof ref !== 'string' || !HOST.test(ref)) return undefined;
  const a: Attribution = { at, landing, ref };
  for (const k of UTMS) {
    const v = o[k];
    if (typeof v === 'string' && v.length <= 60 && /^[A-Za-z0-9._-]+$/.test(v)) a[k] = v;
  }
  if (o['click'] === 'fb' || o['click'] === 'google' || o['click'] === 'ms') a.click = o['click'];
  return a;
}

export function attributionMetadata(a: Attribution): Record<string, string> {
  const utm = [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join('/');
  const m = {
    src_ref: a.ref, src_landing: a.landing,
    ...(utm ? { src_utm: utm } : {}),
    ...(a.click ? { src_click: a.click } : {}),
    src_at: a.at,
  };
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.slice(0, 100)]));
}

/** Merge src_* into session params' metadata (and subscription_data.metadata when present) without clobbering existing keys. */
export function withAttribution<P>(params: P, a: Attribution | undefined): P {
  if (!a || !params || typeof params !== 'object') return params;
  const src = attributionMetadata(a);
  const p = params as { metadata?: Record<string, string>; subscription_data?: { metadata?: Record<string, string> } };
  const out = { ...p, metadata: { ...src, ...p.metadata } };
  if (p.subscription_data) out.subscription_data = { ...p.subscription_data, metadata: { ...src, ...p.subscription_data.metadata } };
  return out as P;
}
