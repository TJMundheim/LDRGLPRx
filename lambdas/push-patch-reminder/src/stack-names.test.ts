import { describe, it, expect } from 'vitest';
import { compose } from './email';
import { compose as abandoned } from './abandoned-email';
import { composeRefundReminder } from './refund-email';

describe('reminder emails', () => {
  // Taken before GLP stacks were added (2026-12-18). Do not update the snapshot to make it pass.
  it('plain GLP and patch emails are byte-identical to the ones before stacks', () => {
    const skus = ['glp1-sema', 'glp1-tirzep', 'glp1-reta', 'push-patch-nad-motsc-ghk', undefined];
    expect([
      ...skus.flatMap((skuId) => ([0, 1] as const).map((n) => compose('cs_1', n, { skuId }))), compose('cs_1', 0, { lane: 'glp1' }),
      ...skus.map((s) => abandoned('Jane', s)),
      ...['encounter#g1-cs_1', 'encounter#pp-cs_1'].map((sk) => composeRefundReminder({ contactId: 'c', sk, declinedAt: '2026-12-01', refundDueBy: '2026-12-15' }, 'J. Doe')),
    ]).toMatchSnapshot();
  });
});

describe('GLP stacks in reminder emails', () => {
  it.each([['glp1-sema-tesa', 'GLP-1 · Sema + Tesamorelin'], ['glp1-tirzep-super', 'Super Stack with GLP-2 · Tirzep'], ['glp1-reta-super', 'Super Stack with GLP-3 · Reta']])('%s is named', (skuId, name) => {
    for (const n of [0, 1] as const) { const m = compose('cs_1', n, { lane: 'glp1', skuId }); expect(m.subject).toContain(`your ${name} order`.slice(5)); expect(m.html).toContain(`${name} order`); expect(m.html).not.toMatch(/retatrutide|genesis/i); }
  });
  it('abandoned: a super stack goes back to its own page, a tesamorelin stack to the GLP page; no product named', () => {
    const s = abandoned('Jane', 'glp1-sema-super'), t = abandoned('Jane', 'glp1-sema-tesa'), plain = abandoned('Jane', 'glp1-sema');
    expect(s.html).toContain('https://my4mlife.com/go/glp-super?utm_source=email&utm_medium=lifecycle&utm_campaign=glp1-abandoned'); expect(s.html).not.toContain('/go/glp-1'); expect(s.subject).toBe(plain.subject);
    expect(t).toEqual(plain); for (const m of [s, t]) expect(m.html).not.toMatch(/tesamorelin|sema/i);
  });
  it('refund-due note to TJ says GLP stack', () => { expect(composeRefundReminder({ contactId: 'c', sk: 'encounter#g1-cs_1', sku: 'glp1-sema-super' }, 'J. Doe')).toContain('A declined GLP stack order'); });
});
