// The GLP stack parts of the physician hand-off: what each box holds, the extra health answers in plain words, what approving means,
// and the stored screening record (which is what the clinical packet prints). PHI: never use these in Stripe metadata, logs or alerts.
import { GLP1_PRODUCT_NAMES, glpBaseSku, stackKind } from '@my4mlife/push-patch-checkout';
import type { Glp1Health } from './validate-glp1';
import type { ScreeningAnswers, StoredScreening } from './screening';

const yn = (b: boolean) => (b ? 'Yes' : 'No');

/** The extra health answers of a stack, one line each, in the order form's words (website/src/data/glpStacks.ts); empty for a plain GLP. `area` is asked for a super stack only. */
export const stackAnswers = (h: Glp1Health, area?: boolean): string[] => [
  ...(h.tesa ? [
    `Diabetes, prediabetes, high blood sugar or diabetic eye disease: ${yn(h.tesa.sugarOrRetinopathy)}`,
    `Uses growth hormone or a peptide that raises it: ${yn(h.tesa.ghUse)}`,
    `Has had cancer in the past: ${yn(h.tesa.pastCancer)}`,
  ] : []),
  ...(h.patch ? [`Has a suitable skin area: ${yn(area === true)}`, `Open wound, recent graft or scar where the patch may be worn: ${yn(h.patch.woundOrScar)}`] : []),
];

/** Questions that rule out only the tesamorelin add-on (ids and meaning: STACK_QUESTIONS.tesa in website/src/data/glpStacks.ts). */
export const ADD_ON_QUESTIONS: Record<string, string> = {
  cancer: 'cancer now, or still being treated for it',
  pituitary: 'ever a pituitary problem, a pituitary tumor or surgery, radiation to the head, or a serious head injury',
  'tesa-allergy': 'an allergy to tesamorelin or mannitol',
};
const PATCH_QUESTIONS: Record<string, string> = { seizures: 'epilepsy or a history of seizures', pacemaker: 'a pacemaker or any other implanted electronic device' };
/** The questions only a stack asks, by id. The GLP questions keep their ids, as in a plain GLP email. */
export const STACK_ONLY_QUESTIONS: Record<string, string> = { ...ADD_ON_QUESTIONS, ...PATCH_QUESTIONS };
export const deniedText = (denied: string[]): string => denied.filter(Boolean).map((id) => STACK_ONLY_QUESTIONS[id] ?? id).join('; ') || 'none';
/** For the packet: the same questions as "An allergy to tesamorelin or mannitol: No". `denied` = answered No. */
const deniedAnswers = (denied: string[]): string[] => denied.filter((id) => STACK_ONLY_QUESTIONS[id]).map((id) => `${STACK_ONLY_QUESTIONS[id]!.replace(/^./, (c) => c.toUpperCase())}: No`);
/** A plain GLP whose patient tried the add-on, answered Yes to these and went on with the GLP alone. Empty for every other order. */
export const addOnDeclinedLine = (h: Glp1Health): string => (h.addOnDeclined?.length
  ? `Answered YES when asked about: ${h.addOnDeclined.map((id) => ADD_ON_QUESTIONS[id] ?? id).join('; ')}. The patient tried to add tesamorelin, was told it is not a fit, and continued with the GLP alone.` : '');

/** Box contents (the rule itself is boxHasPatch in stacks.ts); empty for a plain GLP. */
export const stackBoxLines = (sku: string): string[] => {
  const kind = stackKind(sku);
  if (!kind) return [];
  return [
    `In every box (4 weeks): ${GLP1_PRODUCT_NAMES[glpBaseSku(sku)]} and tesamorelin`,
    ...(kind === 'super' ? ['Metabolic Push Patch set: in boxes 1 and 2 of every 3 (two sets cover 12 weeks)'] : []),
  ];
};

export const STACK_APPROVE_NOTE = 'Approving covers the whole stack: everything listed above, with a dose for the GLP and a dose for tesamorelin. '
  + 'To approve only the GLP: decline this order, nothing is charged, and tell Dr. TJ so the patient can reorder the GLP alone.';

/** screeningAnswers.glp1 for a stack. Leaves out the patch-lane `answers`/`placement` that parseScreening fills in for questions this patient never saw. */
export const stackScreening = (s: StoredScreening, health: Glp1Health) => (s.version === 'none' ? { ...s, health, extraAnswers: stackAnswers(health) } : {
  version: s.version, at: (s as ScreeningAnswers).at, denied: (s as ScreeningAnswers).denied,
  ...(health.patch ? { suitableArea: (s as ScreeningAnswers).suitableArea } : {}),
  health, extraAnswers: [...stackAnswers(health, (s as ScreeningAnswers).suitableArea), ...deniedAnswers((s as ScreeningAnswers).denied)],
});

/** screeningAnswers.glp1 for a plain GLP: only what was asked. (Until 2026-12-19 the patch-lane answers were stored too and read as Yes in the packet.) */
export const plainGlpScreening = (s: StoredScreening, health: Glp1Health) => {
  const line = addOnDeclinedLine(health), rest = { health, ...(line ? { extraAnswers: [line] } : {}) };
  return s.version === 'none' ? { ...s, ...rest } : { version: s.version, at: (s as ScreeningAnswers).at, denied: (s as ScreeningAnswers).denied, ...rest };
};
