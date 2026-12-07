import { describe, it, expect } from 'vitest';
import { memberStartAt } from './program.js';

describe('memberStartAt', () => {
  it('work members count from workStartedAt, falling back to createdAt', () => {
    expect(memberStartAt('work', '2026-06-01T00:00:00Z', '2026-12-07T00:00:00Z')).toBe('2026-12-07T00:00:00Z');
    expect(memberStartAt('work', '2026-06-01T00:00:00Z', null)).toBe('2026-06-01T00:00:00Z');
    expect(memberStartAt('work', null, null)).toBeNull();
  });
  it('everyone else always counts from createdAt', () => {
    expect(memberStartAt('standard', '2026-06-01T00:00:00Z', '2026-12-07T00:00:00Z')).toBe('2026-06-01T00:00:00Z');
    expect(memberStartAt(null, '2026-06-01T00:00:00Z', '2026-12-07T00:00:00Z')).toBe('2026-06-01T00:00:00Z');
  });
});
