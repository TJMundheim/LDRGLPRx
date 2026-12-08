import { ORGS } from '../../audit-complete/src/orgs';

export type Item = Record<string, unknown> | undefined;
export type Get = (code: string) => Promise<Item>;
export type Result = { status: 200 | 400 | 404 | 503; body: Record<string, string> };

// Beta placeholder (TJ 2026-12-05): no public branding until the real company name is set in orgs.ts; then remove it here.
const PLACEHOLDER_CODES = new Set(['loman']);
const CODE_RE = /^[a-z0-9-]{2,32}$/;
const LOGO_RE = /^https:\/\/[^\s"'<>]+$/;
const LOGO_HOSTS = new Set(['www.my4mlife.com', 'my4mlife.com']);
const name = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : undefined);
const logo = (v: unknown) => {
  if (typeof v !== 'string' || v.length > 300 || !LOGO_RE.test(v)) return undefined;
  try {
    const u = new URL(v);
    // Own site only: employees' browsers never call a third-party host.
    const ok = u.protocol === 'https:' && !u.username && !u.password && !u.port && LOGO_HOSTS.has(u.hostname);
    return ok ? v : undefined;
  } catch { return undefined; }
};

/** Public, read-only: returns ONLY company, logoUrl, peoCompany, peoLogoUrl. Never any other stored field. */
export async function lookup(code: string, get: Get): Promise<Result> {
  if (!CODE_RE.test(code)) return { status: 400, body: {} };
  try {
    const item = await get(code);
    if (item?.active === false) return { status: 404, body: {} };
    // Same rule as audit-complete orgLookup: an item with no company (e.g. reward config) does not shadow ORGS.
    let company = name(item?.company);
    if (!company && !PLACEHOLDER_CODES.has(code) && Object.prototype.hasOwnProperty.call(ORGS, code)) company = name(ORGS[code].company);
    if (!company) return { status: 404, body: {} };
    const body: Record<string, string> = { company };
    const l = logo(item?.logoUrl);
    if (l) body.logoUrl = l;
    const peoId = item?.peoId;
    if (typeof peoId === 'string' && peoId !== code && CODE_RE.test(peoId)) {
      const p = await get(peoId);
      const pc = p?.active === false ? undefined : name(p?.company);
      if (pc) {
        body.peoCompany = pc;
        const pl = logo(p?.logoUrl);
        if (pl) body.peoLogoUrl = pl;
      }
    }
    return { status: 200, body };
  } catch {
    console.error('[work-org-public] lookup failed');
    return { status: 503, body: {} };
  }
}
