import { describe, it, expect, vi, beforeEach } from 'vitest';

const ledger = new Set<string>();
const ledgerRows = new Map<string, { userId: string; eventKey: string; points: number; earnedAt: string }>();
const rewards = new Map<string, Record<string, unknown>>();
let failRewards = false;
const ORG = { orgCode: 'test-co', reward: { active: true, startsAt: '2026-12-01', endsAt: '2027-03-31', perMemberCap: 5,
  milestones: [{ key: 'points-50', kind: 'points', threshold: 50, rewardLabel: 'Gift card' }, { key: 'points-9999', kind: 'points', threshold: 9999, rewardLabel: 'Big' }] } };
const member = (o = {}) => ({ id: 'u1', orgCode: 'test-co', primaryEmail: 'a@b.test', firstName: 'Ann', ...o });
let members: unknown[] = [member()];
let activity: { entries: unknown[]; assessments: string[] } = { entries: [], assessments: ['2026-12-02T10:00:00Z'] };
const listOrgMembers = vi.fn(async () => members);

vi.mock('./data', () => ({
  listActiveOrgs: vi.fn(async () => [ORG]),
  listOrgMembers: (...a: unknown[]) => (listOrgMembers as any)(...a),
  loadActivity: vi.fn(async () => activity),
  putPoint: vi.fn(async (r: { userId: string; eventKey: string; points: number; earnedAt: string }) => {
    const k = `${r.userId}|${r.eventKey}`; if (ledger.has(k)) return false; ledger.add(k); ledgerRows.set(k, r); return true;
  }),
  loadLedger: vi.fn(async (u: string) => [...ledgerRows.values()].filter(r => r.userId === u)),
  listMemberRewardKeys: vi.fn(async (u: string, o: string) => [...rewards.values()].filter(r => r.userId === u && r.orgCode === o).map(r => r.milestoneKey as string)),
  putReward: vi.fn(async (r: { rewardId: string }) => {
    if (failRewards) throw new Error('boom');
    if (rewards.has(r.rewardId)) return false; rewards.set(r.rewardId, r); return true;
  }),
}));
import { handler } from './handler';

const NOW = new Date('2026-12-10T08:00:00Z');
beforeEach(() => { ledger.clear(); ledgerRows.clear(); rewards.clear(); failRewards = false; members = [member()]; listOrgMembers.mockClear();
  activity = { entries: [], assessments: ['2026-12-02T10:00:00Z'] }; });

describe('scorer', () => {
  it('writes each eventKey once across two runs', async () => {
    await handler(undefined, NOW); const n = ledger.size; const r2 = await handler(undefined, NOW);
    expect(n).toBe(1); expect(ledger.size).toBe(1); expect(r2.pointsWritten).toBe(0);
  });
  it('scores only members of active-reward orgs and never family-tagged users', async () => {
    members = [member(), member({ id: 'u2', familyTag: 'f1' }), member({ id: 'u3', orgCode: undefined }), member({ id: 'u4', orgCode: 'other' })];
    await handler(undefined, NOW);
    expect([...ledger].map(k => k.split('|')[0])).toEqual(['u1']);
    expect(listOrgMembers).toHaveBeenCalledWith('test-co');
  });
  it('puts one earned reward at a milestone, copying deliverTo, and none on re-run', async () => {
    await handler(undefined, NOW); await handler(undefined, NOW);
    expect(rewards.size).toBe(1);
    expect(rewards.get('test-co#u1#points-50')).toMatchObject({ status: 'earned', deliverTo: 'a@b.test', rewardLabel: 'Gift card', firstName: 'Ann' });
  });
  it('perMemberCap 0 stops rewards', async () => {
    const o = ORG.reward.perMemberCap; ORG.reward.perMemberCap = 0;
    await handler(undefined, NOW); ORG.reward.perMemberCap = o;
    expect(rewards.size).toBe(0);
  });
  it('a measured value changes nothing', async () => {
    const day = ['count-steps', 'count-water', 'count-sleep'].map(a => ({ dateActionId: `2026-12-08#${a}`, completedAt: '2026-12-08T20:00:00Z', value: 1 }));
    activity.entries = day; await handler(undefined, NOW); const a = new Set(ledger);
    ledger.clear(); rewards.clear(); activity.entries = day.map(d => ({ ...d, value: 99999 })); await handler(undefined, NOW);
    expect(ledger).toEqual(a); expect(a.has('u1|day#2026-12-08')).toBe(true);
  });
  it('a reward write failure keeps points and the next run retries', async () => {
    failRewards = true; const r = await handler(undefined, NOW);
    expect(ledger.size).toBe(1); expect(rewards.size).toBe(0); expect(r.rewardErrors).toBe(1);
    failRewards = false; await handler(undefined, NOW); expect(rewards.size).toBe(1);
  });
  it('no rewards outside the reward window', async () => {
    await handler(undefined, new Date('2027-05-01T00:00:00Z')); expect(rewards.size).toBe(0);
  });
  it('perMemberCap counts rewards already written: cap 1, points then weeks gives one reward ever', async () => {
    const o = ORG.reward; const saved = [o.perMemberCap, o.milestones];
    o.perMemberCap = 1;
    o.milestones = [{ key: 'points-50', kind: 'points', threshold: 50, rewardLabel: 'Gift card' }, { key: 'weeks-1', kind: 'weeks', threshold: 1, rewardLabel: 'Gift card' }] as never;
    await handler(undefined, NOW); expect(rewards.size).toBe(1);
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07'].flatMap(d => ['count-steps', 'count-water', 'count-sleep'].map(a => ({ dateActionId: `${d}#${a}`, completedAt: `${d}T20:00:00Z`, value: 1 })));
    activity.entries = days; await handler(undefined, NOW); await handler(undefined, NOW);
    expect(rewards.size).toBe(1);
    [o.perMemberCap, o.milestones] = saved as never;
  });
  it('points earned before the reward startsAt do not count toward milestones', async () => {
    const o = ORG.reward; const s = o.startsAt; o.startsAt = '2026-12-20';
    await handler(undefined, NOW); // NOW is 12-10: window not open, points are written with earnedAt 12-10
    o.startsAt = '2026-12-01'; const early = rewards.size;
    ledgerRows.forEach(r => { r.earnedAt = '2026-11-15T00:00:00Z'; });
    await handler(undefined, NOW);
    expect(early).toBe(0); expect(rewards.size).toBe(0);
    o.startsAt = s;
  });
});
