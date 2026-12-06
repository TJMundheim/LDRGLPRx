import { CODE_RE } from './slug';

export type Signup = {
  kind: 'employer' | 'peo'; company: string; name: string; email: string;
  headcount?: number; peoId?: string; logoUrl?: string;
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v: unknown, max: number) => (typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max && !/[\u0000-\u001f]/.test(v) ? v.trim() : null);

/** Returns a Signup, or a short error string. */
export function validate(b: any): Signup | string {
  if (b.kind !== 'employer' && b.kind !== 'peo') return 'Please choose employer or PEO.';
  const company = clean(b.company, 80); if (!company) return 'Please enter your company name (up to 80 characters).';
  const name = clean(b.name, 80); if (!name) return 'Please enter your name.';
  const email = clean(b.email, 120)?.toLowerCase(); if (!email || !EMAIL_RE.test(email)) return 'Please enter a valid work email.';
  if (b.consent !== true) return 'Please tick the consent box.';
  const out: Signup = { kind: b.kind, company, name, email };
  if (b.headcount !== undefined && b.headcount !== null && b.headcount !== '') {
    const n = Number(b.headcount);
    if (!Number.isInteger(n) || n < 1 || n > 10_000_000) return 'Number of employees must be a whole number.';
    out.headcount = n;
  }
  if (b.peoId !== undefined && b.peoId !== null && b.peoId !== '') {
    const p = typeof b.peoId === 'string' ? b.peoId.trim().toLowerCase() : '';
    if (!CODE_RE.test(p)) return 'That partner link is not valid.';
    out.peoId = p;
  }
  if (b.logoUrl !== undefined && b.logoUrl !== null && b.logoUrl !== '') {
    const u = clean(b.logoUrl, 300);
    if (!u || !/^https:\/\/[^\s"'<>]+$/.test(u)) return 'The logo link must be an https address.';
    out.logoUrl = u;
  }
  return out;
}
