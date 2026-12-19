// Approving a GLP stack: the extra tesamorelin field, the "what you are approving" note, and one dose string for both medicines.
// The admin app builds the same string (apps/clientportal .../admin/pushPatch.ts); decide() refuses a stack without both doses.
import { blendFor } from '@my4mlife/push-patch-decision-core/blends';
import { rxProduct } from '@my4mlife/push-patch-decision-core/rx-products';
import { STACK_PATCH_SKU, stackKind, glpBaseSku, stackDose } from '@my4mlife/push-patch-decision-core/stacks';

export const GLP_MAX = 60;
export const TESA_MAX = 120; // the same limit in the browser field and here, so typed text is never cut

/** GLP doses are weekly: say so next to a medicine that may be daily. */
const weekly = (glp: string): string => (/week/i.test(glp) ? glp : `${glp} weekly`);

/** '' (= cannot be approved) when a half is missing or too long. A dose is refused, never shortened. */
export function composeStackDose(glp: string, tesa: string): string {
  const [g, t] = [glp, tesa].map((s) => s.replace(/\s+/g, ' ').trim()) as [string, string];
  return g && t && g.length <= GLP_MAX && t.length <= TESA_MAX ? stackDose(weekly(g), t) : '';
}

/** Above the dose picker. '' for a plain GLP. */
export function stackNote(sku?: string): string {
  const kind = stackKind(sku);
  if (!kind || !sku) return '';
  const items = [rxProduct(glpBaseSku(sku))?.name ?? 'GLP', 'Tesamorelin', ...(kind === 'super' ? [`${blendFor(STACK_PATCH_SKU).name} Push Patch set in boxes 1 and 2 of every 3`] : [])];
  return `<p><b>You are approving all of this:</b></p><ul style="text-align:left">${items.map((i) => `<li>${i}</li>`).join('')}</ul>` +
    '<p>One approval covers the whole stack. To approve only the GLP, decline this order (nothing is charged) and tell Dr. TJ.</p>';
}

export const tesaField = (sku?: string): string =>
  stackKind(sku) ? `<p><label>Tesamorelin dose and schedule <input type="text" name="dose_tesa" required maxlength="${TESA_MAX}"></label></p>` : '';
