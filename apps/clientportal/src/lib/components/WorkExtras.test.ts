import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';

const NEW_OPS = ['getMyWorkRewardPlan', 'listMyAssessments', 'listMyWorkPoints', 'listMyWorkRewards', 'listWorkRewardQueue', 'fulfillWorkReward', 'getMySmsPrefs'] as const;
// Work cards fetch on mount; these resolve empty. Ordinary members must still call none of them.

vi.mock('../api/operations.js', () => ({
  listMyAssessments: vi.fn(async () => ({ listMyAssessments: [] })),
  listMyWorkPoints: vi.fn(async () => ({ listMyWorkPoints: [] })),
  listMyWorkRewards: vi.fn(async () => ({ listMyWorkRewards: [] })),
  getMyWorkRewardPlan: vi.fn(async () => ({ getMyWorkRewardPlan: null })),
  listWorkRewardQueue: vi.fn(), fulfillWorkReward: vi.fn(), getMySmsPrefs: vi.fn(),
}));

import WorkExtras from './WorkExtras.svelte';
import { workCardsFor } from '../workExtras.js';
import * as ops from '../api/operations.js';

describe('workCardsFor', () => {
  it('ordinary member: nothing', () => {
    expect(workCardsFor({ track: 'standard', orgCode: null, familyTag: null })).toEqual([]);
    expect(workCardsFor({ track: null, orgCode: null, familyTag: null })).toEqual([]);
  });
  it('company member gets every card', () => {
    const c = workCardsFor({ track: 'work', orgCode: 'ACME', familyTag: null });
    expect(c).toEqual(expect.arrayContaining(['ThenVsNowCard', 'RetakeReminderCard', 'BadgeShelf', 'PointsCard', 'HelpParentCard', 'SpouseInviteCard', 'TeamChallengeCard']));
  });
  it('family member gets work cards but never the company-only ones', () => {
    const c = workCardsFor({ track: 'work', orgCode: null, familyTag: 'abc123' });
    expect(c).toEqual(expect.arrayContaining(['ThenVsNowCard', 'RetakeReminderCard', 'BadgeShelf']));
    expect(c).not.toContain('PointsCard');
    expect(c).not.toContain('TeamChallengeCard');
  });
  it('a family tag wins over a stray org code', () => {
    const c = workCardsFor({ track: 'work', orgCode: 'ACME', familyTag: 'partner' });
    expect(c).not.toContain('PointsCard');
    expect(c).not.toContain('TeamChallengeCard');
  });
});

describe('WorkExtras', () => {
  beforeEach(() => vi.clearAllMocks());
  const noCalls = () => { for (const n of NEW_OPS) expect((ops as any)[n]).not.toHaveBeenCalled(); };

  it('ordinary member: renders nothing and makes no work calls', () => {
    const { container } = render(WorkExtras, { props: { track: 'standard', orgCode: null, familyTag: null } });
    expect(container.querySelector('[data-testid="work-extras"]')).toBeNull();
    expect(container.textContent!.trim()).toBe('');
    noCalls();
  });
  it('work member mounts the stub cards without errors', () => {
    const { container } = render(WorkExtras, { props: { track: 'work', orgCode: 'ACME', familyTag: null } });
    const el = container.querySelector('[data-testid="work-extras"]')!;
    expect(el).toBeTruthy();
    expect(el.getAttribute('data-cards')).toContain('PointsCard');
  });
  it('company member fetches the reward plan once; family member never does', async () => {
    render(WorkExtras, { props: { track: 'work', orgCode: 'ACME', familyTag: null } });
    await waitFor(() => expect(ops.getMyWorkRewardPlan).toHaveBeenCalledTimes(1));
    vi.clearAllMocks();
    render(WorkExtras, { props: { track: 'work', orgCode: null, familyTag: 'abc' } });
    await new Promise((r) => setTimeout(r, 20));
    expect(ops.getMyWorkRewardPlan).not.toHaveBeenCalled();
  });
  it('passes the loaded plan to PointsCard (next milestone shows)', async () => {
    (ops.listMyWorkPoints as any).mockResolvedValueOnce({ listMyWorkPoints: [{ points: 30, eventKey: 'a', kind: 'k', userId: 'u', earnedAt: '2026-12-01T00:00:00Z' }] });
    (ops.getMyWorkRewardPlan as any).mockResolvedValueOnce({ getMyWorkRewardPlan: { active: true, milestones: [{ key: 'p50', kind: 'points', threshold: 50, rewardLabel: 'Gift card' }] } });
    const { container } = render(WorkExtras, { props: { track: 'work', orgCode: 'ACME', familyTag: null } });
    await waitFor(() => expect(container.textContent).toContain('Gift card'));
  });
  it('family member mounts without company-only cards', () => {
    const { container } = render(WorkExtras, { props: { track: 'work', orgCode: null, familyTag: 'abc' } });
    const cards = container.querySelector('[data-testid="work-extras"]')!.getAttribute('data-cards')!;
    expect(cards).toContain('BadgeShelf');
    expect(cards).not.toContain('TeamChallengeCard');
  });
  it('passes hasCompany to the family cards: company wording with an org, none without', () => {
    const a = render(WorkExtras, { props: { track: 'work', orgCode: 'ACME', familyTag: null } });
    expect(a.container.textContent).toMatch(/never in company numbers/);
    expect(a.container.textContent).toMatch(/separate from your company's/);
    a.unmount();
    const b = render(WorkExtras, { props: { track: 'work', orgCode: null, familyTag: null } });
    expect(b.container.textContent).toMatch(/Spouses and partners join free, on their own account/);
    expect(b.container.textContent).toMatch(/Your parent joins the regular free program, on their own account/);
    expect(b.container.textContent).not.toMatch(/never in company numbers|separate from your company/);
  });
});
