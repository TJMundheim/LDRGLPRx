import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/svelte';

const h = vi.hoisted(() => ({ profile: {} as Record<string, unknown>, track: null as string | null, rows: [] as any[] }));

vi.mock('../api/operations.js', () => ({
  getMyProfile: vi.fn(async () => ({ getMyProfile: h.profile })),
  listMyAdherence: vi.fn(async () => ({ listMyAdherence: h.rows })),
  upcomingEvents: vi.fn(async () => ({ upcomingEvents: [] })),
  recordAdherence: vi.fn(async (i: any) => ({ recordAdherence: { userId: '', dateActionId: `${i.date}#${i.actionId}`, completedAt: new Date().toISOString(), value: i.value ?? null } })),
  listMyAssessments: vi.fn(async () => ({ listMyAssessments: [] })),
  listMyWorkPoints: vi.fn(async () => ({ listMyWorkPoints: [] })),
  listMyWorkRewards: vi.fn(async () => ({ listMyWorkRewards: [] })),
  getMyWorkRewardPlan: vi.fn(async () => ({ getMyWorkRewardPlan: null })),
  upsertMyProfile: vi.fn(),
  getMyOrgCode: vi.fn(async () => ({ getMyProfile: { orgCode: null, programTrack: h.track } })),
}));
vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));

import MissionControl from './MissionControl.svelte';
import * as ops from '../api/operations.js';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = (n: number) => new Date(Date.now() - n * 86400000);
const GEAR = 'https://www.my4mlife.com/shift-work';

async function mount(track: string | null, createdDaysAgo = 0, rows: any[] = [], extra: Record<string, unknown> = {}) {
  h.track = track; h.rows = rows;
  h.profile = { createdAt: ago(createdDaysAgo).toISOString(), sex: 'female' };
  localStorage.setItem('my4m_home_more', '1');
  const r = render(MissionControl, { props: { firstName: 'Pat', ...extra } });
  await waitFor(() => expect(r.container.querySelector('.head')).toBeTruthy());
  await new Promise(res => setTimeout(res, 30));
  return r;
}
const q = (c: HTMLElement, id: string) => c.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const wd = (v: number) => ({ userId: '', dateActionId: `${ymd(ago(1))}#pref-workday`, value: v });

describe('strength weekly tap (work track)', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('hidden before week 3', async () => {
    const { container } = await mount('work', 0);
    expect(q(container, 'strength-card')).toBeNull();
  });
  it('shown from week 3 with X of 2, current move rungs, safety line', async () => {
    const { container } = await mount('work', 14);
    const c = q(container, 'strength-card')!;
    expect(c).toBeTruthy();
    expect(c.textContent).toContain('Strength days this week: 0 of 2');
    expect(c.textContent).toContain('Sit-to-stand from a chair');
    expect(c.textContent).toContain('Start on the easy rung. Pain means stop.');
    expect(container.querySelector('[data-testid="simple-week"]')!.contains(c)).toBe(true);
  });
  it('tap records strength-day and bumps the count', async () => {
    const { container } = await mount('work', 14);
    await fireEvent.click(container.querySelector('[data-testid="strength-tap"]')!);
    await waitFor(() => expect(q(container, 'strength-card')!.textContent).toContain('1 of 2'));
    expect((ops.recordAdherence as any).mock.calls[0][0]).toMatchObject({ actionId: 'strength-day', completed: true });
  });
  it('never on the standard track', async () => {
    const { container } = await mount('standard', 100);
    expect(q(container, 'strength-card')).toBeNull();
    expect(container.textContent).not.toContain('Strength days this week');
    expect(container.textContent).not.toContain('chair stand');
  });
  it('shows in the full (non-simple) layout position only via card, not for family', async () => {
    const { container } = await mount('standard', 30, [], { myOrg: { orgCode: null, programTrack: 'standard', familyTag: 'spouse', familyKind: 'spouse' } });
    expect(q(container, 'strength-card')).toBeNull();
  });
});

