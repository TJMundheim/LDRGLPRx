// Company code for My4MLife at Work. Mirrored inline in pages/assessment.astro
// (inline scripts cannot import); tests/org-code.test.ts keeps the two in sync.
export const ORG_KEY = 'my4m_org';
export const ORG_RE = /^[a-z0-9-]{2,32}$/;

export function readOrgCode(url: URL, storage: Pick<Storage, 'getItem' | 'setItem'>): string | null {
  let raw = url.searchParams.get('org');
  if (!raw) {
    const m = url.pathname.match(/^\/work\/([^/]+)\/?$/);
    if (m) raw = m[1];
  }
  const v = (raw || '').toLowerCase();
  if (ORG_RE.test(v)) {
    try { storage.setItem(ORG_KEY, v); } catch { /* storage unavailable */ }
    return v;
  }
  try {
    const s = storage.getItem(ORG_KEY);
    return s && ORG_RE.test(s) ? s : null;
  } catch { return null; }
}
