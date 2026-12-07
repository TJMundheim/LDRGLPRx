import { describe, it, expect } from 'vitest';
import { greeting } from './greeting.js';

const at = (h: number) => new Date(2026, 11, 6, h, 0, 0);
describe('greeting', () => {
  it('follows local time of day', () => {
    expect(greeting(at(5))).toBe('Good morning');
    expect(greeting(at(11))).toBe('Good morning');
    expect(greeting(at(12))).toBe('Good afternoon');
    expect(greeting(at(16))).toBe('Good afternoon');
    expect(greeting(at(17))).toBe('Good evening');
    expect(greeting(at(23))).toBe('Good evening');
    expect(greeting(at(2))).toBe('Good evening');
  });
});