describe('30-second chair stand', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('shows latest and change since baseline in Your number', async () => {
    const rows = [
      { userId: '', dateActionId: `${ymd(ago(8))}#chair-stand-30s`, value: 9 },
      { userId: '', dateActionId: `${ymd(ago(0))}#chair-stand-30s`, value: 13 },
    ];
    const { container } = await mount('work', 14, rows);
    const t = q(container, 'your-number')!.textContent!;
    expect(t).toContain('30-second chair stand');
    expect(t).toContain('13');
    expect(t).toContain('+4');
    expect(t).toContain('9');
  });
  it('entering a number records chair-stand-30s', async () => {
    const { container } = await mount('work', 14);
    const input = container.querySelector('[data-testid="chair-input"]') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '11' } });
    await fireEvent.click(container.querySelector('[data-testid="chair-save"]')!);
    await waitFor(() => expect(q(container, 'your-number')!.textContent).toContain('11'));
    expect((ops.recordAdherence as any).mock.calls.at(-1)[0]).toMatchObject({ actionId: 'chair-stand-30s', value: 11 });
  });
  it('not shown before week 3 with no data', async () => {
    const { container } = await mount('work', 0);
    expect(q(container, 'your-number')!.textContent).not.toContain('chair stand');
  });
});

describe('workday-start question', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('shows at top of Today until answered, then records and hides', async () => {
    const { container } = await mount('work', 0);
    const card = q(container, 'workday-card')!;
    expect(card).toBeTruthy();
    expect(card.textContent).toContain('When does your workday start?');
    expect(q(container, 'simple-today')!.firstElementChild!.nextElementSibling).toBe(card);
    const btn = Array.from(card.querySelectorAll('button')).find(b => b.textContent!.trim() === 'Overnight')!;
    await fireEvent.click(btn);
    await waitFor(() => expect(q(container, 'workday-card')).toBeNull());
    expect((ops.recordAdherence as any).mock.calls[0][0]).toMatchObject({ actionId: 'pref-workday', value: 4 });
    expect(container.textContent).toContain('Walk before or early in your shift');
  });
  it('hidden when already answered; changeable inside More', async () => {
    const { container } = await mount('work', 0, [wd(1)]);
    expect(q(container, 'workday-card')).toBeNull();
    const sel = q(container, 'home-more-body')!.querySelector('[data-testid="workday-change"]') as HTMLSelectElement;
    expect(sel).toBeTruthy();
    await fireEvent.change(sel, { target: { value: 'evening' } });
    await waitFor(() => expect(container.textContent).toContain('Walk before your shift'));
  });
  it('family member in the simple view gets the question', async () => {
    const { container } = await mount('standard', 0, [], { myOrg: { orgCode: null, programTrack: 'standard', familyTag: 'spouse', familyKind: 'spouse' } });
    expect(q(container, 'workday-card')).toBeTruthy();
  });
  it('labels adapt for every answer; ids unchanged', async () => {
    const cases: Array<[number, string, string]> = [
      [1, 'Morning walk', '10 min morning light'],
      [2, 'First-break walk', '10 min of daylight before noon (first break or lunch)'],
      [3, 'Walk before your shift', '10 min of daylight soon after you wake'],
      [4, 'Walk before or early in your shift', 'Bright light in the first half of your shift'],
      [5, 'Morning walk', 'Bright light early in your shift'],
    ];
    for (const [v, walk, light] of cases) {
      const { container, unmount } = await mount('work', 0, [wd(v)]);
      const body = q(container, 'home-more-body')!.textContent!;
      expect(body).toContain(walk);
      expect(body).toContain(light);
      expect(container.querySelector('button[aria-label^="Log ' + walk + ' for"]')).toBeTruthy();
      unmount();
    }
  });
  it('gear link present for four non-daytime answers, absent for daytime and standard', async () => {
    for (const v of [2, 3, 4, 5]) {
      const { container, unmount } = await mount('work', 0, [wd(v)]);
      const a = container.querySelector(`a[href="${GEAR}"]`) as HTMLAnchorElement;
      expect(a).toBeTruthy();
      expect(a.textContent).toContain('Shift-work gear');
      expect(container.innerHTML).not.toMatch(/amazon\./);
      unmount();
    }
    let r = await mount('work', 0, [wd(1)]);
    expect(r.container.querySelector(`a[href="${GEAR}"]`)).toBeNull();
    r.unmount();
    r = await mount('standard', 30);
    expect(r.container.querySelector(`a[href="${GEAR}"]`)).toBeNull();
    expect(q(r.container, 'workday-card')).toBeNull();
  });
});
