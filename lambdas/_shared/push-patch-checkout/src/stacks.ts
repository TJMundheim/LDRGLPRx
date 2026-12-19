// GLP stacks (TJ approved prices 2026-12-18; plan: docs/plan/glp-packages-2026-12-18.md). The ONE source for stack skus, prices and box contents.
// Pure, import-free and Node-strippable: also used by push-patch-decision-core (relative re-export) and infra/scripts.
// "tesa" = any GLP + tesamorelin. "super" = any GLP + tesamorelin + a Metabolic Push Patch set in boxes 1 and 2 of every 3.
export type StackKind = 'tesa' | 'super';
export const STACK_SKUS = ['glp1-sema-tesa', 'glp1-tirzep-tesa', 'glp1-reta-tesa', 'glp1-sema-super', 'glp1-tirzep-super', 'glp1-reta-super'] as const;

/** Full retail, one month and every 28 days. */
export const STACK_LIST_CENTS: Record<string, number> = {
  'glp1-sema-tesa': 59900, 'glp1-tirzep-tesa': 64900, 'glp1-reta-tesa': 69500,
  'glp1-sema-super': 104900, 'glp1-tirzep-super': 109900, 'glp1-reta-super': 114900,
};
/** The one discount: auto-ship (every order) OR an ambassador's customer (one-month order). Never both, never a code. */
export const STACK_OFF_CENTS: Record<StackKind, number> = { tesa: 7500, super: 10000 };
export const STACK_NAMES: Record<string, string> = {
  'glp1-sema-tesa': 'GLP-1 · Sema (semaglutide) + Tesamorelin',
  'glp1-tirzep-tesa': 'GLP-2 · Tirzep (tirzepatide) + Tesamorelin',
  'glp1-reta-tesa': 'GLP-3 · Reta + Tesamorelin',
  'glp1-sema-super': 'Super Stack with GLP-1 · Sema (semaglutide)',
  'glp1-tirzep-super': 'Super Stack with GLP-2 · Tirzep (tirzepatide)',
  'glp1-reta-super': 'Super Stack with GLP-3 · Reta',
};
/** The patch set in a super stack. */
export const STACK_PATCH_SKU = 'push-patch-nad-motsc-ghk';
export const STACK_SCREEN_VERSIONS: Record<StackKind, string> = { tesa: 'glp1-tesa-screen-v1', super: 'glp1-super-screen-v1' };
/** What the patient signs (stackConsent in website/src/data/glpStacks.ts). New wording = new version; glp1-contract.test.ts in push-patch-intake pins each text. */
export const STACK_CONSENT_VERSIONS: Record<StackKind, string> = { tesa: 'consent-telehealth-glp1-tesa-v1', super: 'consent-telehealth-glp1-super-v1' };
export const stackConsentVersion = (kind: StackKind): string => STACK_CONSENT_VERSIONS[kind];

/** null for a plain GLP, a patch or anything unknown. */
export const stackKind = (sku: string | undefined): StackKind | null =>
  !sku || !(STACK_SKUS as readonly string[]).includes(sku) ? null : sku.endsWith('-super') ? 'super' : 'tesa';
/** 'glp1-sema-super' -> 'glp1-sema'. Any other sku is returned unchanged. */
export const glpBaseSku = (sku: string): string => (stackKind(sku) ? sku.replace(/-(tesa|super)$/, '') : sku);

/** Box 1 = the first order, box n = refill n-1. A patch set lasts 6 weeks, so 2 sets cover 3 four-week boxes: boxes 1, 2, 4, 5, 7, 8... */
export const boxHasPatch = (sku: string | undefined, box: number): boolean => stackKind(sku) === 'super' && Number.isInteger(box) && box >= 1 && (box - 1) % 3 < 2;

/** Both doses travel in the one existing `dose` string (approval form, admin app, pharmacy emails, refills). */
export const stackDose = (glp: string, tesa: string): string => `${glp.trim()} + tesamorelin ${tesa.trim()}`;
/** A stack can only be approved with both doses. Always true for a plain GLP. */
export const stackDoseOk = (sku: string | undefined, dose: string | undefined): boolean => !stackKind(sku) || /^\S.* \+ tesamorelin \S/.test(dose ?? '');
