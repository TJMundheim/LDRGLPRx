import { factorLabel } from './factorLabels.js';

export interface FocusPill { label: string; hot: boolean; status: string; ranked?: boolean }

/** Parse an AWSJSON value that may be a string, a double-encoded string, or already parsed. */
export function parseAwsJson(raw: unknown): unknown {
  let v = raw;
  for (let i = 0; i < 2 && typeof v === 'string'; i++) v = JSON.parse(v);
  return v;
}

/** The stored assessment top 3 (same order as the results email), else the three highest scores. */
export function focusPills(scores: Record<string, number> | null, top3Raw: unknown): FocusPill[] {
  let rows: Array<{ id: string; label?: string; score?: number }> = [];
  try {
    const arr = parseAwsJson(top3Raw);
    if (Array.isArray(arr)) {
      rows = arr
        .map((x: any) => (typeof x === 'string' ? { id: x } : { id: String(x?.id ?? ''), label: x?.label, score: x?.score }))
        .filter(r => r.id)
        .slice(0, 3);
    }
  } catch { /* fall back below */ }
  if (rows.length) {
    return rows.map((r, i) => {
      const v = Number(scores?.[r.id] ?? r.score ?? 0);
      return { label: factorLabel(r.id) !== r.id.replace(/-/g, ' ') ? factorLabel(r.id) : (r.label || factorLabel(r.id)), hot: false, ranked: true, status: `#${i + 1} priority` };
    });
  }
  if (!scores) return [];
  return Object.entries(scores)
    .filter(([k]) => k !== 'already-diagnosed')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => ({
      label: factorLabel(k),
      hot: v >= 3,
      status: v >= 3 ? 'highest priority' : v >= 2 ? 'working on it' : 'on track',
    }));
}
