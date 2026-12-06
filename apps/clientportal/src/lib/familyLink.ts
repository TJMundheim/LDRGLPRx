/** Spouse/partner invite link: GET /api/work/family-link (same API and bearer token as workChallenge.ts). Failure resolves to null. */
export const FAMILY_LINK_PATH = '/api/work/family-link';
export const FAMILY_API_BASE =
  (import.meta.env.VITE_LEAD_CAPTURE_API_URL as string | undefined) ??
  'https://v9svm8ds74.execute-api.us-east-2.amazonaws.com';
/** The parent joins the regular free program, never the company's. */
export const PARENT_LINK = 'https://www.my4mlife.com/assessment?src=work-parent';

export async function fetchFamilyLink(o: {
  kind: 'spouse' | 'parent'; apiBase?: string; getToken: () => string | null; fetchImpl?: typeof fetch;
}): Promise<string | null> {
  const token = o.getToken();
  if (!token || !o.apiBase) return null;
  try {
    const f = o.fetchImpl ?? fetch;
    const res = await f(`${o.apiBase.replace(/\/+$/, '')}${FAMILY_LINK_PATH}?kind=${o.kind}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const url = ((await res.json()) as { url?: unknown }).url;
    return typeof url === 'string' && url.startsWith('https://') ? url : null;
  } catch {
    return null;
  }
}

/** Copies text; false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
