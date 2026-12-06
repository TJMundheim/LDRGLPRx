import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resolveOrgDynamic, loadOrgRegistry, configureOrgLookup, ORG_CACHE_MS, type OrgSource } from './orgLookup';

const items: Record<string, any> = {};
let t = 0;
const get = vi.fn(async (c: string) => items[c]);
const scan = vi.fn(async () => Object.values(items));
const src: OrgSource = { get, scan };

beforeEach(() => {
  for (const k of Object.keys(items)) delete items[k];
  get.mockClear(); scan.mockClear(); t = 1000;
  configureOrgLookup(src, () => t);
});

describe('resolveOrgDynamic', () => {
  it('resolves a WorkOrg record not in ORGS', async () => {
    items.acme = { orgCode: 'acme', company: 'Acme Co', peoId: 'pay-peo', active: true };
    expect(await resolveOrgDynamic(' ACME ')).toEqual({ orgCode: 'acme', company: 'Acme Co', peoId: 'pay-peo' });
  });
  it('defaults peoId to the code', async () => {
    items.solo = { orgCode: 'solo', company: 'Solo Inc' };
    expect(await resolveOrgDynamic('solo')).toEqual({ orgCode: 'solo', company: 'Solo Inc', peoId: 'solo' });
  });
  it('falls back to ORGS (loman, test-co) when WorkOrg has nothing', async () => {
    expect(await resolveOrgDynamic('loman')).toEqual({ orgCode: 'loman', company: 'Matt Loman', peoId: 'loman' });
  });
  it('a reward-config-only item (no company) does not shadow ORGS', async () => {
    items.loman = { orgCode: 'loman', reward: { active: true } };
    expect((await resolveOrgDynamic('loman'))?.company).toBe('Matt Loman');
  });
  it('WorkOrg overrides ORGS company name (rename)', async () => {
    items.loman = { orgCode: 'loman', company: 'Loman Group', peoId: 'loman', active: true };
    expect((await resolveOrgDynamic('loman'))?.company).toBe('Loman Group');
  });
  it('rejects inactive orgs, even ones listed in ORGS', async () => {
    items.acme = { orgCode: 'acme', company: 'Acme Co', active: false };
    items['test-co'] = { orgCode: 'test-co', company: 'Test Company', active: false };
    expect(await resolveOrgDynamic('acme')).toBeNull();
    expect(await resolveOrgDynamic('test-co')).toBeNull();
  });
  it('same regex validation; invalid input never hits the table', async () => {
    for (const v of ['', 'x', 'a b', '../x', 'a'.repeat(33), undefined, null, 5, {}]) expect(await resolveOrgDynamic(v)).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });
  it('unknown code -> null; inherited keys never resolve', async () => {
    expect(await resolveOrgDynamic('nope-co')).toBeNull();
    expect(await resolveOrgDynamic('constructor')).toBeNull();
  });
  it('caches per code for 5 minutes, then refreshes', async () => {
    items.acme = { orgCode: 'acme', company: 'Acme Co' };
    await resolveOrgDynamic('acme'); await resolveOrgDynamic('acme');
    expect(get).toHaveBeenCalledTimes(1);
    items.acme = { orgCode: 'acme', company: 'Acme Co', active: false };
    t += ORG_CACHE_MS + 1;
    expect(await resolveOrgDynamic('acme')).toBeNull();
    expect(get).toHaveBeenCalledTimes(2);
  });
  it('DynamoDB failure falls back to ORGS and never throws', async () => {
    get.mockRejectedValueOnce(new Error('boom'));
    expect((await resolveOrgDynamic('loman'))?.orgCode).toBe('loman');
    get.mockRejectedValueOnce(new Error('boom'));
    expect(await resolveOrgDynamic('acme')).toBeNull();
  });
});

describe('loadOrgRegistry', () => {
  it('merges active WorkOrg over ORGS, drops inactive, ignores bad codes, caches', async () => {
    items.acme = { orgCode: 'acme', company: 'Acme Co', peoId: 'p1' };
    items['test-co'] = { orgCode: 'test-co', company: 'x', active: false };
    items['BAD CODE'] = { orgCode: 'BAD CODE', company: 'bad' };
    const reg = await loadOrgRegistry();
    expect(reg.acme).toEqual({ company: 'Acme Co', peoId: 'p1' });
    expect(reg.loman.company).toBe('Matt Loman');
    expect(reg['test-co']).toBeUndefined();
    expect(Object.keys(reg)).not.toContain('BAD CODE');
    await loadOrgRegistry();
    expect(scan).toHaveBeenCalledTimes(1);
  });
  it('scan failure returns ORGS', async () => {
    scan.mockRejectedValueOnce(new Error('boom'));
    expect(Object.keys(await loadOrgRegistry())).toContain('loman');
  });
});
