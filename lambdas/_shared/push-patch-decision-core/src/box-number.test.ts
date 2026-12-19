import { describe, it, expect } from 'vitest';
import { boxOf, nextBox, nextBoxBase } from './box-number';

describe('box number', () => {
  it('no base = 0: refill 1 is box 2', () => {
    expect([1, 2, 8].map((n) => boxOf({}, n))).toEqual([2, 3, 9]); expect(boxOf(undefined, 1)).toBe(2);
    expect(nextBox({ refillsUsed: 0 })).toBe(2); expect(nextBox({ refillsUsed: 3 })).toBe(5);
  });
  it('granted again after 8 refills (box 9 was the last): counting goes on at 10, and on after the next grant', () => {
    const boxBase = nextBoxBase({ refillsUsed: 8 }); expect(boxBase).toBe(8);
    expect(nextBox({ boxBase, refillsUsed: 0 })).toBe(10); expect(boxOf({ boxBase }, 1)).toBe(10);
    expect(nextBoxBase({ boxBase, refillsUsed: 3 })).toBe(11); // boxes 10, 11, 12 went out
    expect(nextBox({ boxBase: 11, refillsUsed: 0 })).toBe(13);
  });
});
