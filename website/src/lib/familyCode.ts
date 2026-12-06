// Family invite code for My4MLife at Work (/work/join?fam=CODE). Mirrored inline in
// pages/assessment.astro and pages/work/join.astro (inline scripts cannot import);
// tests/work-family-forward.test.ts keeps the copies in sync.
export const FAM_KEY = 'my4m_fam';
export const FAM_RE = /^[a-z0-9-]{4,40}$/;

export function readFamilyCode(url: URL, storage: Pick<Storage, 'getItem' | 'setItem'>): string | null {
  const v = (url.searchParams.get('fam') || '').toLowerCase();
  if (FAM_RE.test(v)) {
    try { storage.setItem(FAM_KEY, v); } catch { /* storage unavailable */ }
    return v;
  }
  try {
    const s = storage.getItem(FAM_KEY);
    return s && FAM_RE.test(s) ? s : null;
  } catch { return null; }
}
