import { describe, it, expect } from 'vitest';
import { resolveOrg, ORGS } from './orgs';

describe('resolveOrg', () => {
  it('resolves a registered code (lowercased)', () => {
    expect(resolveOrg('Test-Co')).toEqual({ orgCode: 'test-co', company: 'Test Company', peoId: 'test-peo' });
  });
  it('resolves the beta company placeholder (TJ 2026-12-05: Matt Loman, CEO)', () => {
    expect(resolveOrg('loman')).toEqual({ orgCode: 'loman', company: 'Matt Loman', peoId: 'loman' });
  });
  it('returns null for unknown, malformed or non-string input', () => {
    for (const v of ['nope-co', '', 'x', 'a b', '../x', 'a'.repeat(33), undefined, null, 5, {}]) expect(resolveOrg(v)).toBeNull();
  });
  it('does not resolve inherited object keys', () => {
    expect(resolveOrg('constructor')).toBeNull();
    expect(Object.keys(ORGS)).toContain('test-co');
  });
});
