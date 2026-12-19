// What a "something failed" alert says about a stack: enough to place the box by hand, nothing guessed.
import { describe, it, expect } from 'vitest';
import { whatToPlace } from './stack-alert';
const DOSE = '0.5 mg weekly + tesamorelin 2 mg nightly';

describe('whatToPlace', () => {
  it('super stack box with a patch set', () => {
    expect(whatToPlace({ sku: 'glp1-sema-super', box: 4, dose: DOSE })).toBe(`What belongs to this order:\nProduct: Super Stack with GLP-1 · Sema (semaglutide)\nBox 4 contents:\n- GLP-1 · Sema (semaglutide)\n- Tesamorelin\n` +
      `- Metabolic Push Patch set: may not have been sent. Check your copy of the Genesis email before placing it\nDose on file: ${DOSE}`);
  });
  it('boxes without a patch set say so', () => {
    expect(whatToPlace({ sku: 'glp1-sema-super', box: 3, dose: DOSE })).toContain('- No patch set in this box'); expect(whatToPlace({ sku: 'glp1-sema-super', box: 3, dose: DOSE })).not.toContain('Genesis');
    const t = whatToPlace({ sku: 'glp1-reta-tesa', box: 1, dose: DOSE }); expect(t).toContain('- GLP-3 · Reta\n- Tesamorelin\n- No patch set in this box'); expect(t).not.toContain('Genesis');
  });
  it('box not known: says so, says how to find it, never guesses', () => {
    const t = whatToPlace({ sku: 'glp1-sema-super' });
    expect(t).toContain('Box number: not known'); expect(t).toContain('newest "Box N contents" email'); expect(t).toContain('Patch set: depends on the box number'); expect(t).toContain('Dose on file: none found');
    expect(t).not.toMatch(/Box \d/);
    expect(whatToPlace({ sku: 'glp1-sema-tesa' })).toContain('- No patch set in this box');
  });
  it('anything but a stack: nothing', () => { for (const sku of ['glp1-sema', 'push-patch-glow', 'gut-brain-rx', '']) expect(whatToPlace({ sku, box: 1, dose: 'x' })).toBe(''); });
});
