/**
 * Lab values (A1C, LDL) — the one exception to the weekly-identical vitals
 * rule: entered ONCE at baseline and ONCE as the week-12 recheck, "from your
 * lab results". Stored as Adherence rows `measure-<id>-<phase>` with a numeric
 * value, same as the other measures; the latest row per phase wins.
 */
export type LabId = 'a1c' | 'ldl';
export type LabPhase = 'baseline' | 'week12';

export interface LabField { id: LabId; label: string; unit: string; min: number; max: number }

export const LAB_FIELDS: LabField[] = [
  { id: 'a1c', label: 'A1C', unit: '%', min: 3, max: 15 },
  { id: 'ldl', label: 'LDL cholesterol', unit: 'mg/dL', min: 20, max: 400 },
];

export const LAB_PHASES: Array<[LabPhase, string]> = [['baseline', 'Baseline'], ['week12', 'Week 12 recheck']];

export const labActionId = (id: LabId, phase: LabPhase): string => `measure-${id}-${phase}`;

export type LabParse = { ok: true; value: number | null } | { ok: false; error: string };

export function parseLab(id: LabId, raw: string | number | null | undefined): LabParse {
  const f = LAB_FIELDS.find(x => x.id === id)!;
  if (raw === null || raw === undefined || String(raw).trim() === '') return { ok: true, value: null };
  const v = Number(raw);
  if (!Number.isFinite(v) || v < f.min || v > f.max) {
    return { ok: false, error: `${f.label} should be between ${f.min} and ${f.max} ${f.unit}.` };
  }
  return { ok: true, value: v };
}

export interface LabRow { dateActionId: string; value?: number | null }

/** Most recent saved value for a lab phase, or null. */
export function latestLab(rows: LabRow[], id: LabId, phase: LabPhase): number | null {
  const suffix = `#${labActionId(id, phase)}`;
  let best: { d: string; v: number } | null = null;
  for (const r of rows) {
    if (!r.dateActionId.endsWith(suffix) || typeof r.value !== 'number') continue;
    const d = r.dateActionId.slice(0, 10);
    if (!best || d >= best.d) best = { d, v: r.value };
  }
  return best ? best.v : null;
}

/** The value the Brain Risk Map should use: week-12 recheck if present, else baseline. */
export function currentLab(rows: LabRow[], id: LabId): number | null {
  return latestLab(rows, id, 'week12') ?? latestLab(rows, id, 'baseline');
}
