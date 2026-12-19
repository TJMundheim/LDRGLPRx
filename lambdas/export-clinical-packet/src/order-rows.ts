// The order named in plain words, and the lines about a GLP the patient already has (stored on the encounter by push-patch-intake).
// The names are written out here so this lambda builds and deploys on its own; order-rows.test.ts compares them with the order flow's lists.
export const PRODUCT_NAMES: Record<string, string> = {
  'glp1-sema': 'GLP-1 · Sema (semaglutide)',
  'glp1-tirzep': 'GLP-2 · Tirzep (tirzepatide)',
  'glp1-reta': 'GLP-3 · Reta',
  'glp1-sema-tesa': 'GLP-1 · Sema (semaglutide) + Tesamorelin',
  'glp1-tirzep-tesa': 'GLP-2 · Tirzep (tirzepatide) + Tesamorelin',
  'glp1-reta-tesa': 'GLP-3 · Reta + Tesamorelin',
  'glp1-sema-super': 'Super Stack with GLP-1 · Sema (semaglutide)',
  'glp1-tirzep-super': 'Super Stack with GLP-2 · Tirzep (tirzepatide)',
  'glp1-reta-super': 'Super Stack with GLP-3 · Reta',
  'gut-brain-rx': 'Gut-Brain Rx',
  'push-patch-nad-ghk': 'Push Patch (NAD+ Restore)',
  'push-patch-bpc-nad-ghk': 'Push Patch (Repair)',
  'push-patch-kpv-nad-ghk': 'Push Patch (Calm Gut)',
  'push-patch-nad-motsc-ghk': 'Push Patch (Metabolic)',
  'push-patch-enhanced-glow': 'Push Patch (Enhanced Glow)',
  'push-patch-wolverine': 'Push Patch (Wolverine)',
  'push-patch-glutathione-ghk': 'Push Patch (Glutathione Radiance)',
};

/** A sku that is not in the list is shown as it is; undefined when the visit has no product (consults). */
export const productName = (sku: unknown): string | undefined =>
  (typeof sku !== 'string' || !sku ? undefined : Object.prototype.hasOwnProperty.call(PRODUCT_NAMES, sku) ? PRODUCT_NAMES[sku] : sku);

/** Plain text (caller escapes); empty for records that have none. */
export const orderWarnings = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((l): l is string => typeof l === 'string') : []);
