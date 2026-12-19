import { describe, it, expect } from 'vitest';
import { composeOrderReceived } from './order-received-email.js';

describe('order-received email', () => {
  // Taken before GLP stacks were added (2026-12-18). Do not update the snapshot to make it pass.
  it('plain GLP and patch emails are byte-identical to the ones before stacks', () => {
    const out = ['glp1-sema', 'glp1-tirzep', 'glp1-reta', 'glp1-unknown', 'push-patch-nad-motsc-ghk', undefined]
      .flatMap((sku) => (['receipt', 'finish-form'] as const).map((k) => composeOrderReceived('cs_1', 'Jane', k, sku)));
    expect(out).toMatchSnapshot();
  });
});

describe('order-received email for GLP stacks', () => {
  it.each([['glp1-sema-tesa', 'GLP-1 · Sema (semaglutide) + Tesamorelin'], ['glp1-reta-super', 'Super Stack with GLP-3 · Reta']])('%s is named as a stack', (sku, name) => {
    const r = composeOrderReceived('cs_1', 'Jane', 'receipt', sku), f = composeOrderReceived('cs_1', 'Jane', 'finish-form', sku);
    expect(r.subject).toBe('Your GLP stack order is in'); expect(f.subject).toBe('Your GLP stack order is in — one 2-minute step left');
    for (const m of [r, f]) { expect(m.html).toContain(`your 1 month GLP stack order (${name})`); expect(m.html).not.toMatch(/retatrutide|genesis/i); }
  });
});
