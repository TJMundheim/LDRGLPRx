// GLP stacks: catalog, dose gate, ambassador pay and sale rows agree with the one source (push-patch-checkout/src/stacks.ts).
import { describe, it, expect, vi } from 'vitest';
import { STACK_SKUS, STACK_NAMES, STACK_PATCH_SKU, stackKind, stackDose, boxHasPatch } from './stacks';
import * as core from './index';
import { rxProduct, RX_PRODUCTS } from './rx-products';
import { blendFor } from './blends';
import { QTY_FIELD } from './genesis-form';
import { buildRefillAuth } from './refill-auth';
import { doseProblem } from './dose-gate';
import { commissionUSD, isStackSku, boxHasPatchSet, laneOfSku } from './partner-credit';
import { recordSale } from './record-sale';

describe('catalog', () => {
  it.each([...STACK_SKUS])('%s: 28-day manual product named as in stacks.ts', (id) => {
    expect(RX_PRODUCTS[id]).toEqual({ name: STACK_NAMES[id], intervalDays: 28, fulfillment: 'manual', lookupKeys: { recurring: `${id}-28d`, once: `${id}-once` } });
    expect(buildRefillAuth({ refills: 8, sku: id, product: id, authorizedBy: 'x', now: new Date() })).toMatchObject({ sku: id, product: id, fulfillment: 'manual', intervalDays: 28 });
  });
  it('every stack in the catalog is a real stack sku, and the rules are exported from the package', () => {
    expect(Object.keys(RX_PRODUCTS).filter((k) => /-(tesa|super)$/.test(k)).sort()).toEqual([...STACK_SKUS].sort());
    expect(core.stackKind('glp1-sema-super')).toBe('super'); expect(core.boxHasPatch('glp1-sema-super', 2)).toBe(true);
  });
  it('the patch in a super stack is a blend the order form knows', () => {
    expect(blendFor(STACK_PATCH_SKU).name).toBe('Metabolic'); expect(QTY_FIELD[STACK_PATCH_SKU]).toBeTruthy();
  });
  it('never a forbidden name', () => { for (const id of STACK_SKUS) expect(rxProduct(id)!.name).not.toMatch(/retatrutide|genesis/i); });
});

describe('dose gate', () => {
  it('plain GLP: any dose, with the message it always had', () => {
    expect(doseProblem('glp1-sema', '0.5 mg')).toBeUndefined();
    for (const d of [undefined, '']) expect(doseProblem('glp1-sema', d)).toBe('A dose is required to approve a GLP-1 order.');
  });
  it.each([...STACK_SKUS])('%s needs both doses', (sku) => {
    for (const d of [undefined, '', '0.5 mg', '+ tesamorelin 1 mg', '0.5 mg + tesamorelin ']) expect(doseProblem(sku, d)).toMatch(/both/i);
    expect(doseProblem(sku, stackDose('0.5 mg weekly', '2 mg nightly'))).toBeUndefined();
  });
});

const AMB = { partner: 'true', type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50', commissionTesa: '25', email: 'amb@x.com' };
const pay = (sku: string, boxNumber?: number, o: any = {}) => commissionUSD({ meta: AMB, active: true, lane: laneOfSku(sku), refill: (boxNumber ?? 1) > 1, buyerEmail: 'p@x.com', sku, boxNumber, ...o });

describe('ambassador pay', () => {
  it('its own sku and box checks match stacks.ts', () => {
    for (const s of [...STACK_SKUS, 'glp1-sema', 'glp1-reta', 'glp1-x-tesa', STACK_PATCH_SKU, 'gut-brain-rx', '', undefined]) {
      expect(isStackSku(s), String(s)).toBe(stackKind(s) !== null);
      for (let b = 0; b <= 12; b++) expect(boxHasPatchSet(s, b), `${s} ${b}`).toBe(boxHasPatch(s, b));
    }
  });
  it('tesamorelin stack: $75 on every box', () => { for (const s of ['glp1-sema-tesa', 'glp1-tirzep-tesa', 'glp1-reta-tesa']) expect([1, 2, 3, 4, 5, 6].map((b) => pay(s, b))).toEqual([75, 75, 75, 75, 75, 75]); });
  it('super stack: $175 when the box has a patch set, $75 when it has none', () => { for (const s of ['glp1-sema-super', 'glp1-tirzep-super', 'glp1-reta-super']) expect([1, 2, 3, 4, 5, 6].map((b) => pay(s, b))).toEqual([175, 175, 75, 175, 175, 75]); });
  it('a code without commissionTesa earns no tesamorelin part', () => {
    const { commissionTesa, ...meta } = AMB;
    expect(pay('glp1-sema-tesa', 1, { meta })).toBe(50); expect(pay('glp1-sema-super', 1, { meta })).toBe(150);
  });
  it('a first order with no stored box is box 1; a refill with no stored box never guesses a patch', () => { expect(pay('glp1-sema-super')).toBe(175); expect(pay('glp1-sema-super', undefined, { refill: true })).toBe(75); });
  it('own order $0; a refill needs an active code; a first order does not', () => {
    expect(pay('glp1-sema-super', 1, { buyerEmail: 'AMB@x.com' })).toBe(0);
    expect(pay('glp1-sema-super', 2, { active: false })).toBe(0); expect(pay('glp1-sema-super', 1, { active: false })).toBe(175);
  });
  it('only ambassadors earn on stacks', () => {
    for (const meta of [{ partner: 'true', commission: '200' }, { partner: 'true', commission: '200', commissionGlp1: '40', commissionTesa: '20' }]) for (const s of STACK_SKUS) expect(pay(s, 1, { meta })).toBe(0);
  });
  it('plain GLP and patch pay is unchanged', () => { expect(pay('glp1-sema', 1)).toBe(50); expect(pay('push-patch-wolverine', 1)).toBe(100); expect(pay('gut-brain-rx', 1)).toBe(0); });
});

describe('recordSale on a stack', () => {
  const sale = async (skuId: string) => {
    const puts: any[] = [];
    const ddb = { send: vi.fn(async (c: any) => { if (c.constructor.name === 'PutCommand') puts.push(c.input); return {}; }) };
    const stripe = { promotionCodes: { list: async () => ({ data: [{ code: 'AMB1', active: true, metadata: AMB }] }) } };
    await recordSale({ enc: { stripeMode: 'test', quote: { lane: 'glp1', skuId, partnerRef: 'AMB1', listCents: 104900, amountCents: 94900 } }, contactId: 'c', encounterId: 'e', email: 'p@x.com', charge: { amountCents: 94900, invoiceId: 'in_1' }, deps: { ddb, stripe, upsert: async () => {} } });
    return puts.find((p) => p.TableName === 'Orders').Item;
  };
  it('stores box 1 and the stack credit', async () => {
    expect(await sale('glp1-sema-super')).toMatchObject({ skuId: 'glp1-sema-super', boxNumber: 1, partnerCode: 'AMB1', partnerCommissionUSD: 175 });
    expect(await sale('glp1-sema-tesa')).toMatchObject({ boxNumber: 1, partnerCommissionUSD: 75 });
  });
  it('a plain GLP row carries no box number', async () => { const o = await sale('glp1-sema'); expect(o).not.toHaveProperty('boxNumber'); expect(o.partnerCommissionUSD).toBe(50); });
});
