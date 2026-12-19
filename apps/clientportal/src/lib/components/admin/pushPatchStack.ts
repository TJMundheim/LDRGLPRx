// GLP stacks in the admin panel. A copy of lambdas/_shared/push-patch-checkout/src/stacks.ts (names, kinds) and
// lambdas/push-patch-decision/src/stack-dose.ts (dose string, limits); pushPatchStack.test.ts compares them.
export const GLP_MAX = 60;
export const TESA_MAX = 120;

export const STACK_NAMES: Record<string, string> = {
  'glp1-sema-tesa': 'GLP-1 · Sema (semaglutide) + Tesamorelin',
  'glp1-tirzep-tesa': 'GLP-2 · Tirzep (tirzepatide) + Tesamorelin',
  'glp1-reta-tesa': 'GLP-3 · Reta + Tesamorelin',
  'glp1-sema-super': 'Super Stack with GLP-1 · Sema (semaglutide)',
  'glp1-tirzep-super': 'Super Stack with GLP-2 · Tirzep (tirzepatide)',
  'glp1-reta-super': 'Super Stack with GLP-3 · Reta',
};
export const stackKind = (sku?: string | null): 'tesa' | 'super' | null =>
  !sku || !Object.hasOwn(STACK_NAMES, sku) ? null : sku.endsWith('-super') ? 'super' : 'tesa';
/** A stack uses its GLP's dose list: 'glp1-sema-super' -> 'glp1-sema'. */
export const glpBaseSku = (sku: string): string => (stackKind(sku) ? sku.replace(/-(tesa|super)$/, '') : sku);

/** '' (= cannot be approved) when a half is missing or too long. A dose is refused, never shortened. */
export function composeStackDose(glp: string, tesa: string): string {
  const g = glp.replace(/\s+/g, ' ').trim(), t = tesa.replace(/\s+/g, ' ').trim();
  return g && t && g.length <= GLP_MAX && t.length <= TESA_MAX ? `${/week/i.test(g) ? g : `${g} weekly`} + tesamorelin ${t}` : '';
}

export const STACK_DECLINE = 'Decline the whole stack? Nothing is charged, and the patient is told so.';
export const stackApproveNote = (sku?: string | null): string =>
  `You are approving the whole stack: the GLP, ${stackKind(sku) === 'super' ? 'Tesamorelin, and a Metabolic Push Patch set in boxes 1 and 2 of every 3' : 'and Tesamorelin'}. To approve only the GLP, decline (nothing is charged) and tell Dr. TJ.`;
