/** Same shape as orgLookup / work-org.mjs: 2-32 chars of a-z, 0-9, hyphen. */
export const CODE_RE = /^[a-z0-9-]{2,32}$/;
const MAX = 32;

export function slugify(name: string): string {
  const s = name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, MAX).replace(/-+$/g, '');
  return s.length >= 2 ? s : 'company';
}

/** base, base-2, base-3 ... each trimmed so the whole code stays within 32 chars. */
export function candidates(name: string, n: number): string[] {
  const base = slugify(name);
  return Array.from({ length: n }, (_, i) => {
    if (i === 0) return base;
    const suf = `-${i + 1}`;
    return base.slice(0, MAX - suf.length).replace(/-+$/g, '') + suf;
  });
}
