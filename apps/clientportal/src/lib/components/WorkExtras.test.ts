import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';

const NEW_OPS = ['listMyAssessments', 'listMyWorkPoints', 'listMyWorkRewards', 'listWorkRewardQueue', 'fulfillWorkReward', 'getMySmsPrefs'] as const;

vi.mock('../api/operations.js', () => ({
  listMyAssessments: vi.fn(), listMyWorkPoints: vi.fn(), listMyWorkRewards: vi.fn(),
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
    noCalls();
  });
  it('family member mounts without company-only cards', () => {
    const { container } = render(WorkExtras, { props: { track: 'work', orgCode: null, familyTag: 'abc' } });
    const cards = container.querySelector('[data-testid="work-extras"]')!.getAttribute('data-cards')!;
    expect(cards).toContain('BadgeShelf');
    expect(cards).not.toContain('TeamChallengeCard');
  });
});
