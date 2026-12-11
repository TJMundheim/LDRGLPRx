// Branded join page: shows the company name and logo(s) beside My4MLife when /work/join opens with a valid ?org= code.
// Every failure leaves the generic wording alone. Server data is only ever set with textContent / DOM properties.
export const GENERIC_MSG = 'Your company is offering this free through My4MLife at Work.';
const ORG_RE = /^[a-z0-9-]{2,32}$/;
const FAM_RE = /^[a-z0-9-]{4,40}$/;
const LOGO_RE = /^https:\/\/[^\s"'<>]+$/;
const LOGO_HOSTS = new Set(['www.my4mlife.com', 'my4mlife.com']);

export type Brand = { company: string; logoUrl?: string; peoCompany?: string; peoLogoUrl?: string };

const logo = (v: unknown) => {
  if (typeof v !== 'string' || v.length > 300 || !LOGO_RE.test(v)) return undefined;
  try {
    const u = new URL(v);
    // Own site only: employees' browsers never call a third-party host.
    const ok = u.protocol === 'https:' && !u.username && !u.password && !u.port && LOGO_HOSTS.has(u.hostname);
    return ok ? v : undefined;
  } catch { return undefined; }
};
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

export function parseBrand(b: unknown): Brand | null {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const o = b as Record<string, unknown>;
  const company = text(o.company, 80);
  if (!company) return null;
  const out: Brand = { company };
  const l = logo(o.logoUrl); if (l) out.logoUrl = l;
  const pc = text(o.peoCompany, 80); if (pc) out.peoCompany = pc;
  const pl = logo(o.peoLogoUrl); if (pl) out.peoLogoUrl = pl;
  return out;
}

export const brandMessage = (company: string) => `${company} is offering this free through My4MLife at Work.`;
export const brandHeading = (company: string) => (company.length > 40 ? 'Welcome' : `Welcome, ${company} team`);
export const safeLogos = (b: Brand): string[] => [b.logoUrl, b.peoLogoUrl].filter((u): u is string => !!u);

/** The code to look up, or null. Family and partner invites never get a company. */
export function orgCodeToFetch(search: string): string | null {
  let q: URLSearchParams;
  try { q = new URLSearchParams(search); } catch { return null; }
  if (q.get('rel') === 'partner' || q.get('rel') === 'reader' || FAM_RE.test((q.get('fam') || '').toLowerCase())) return null;
  const code = (q.get('org') || '').toLowerCase();
  return ORG_RE.test(code) ? code : null;
}

function addLogo(row: HTMLElement, url: string, alt: string): void {
  const img = document.createElement('img');
  img.alt = alt;
  img.referrerPolicy = 'no-referrer';
  img.loading = 'eager';
  img.decoding = 'async';
  img.style.cssText = 'max-height:48px;max-width:160px;object-fit:contain';
  img.addEventListener('error', () => {
    img.remove();
    if (!row.querySelector('img')) row.hidden = true;
  });
  img.src = url;
  row.insertBefore(img, row.querySelector('.wj-with'));
}

export function render(b: Brand): void {
  const msg = document.getElementById('wj-msg'); if (msg) msg.textContent = brandMessage(b.company);
  const h1 = document.querySelector('#wj-root h1'); if (h1) h1.textContent = brandHeading(b.company);
  const row = document.getElementById('wj-brand');
  const logos = safeLogos(b);
  if (!row || !logos.length) return;
  addLogo(row, logos[0], b.company);
  if (logos[1]) addLogo(row, logos[1], b.peoCompany || b.company);
  row.hidden = false;
}

export async function initJoinBrand(): Promise<void> {
  const code = orgCodeToFetch(location.search);
  const base = document.getElementById('wj-root')?.dataset.api;
  if (!code || !base) return;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 3000);
  try {
    const res = await fetch(`${base}/api/work/org?code=${encodeURIComponent(code)}`, { signal: ctl.signal });
    if (!res.ok) return;
    const brand = parseBrand(await res.json());
    if (brand) render(brand);
  } catch { /* generic wording stays */ } finally { clearTimeout(timer); }
}
