// Reorder page lines for a GLP stack: what the next box holds (super stack only) and the compounded note. Empty for anything else.
import { nextBox } from '@my4mlife/push-patch-decision-core/box-number';
import { boxHasPatch, glpBaseSku, GLP1_PRODUCT_NAMES, stackKind } from '@my4mlife/push-patch-checkout';

export function stackLines(product: string | undefined, auth: { refillsUsed: number; boxBase?: number }): string[] {
  const kind = stackKind(product);
  if (!product || !kind) return [];
  const glp = GLP1_PRODUCT_NAMES[glpBaseSku(product)];
  const next = kind !== 'super' ? [] : [boxHasPatch(product, nextBox(auth))
    ? `Your next box: ${glp}, tesamorelin and a Metabolic Push Patch set.`
    : `Your next box: ${glp} and tesamorelin. No patch set in this box: two sets cover 12 weeks.`];
  return [...next, 'These medicines are compounded, not FDA-approved.'];
}
