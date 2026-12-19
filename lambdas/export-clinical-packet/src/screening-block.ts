// Human-readable sections of the clinical packet: the push-patch "Pre-payment safety screen"
// (screeningAnswers.pushPatch, written by push-patch-intake), leftover screening answers, ship-to.

type Row = [label: string, value: string];
type Answers = Record<string, boolean | undefined>;
interface PushPatchScreen {
  version?: string; at?: string; denied?: string[]; suitableArea?: boolean;
  placement?: { metalImplant?: boolean; woundOrScar?: boolean }; answers?: Answers;
}

const SAFETY: [string, string][] = [
  ['seizures', 'Epilepsy or seizures'],
  ['pacemaker', 'Pacemaker or implanted electronic device'],
  ['pregnant', 'Pregnant or could be pregnant'],
];
const WOUND: [string, string] = ['woundOrScar', 'Open wound, recent graft or scar where the patch may be worn'];
// v1 = six rows; v2 (metal implant merged into the suitable-area question) = five rows, in page order.
const QUESTIONS_V1: [string, string][] = [...SAFETY, ['metalImplant', 'Metal implant where the patch may be worn'], WOUND, ['suitableArea', 'Suitable clean, low-hair skin area available']];
const QUESTIONS_V2: [string, string][] = [...SAFETY, ['suitableArea', 'Suitable clean, low-hair skin area away from any metal implant'], WOUND];
const PLACEMENT = new Set(['metalImplant', 'woundOrScar']);

const central = (iso: string) => new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}).format(new Date(iso));

/** Answer rows (label, Yes/No) + a footer line. Empty when there is no pushPatch screening. Plain text (caller escapes). */
export function screeningRows(raw: unknown): { rows: Row[]; footer: string } {
  if (!raw || typeof raw !== 'object') return { rows: [], footer: '' };
  const s = raw as PushPatchScreen;
  if (!s.version || s.version === 'none') return { rows: [], footer: 'No pre-payment screening on this order (placed before the safety check existed).' };
  // Records stored before `answers` existed: derive from denied / placement / suitableArea.
  // `denied` = the knockout questions the patient DENIED (answered No), so a knockout is Yes only when it is NOT denied.
  const denied = s.denied ?? [];
  const a: Answers = s.answers ?? {
    ...Object.fromEntries(SAFETY.map(([k]) => [k, !denied.includes(k)])), ...s.placement, suitableArea: s.suitableArea,
  };
  const rows = (s.version === 'pp-screen-v1' ? QUESTIONS_V1 : QUESTIONS_V2).map(([k, label]): Row => [label, `${a[k] ? 'Yes' : 'No'}${PLACEMENT.has(k) && a[k] ? ' (told to choose another area)' : ''}`]);
  const when = s.at && !Number.isNaN(Date.parse(s.at)) ? `, completed ${central(s.at)}` : '';
  return { rows, footer: `Screen version ${s.version}${when}` };
}

const show = (v: unknown): string =>
  Array.isArray(v) ? v.map(show).join(', ') : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join('; ') : String(v ?? '—');

/** GLP records saved before 2026-12-19 also carry patch-lane fields for questions a GLP patient never sees (they read "seizures: true; pacemaker: true;
 *  pregnant: true"). Never print them. Only a super stack (glp1-super-screen-v1) really asks about a suitable patch area. */
const glpScreen = (v: unknown): unknown => {
  if (!v || typeof v !== 'object') return v;
  const { answers: _a, placement: _p, suitableArea, ...asked } = v as Record<string, unknown>;
  return asked['version'] === 'glp1-super-screen-v1' ? { ...asked, suitableArea } : asked;
};

/** Questions only a GLP stack asks. Their answers are already in `extraAnswers`, in words (push-patch-intake/src/stack-review.ts). */
const STACK_IDS = new Set(['cancer', 'pituitary', 'tesa-allergy', 'seizures', 'pacemaker']);

/** A GLP with `extraAnswers` (a stack, or a GLP after a declined add-on): one row per answer, then the rest without the raw copies. Any other GLP: one row, as before. */
const glpRows = (v: unknown): Row[] => {
  const g = glpScreen(v) as Record<string, unknown>;
  if (!g || !Array.isArray(g['extraAnswers'])) return [['glp1', show(g)]];
  const { extraAnswers, suitableArea: _s, denied, health, ...rest } = g;
  const { tesa: _t, patch: _p, addOnDeclined: _d, ...asked } = (health ?? {}) as Record<string, unknown>;
  const words = (extraAnswers as unknown[]).map(String).map((l): Row => { const m = /^(.+): (Yes|No)$/.exec(l); return m ? [m[1]!, m[2]!] : ['Note', l]; });
  return [...words, ['glp1', show({ ...rest, denied: Array.isArray(denied) ? denied.filter((d) => !STACK_IDS.has(String(d))) : denied, health: asked })]];
};

/** Remaining screening answers (pushPatch removed) or consents as label/value rows; empty when nothing remains.
 *  A stack consent is stored once per order under `version#encounter`; the label is the version, the encounter is in the value. */
export const answerRows = (answers: Record<string, unknown>): Row[] =>
  Object.entries(answers).flatMap(([k, v]): Row[] => (k === 'glp1' ? glpRows(v) : [[k.split('#')[0]!, show(v)]]));

/** Ship-to lines (plain text) from the encounter's shipTo; empty when absent. */
export function shipToLines(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const t = raw as Record<string, string | undefined>;
  const cityLine = [t['city'], [t['state'], t['postalCode']].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [t['name'], t['line1'], t['line2'], cityLine].filter((l): l is string => !!l);
}
