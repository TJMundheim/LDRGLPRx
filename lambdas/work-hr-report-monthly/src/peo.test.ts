import { describe, expect, it, vi } from 'vitest';
import { run, type Deps, type OrgCfg } from './run';

const users = (code: string, n: number, extra: Record<string, unknown> = {}) => Array.from({ length: n }, (_, i) => ({
  id: `uid-${code}-${i}`, primaryEmail: `jane${i}@${code}.test`, firstName: `Jane${i}`, orgCode: code, mindspanScore: 30, scoreHistory: [40, 30], ...extra,
}));
const NOW = new Date('2026-12-01T14:00:00Z');
const sizes: Record<string, number> = { a: 20, b: 12, c: 4, solo: 15 };
const REG = { a: { company: 'A Co', peoId: 'pp' }, b: { company: 'B Co', peoId: 'pp' }, c: { company: 'C Co', peoId: 'pp' }, solo: { company: 'Solo', peoId: 'solo' } };
const ORGS: OrgCfg[] = [
  { orgCode: 'a', hrEmail: 'hr@a.test', headcount: 40, reportsEnabled: true, peoId: 'pp', peoReportEmail: 'ops@pp.test', peoReportsEnabled: true },
  { orgCode: 'b', headcount: 30, peoId: 'pp' }, { orgCode: 'c', headcount: 10, peoId: 'pp' }, { orgCode: 'solo', headcount: 20 },
];
function mk(over: Partial<Deps> = {}, orgs: OrgCfg[] = ORGS) {
  const send = vi.fn(async () => {}), putMarker = vi.fn(async () => {}), writeFile = vi.fn();
  const deps: Deps = {
    listOrgs: async () => orgs, registry: async () => REG, company: (c) => (REG as Record<string, { company: string }>)[c]?.company ?? c,
    users: async (c) => users(c, sizes[c] ?? 0, c === 'a' ? { familyTag: undefined } : {}),
    extras: async () => ({ rewards: { earned: 14, delivered: 6 }, daily: 50, challenge: null }),
    getMarker: async () => null, putMarker, send, writeFile, ...over,
  };
  return { deps, send, putMarker, writeFile };
}
const live = { SEND_ENABLED: 'true' };
const peoCalls = (send: ReturnType<typeof vi.fn>) => (send.mock.calls as unknown as string[][]).filter((c) => c[0] === 'ops@pp.test');

describe('PEO rollup in the monthly run', () => {
  it('emails the PEO contact one rollup across all registry clients, including ones with reports off', async () => {
    const { deps, send, putMarker } = mk();
    const r = await run(deps, live, NOW);
    expect(r).toMatchObject({ peoSent: 1 });
    const [to, subject, html] = peoCalls(send)[0];
    expect(to).toBe('ops@pp.test');
    expect(subject).toContain('pp');
    for (const s of ['36 people in 3 companies', 'A Co', 'B Co', 'November 2026']) expect(html).toContain(s);
    expect(html).not.toContain('C Co'); // 4 people alone, combined group under 10
    expect(html).not.toContain('Solo');
    expect(putMarker).toHaveBeenCalledWith('peo:pp', '2026-11', null);
  });
  it('dry run: writes a file, sends nothing, marks nothing', async () => {
    const { deps, send, putMarker, writeFile } = mk();
    const r = await run(deps, { SEND_ENABLED: 'false' }, NOW);
    expect(r).toMatchObject({ peoSent: 0, peoDryRun: 1 });
    expect(peoCalls(send)).toHaveLength(0);
    expect(putMarker).not.toHaveBeenCalledWith('peo:pp', expect.anything(), expect.anything());
    expect(writeFile).toHaveBeenCalledWith('peo-pp-2026-11.html', expect.stringContaining('A Co'));
  });
  it('skips a PEO with no valid contact or reports not enabled; sends once per month', async () => {
    for (const patch of [{ peoReportEmail: 'nope' }, { peoReportsEnabled: false }, { peoReportEmail: undefined }]) {
      const { deps, send } = mk({}, [{ ...ORGS[0], ...patch }, ...ORGS.slice(1)]);
      await run(deps, live, NOW);
      expect(peoCalls(send)).toHaveLength(0);
    }
    const { deps, send } = mk({ getMarker: async (o) => (o === 'peo:pp' ? { sentAt: 'x' } : null) });
    await run(deps, live, NOW);
    expect(peoCalls(send)).toHaveLength(0);
  });
  it('family accounts are not in the PEO numbers', async () => {
    const { deps, send } = mk({ users: async (c) => [...users(c, sizes[c] ?? 0), ...users(c, 30, { familyTag: 'f' })] });
    await run(deps, live, NOW);
    expect(peoCalls(send)[0][2]).toContain('36 people in 3 companies');
  });
  it('a failed client fetch skips the PEO report rather than send partial totals', async () => {
    const { deps, send } = mk({ users: async (c) => { if (c === 'b') throw new Error('boom'); return users(c, sizes[c] ?? 0); } });
    await run(deps, live, NOW);
    expect(peoCalls(send)).toHaveLength(0);
  });
  it('the email carries no names, emails or ids', async () => {
    const { deps, send } = mk();
    await run(deps, live, NOW);
    const html = peoCalls(send)[0][2].replace(/<style>.*<\/style>/, '');
    for (const bad of [/Jane\d/, /@a\.test/, /uid-/]) expect(html).not.toMatch(bad);
  });
  it('the subject uses the PEO name, and falls back to the code only with no name', async () => {
    const named = mk({ company: (c) => (c === 'pp' ? 'Pacific PEO' : (REG as Record<string, { company: string }>)[c]?.company ?? c) });
    await run(named.deps, live, NOW);
    expect(peoCalls(named.send)[0][1]).toBe('My4MLife at Work: Pacific PEO monthly report, all clients');
    expect(peoCalls(named.send)[0][2]).toContain('Pacific PEO');
    const bare = mk();
    await run(bare.deps, live, NOW);
    expect(peoCalls(bare.send)[0][1]).toContain(': pp monthly');
  });
});
