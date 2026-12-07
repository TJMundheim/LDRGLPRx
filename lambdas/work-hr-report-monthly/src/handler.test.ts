import { describe, expect, it, vi } from 'vitest';
import { run, type Deps, type OrgCfg } from './run';

const users = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: `uid-${i}`, primaryEmail: `jane${i}@acme.test`, firstName: `Jane${i}`, orgCode: 'acme', mindspanScore: 20 + i, scoreHistory: [30 + i, 20 + i],
  auditTop3: JSON.stringify([{ id: 'sleep', label: 'Sleep' }]),
}));
const NOW = new Date('2026-12-01T14:00:00Z');
function mk(over: Partial<Deps> = {}, org: Partial<OrgCfg> = {}, n = 12) {
  const send = vi.fn(async () => {}), putMarker = vi.fn(async () => {}), writeFile = vi.fn();
  const deps: Deps = {
    listOrgs: async () => [{ orgCode: 'acme', hrEmail: 'hr@acme.test', headcount: 24, reportsEnabled: true, ...org }],
    company: () => 'Acme Co', users: async () => users(n),
    extras: async () => ({ rewards: { earned: 14, delivered: 6 }, daily: 61, challenge: { rank: 3, of: 12 } }),
    getMarker: async (_o, m) => (m === '2026-10' ? { avg: 30 } : null), putMarker, send, writeFile, ...over,
  };
  return { deps, send, putMarker, writeFile };
}
const live = { SEND_ENABLED: 'true' };

