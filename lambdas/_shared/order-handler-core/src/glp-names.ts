// How the order-received email names a GLP-lane order. Plain GLPs: the medicine. Stacks: the stack name.
import { STACK_NAMES, stackKind } from '@my4mlife/push-patch-decision-core/stacks';

const GLP1_NAMES: Record<string, string> = { 'glp1-sema': 'semaglutide', 'glp1-tirzep': 'tirzepatide', 'glp1-reta': 'GLP-3 · Reta' };
/** 'GLP stack' or 'GLP-1'. */
export const glpWord = (sku: string): string => (stackKind(sku) ? 'GLP stack' : 'GLP-1');
export const glpOrderText = (sku: string): string => {
  const name = STACK_NAMES[sku] ?? GLP1_NAMES[sku];
  return `your 1 month ${glpWord(sku)} order${name ? ` (${name})` : ''}`;
};
