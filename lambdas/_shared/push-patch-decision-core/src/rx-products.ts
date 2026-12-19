// Non-Push-Patch prescriptions that refill through the "manual pharmacy" lane (TJ places the pharmacy order by hand).
// Patient-facing names only: never put ingredients/formulas in this catalog or in any email or log.
export interface RxProduct { name: string; intervalDays: number; fulfillment: 'manual'; lookupKeys: { recurring: string; once: string } }

export const RX_PRODUCTS: Record<string, RxProduct> = {
  'gut-brain-rx': { name: 'Gut-Brain Rx', intervalDays: 30, fulfillment: 'manual', lookupKeys: { recurring: 'gut-brain-rx-30d', once: 'gut-brain-rx-once' } },
  'glp1-sema': { name: 'GLP-1 · Sema (semaglutide)', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-sema-28d', once: 'glp1-sema-once' } },
  'glp1-tirzep': { name: 'GLP-2 · Tirzep (tirzepatide)', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-tirzep-28d', once: 'glp1-tirzep-once' } },
  'glp1-reta': { name: 'GLP-3 · Reta', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-reta-28d', once: 'glp1-reta-once' } },
  // GLP stacks. Names as in push-patch-checkout/src/stacks.ts (a test compares them); written out because infra scripts load this file in plain Node.
  'glp1-sema-tesa': { name: 'GLP-1 · Sema (semaglutide) + Tesamorelin', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-sema-tesa-28d', once: 'glp1-sema-tesa-once' } },
  'glp1-tirzep-tesa': { name: 'GLP-2 · Tirzep (tirzepatide) + Tesamorelin', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-tirzep-tesa-28d', once: 'glp1-tirzep-tesa-once' } },
  'glp1-reta-tesa': { name: 'GLP-3 · Reta + Tesamorelin', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-reta-tesa-28d', once: 'glp1-reta-tesa-once' } },
  'glp1-sema-super': { name: 'Super Stack with GLP-1 · Sema (semaglutide)', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-sema-super-28d', once: 'glp1-sema-super-once' } },
  'glp1-tirzep-super': { name: 'Super Stack with GLP-2 · Tirzep (tirzepatide)', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-tirzep-super-28d', once: 'glp1-tirzep-super-once' } },
  'glp1-reta-super': { name: 'Super Stack with GLP-3 · Reta', intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: 'glp1-reta-super-28d', once: 'glp1-reta-super-once' } },
};

export const rxProduct = (id: string | undefined): RxProduct | undefined =>
  id && Object.prototype.hasOwnProperty.call(RX_PRODUCTS, id) ? RX_PRODUCTS[id] : undefined;

/** Days between fills: the auth's own interval, 42 (six weeks) for Push Patch. */
export const refillIntervalDays = (a: { intervalDays?: number }): number => a.intervalDays ?? 42;