describe('monthly HR report', () => {
  it('sends the full report by default to hrEmail, with the group figures', async () => {
    const { deps, send, putMarker } = mk();
    const r = await run(deps, live, NOW);
    expect(r).toMatchObject({ sent: 1, month: '2026-11' });
    const [to, subject, html] = send.mock.calls[0] as unknown as string[];
    expect(to).toBe('hr@acme.test');
    expect(subject).toContain('Acme Co');
    for (const s of ['12 people', '50% of your team', 'Current group average', 'Change among people who retook MindSpan', 'Down 10 points', '12 people with two or more', 'Where the group is most at risk', 'Daily-count participation', '#3</strong> of 12', 'rewards earned: 14, delivered: 6', 'November 2026']) expect(html).toContain(s);
    expect(putMarker).toHaveBeenCalledWith('acme', '2026-11', expect.any(Number), 24);
  });
  it("'participation' omits score, bands and factors but keeps enrolled, percent, challenge, rewards", async () => {
    const { deps, send } = mk({}, { reportDetail: 'participation' });
    await run(deps, live, NOW);
    const html = (send.mock.calls[0] as unknown as string[])[2];
    for (const s of ['12 people', '50% of your team', '#3</strong>', 'rewards earned: 14']) expect(html).toContain(s);
    for (const s of ['Average MindSpan', 'How the group is doing', 'most at risk']) expect(html).not.toContain(s);
  });
  it('a small org still gets its report; health waits for 3 results', async () => {
    const { deps, send } = mk({}, {}, 2);
    expect(await run(deps, live, NOW)).toMatchObject({ sent: 1, skipped: 0 });
    const html = (send.mock.calls[0] as unknown as string[])[2];
    expect(html).toContain('2 people');
    expect(html).toContain('Health averages appear once 3 people have taken the assessment.');
    expect(html).not.toContain('Current group average');
  });
  it('an org with nobody joined sends nothing', async () => {
    const { deps, send } = mk({}, {}, 0);
    expect(await run(deps, live, NOW)).toMatchObject({ sent: 0, skipped: 1 });
    expect(send).not.toHaveBeenCalled();
  });
  it('skips orgs with reports off or no valid hrEmail', async () => {
    for (const org of [{ reportsEnabled: false }, { hrEmail: undefined }, { hrEmail: 'nope' }]) {
      const { deps, send } = mk({}, org);
      await run(deps, live, NOW);
      expect(send).not.toHaveBeenCalled();
    }
  });
  it('a month already sent is skipped', async () => {
    const { deps, send } = mk({ getMarker: async () => ({ sentAt: '2026-12-01T14:00:00Z' }) });
    expect(await run(deps, live, NOW)).toMatchObject({ sent: 0, skipped: 1 });
    expect(send).not.toHaveBeenCalled();
  });
  it('SEND_ENABLED not true: dry run only, writes the html file, sends and marks nothing', async () => {
    for (const env of [{}, { SEND_ENABLED: 'false' }, { SEND_ENABLED: 'TRUE' }]) {
      const { deps, send, putMarker, writeFile } = mk();
      expect(await run(deps, env, NOW)).toMatchObject({ sent: 0, dryRun: 1 });
      expect(send).not.toHaveBeenCalled(); expect(putMarker).not.toHaveBeenCalled();
      expect(writeFile).toHaveBeenCalledWith('acme-2026-11.html', expect.stringContaining('12 people'));
    }
  });
  it('the email body carries no names, emails, ids or per-person data; spouses are not in totals', async () => {
    const spouses = Array.from({ length: 5 }, (_, i) => ({ id: `sp-${i}`, familyTag: 'f', mindspanScore: 5 }));
    const { deps, send } = mk({ users: async () => [...users(12), ...spouses] });
    await run(deps, live, NOW);
    const html = (send.mock.calls[0] as unknown as string[])[2].replace(/<style>.*<\/style>/, '');
    expect(html).toContain('12 people');
    for (const bad of [/Jane\d/, /@acme\.test/, /uid-/, /sp-\d/]) expect(html).not.toMatch(bad);
  });
  it('writes nothing except the marker', async () => {
    const { deps } = mk();
    expect(Object.keys(deps).filter((k) => /^(put|write|update|delete)/.test(k)).sort()).toEqual(['putMarker', 'writeFile']);
  });
  it('trend is like-for-like: new joiners with one assessment never move it, and it hides under 3 retakers', async () => {
    const few = users(12).map((u, i) => (i < 2 ? u : { ...u, scoreHistory: [90] }));
    const { deps, send } = mk({ users: async () => few });
    await run(deps, live, NOW);
    const html = (send.mock.calls[0] as unknown as string[])[2];
    expect(html).toContain('Current group average');
    expect(html).not.toContain('Change among people who retook');
  });

  describe('average only moves after 3 new results', () => {
    const avgOf = (html: string) => /Current group average<\/h2><p class="stat">(\d+) \/ 100/.exec(html)?.[1];
    const one = (n: number, hist = [30]) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, orgCode: 'acme', mindspanScore: 20 + i, scoreHistory: hist }));
    const prev = (n: number) => ({ getMarker: async (_o: string, m: string) => (m === '2026-10' ? { avg: 77, n } : null) });
    const run1 = async (over: Partial<Deps>) => { const r = mk(over); await run(r.deps, live, NOW); return r; };
    it('1 or 2 new results: shows the previous average, and keeps the old baseline', async () => {
      for (const now of [13, 14]) {
        const { send, putMarker } = await run1({ ...prev(12), users: async () => one(now) });
        expect(avgOf((send.mock.calls[0] as unknown as string[])[2])).toBe('77');
        expect(putMarker).toHaveBeenCalledWith('acme', '2026-11', 77, 12);
      }
    });
    it('3 or more new results: publishes the new average and a new baseline', async () => {
      const { send, putMarker } = await run1({ ...prev(12), users: async () => one(15) });
      expect(avgOf((send.mock.calls[0] as unknown as string[])[2])).not.toBe('77');
      expect(putMarker).toHaveBeenCalledWith('acme', '2026-11', expect.any(Number), 15);
    });
    it('everyone retaking (same people, new results) republishes instead of freezing', async () => {
      const { send, putMarker } = await run1({ ...prev(12), users: async () => one(12, [30, 20]) });
      expect(avgOf((send.mock.calls[0] as unknown as string[])[2])).not.toBe('77');
      expect(putMarker).toHaveBeenCalledWith('acme', '2026-11', expect.any(Number), 24);
    });
    it('two retakes alone keep the previous average', async () => {
      const u = [...one(10), ...one(2, [30, 20])];
      const { send } = await run1({ ...prev(12), users: async () => u });
      expect(avgOf((send.mock.calls[0] as unknown as string[])[2])).toBe('77');
    });
    it('looks back past months with no average; legacy marker with no count republishes', async () => {
      const a = await run1({ getMarker: async (_o, m) => (m === '2026-08' ? { avg: 55, n: 12 } : null), users: async () => one(13) });
      expect(avgOf((a.send.mock.calls[0] as unknown as string[])[2])).toBe('55');
      const f = await run1({ getMarker: async () => null, users: async () => one(3) });
      expect(avgOf((f.send.mock.calls[0] as unknown as string[])[2])).toBeDefined();
    });
  });
});
