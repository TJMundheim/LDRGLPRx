import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/svelte';

const h = vi.hoisted(() => ({ profile: {} as Record<string, unknown>, track: null as string | null | 'fail', delayMs: 0, profileExtra: {} as Record<string, unknown> }));

vi.mock('../api/operations.js', () => ({
  getMyProfile: vi.fn(async () => ({ getMyProfile: h.profile })),
  listMyAdherence: vi.fn(async () => ({ listMyAdherence: [] })),
  upcomingEvents: vi.fn(async () => ({ upcomingEvents: [] })),
  recordAdherence: vi.fn(),
  listMyAssessments: vi.fn(async () => ({ listMyAssessments: [] })),
  listMyWorkPoints: vi.fn(async () => ({ listMyWorkPoints: [] })),
  listMyWorkRewards: vi.fn(async () => ({ listMyWorkRewards: [] })),
  getMyWorkRewardPlan: vi.fn(async () => ({ getMyWorkRewardPlan: null })),
  upsertMyProfile: vi.fn(),
  getMyOrgCode: vi.fn(async () => {
    if (h.delayMs) await new Promise(res => setTimeout(res, h.delayMs));
    if (h.track === 'fail') throw new Error('schema');
    return { getMyProfile: { orgCode: null, programTrack: h.track } };
  }),
}));
// Lessons are gated behind LESSONS_APPROVED_ALL; approve them here so the placement is testable.
vi.mock('../content/lessons.js', async (orig) => {
  const m: any = await orig();
  return { ...m, lessonForWeek: (w: number) => ({ week: w, pillar: 'Test', title: 'Test lesson', body: 'Body', tryIt: 'Try', approved: true }) };
});
vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));

import MissionControl from './MissionControl.svelte';

// Anchored at Wednesday noon of this week so week counts never depend on today's weekday or a DST change.
const daysAgo = (n: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 2 - n); return d.toISOString(); };
const MORE = /^More: your labs/;

async function mount(track: string | null, createdDaysAgo = 0, extra: Record<string, unknown> = {}) {
  h.track = track;
  h.profile = { createdAt: daysAgo(createdDaysAgo), sex: 'female', ...h.profileExtra };
  const r = render(MissionControl, { props: { firstName: 'Pat', ...extra } });
  await waitFor(() => expect(r.container.querySelector('.head')).toBeTruthy());
  await new Promise(res => setTimeout(res, 30));
  return r;
}
const moreBtn = (c: HTMLElement) => Array.from(c.querySelectorAll('button')).find(b => MORE.test(b.textContent!.trim())) as HTMLButtonElement | undefined;
const moreBody = (c: HTMLElement) => c.querySelector('[data-testid="home-more-body"]') as HTMLElement | null;

describe('MissionControl simple home (work employee)', () => {
  beforeEach(() => { vi.clearAllMocks(); h.delayMs = 0; localStorage.removeItem('my4m_home_more'); });

  it('shows the Calm Switch card below the daily counts, on the work and standard homes', async () => {
    for (const track of ['work', null]) {
      const { container, unmount } = await mount(track);
      const card = container.querySelector('[data-testid="calm-switch-card"]')!;
      expect(card).toBeTruthy();
      if (track === 'work') expect(card.closest('[data-testid="simple-today"]')).toBeTruthy();
      unmount();
    }
  });

  it('shows Today / This week / Your number in order, then a collapsed More button', async () => {
    const { container } = await mount('work');
    const heads = Array.from(container.querySelectorAll('h2.simple-h')).map(e => e.textContent!.trim());
    expect(heads).toEqual(['Today', 'This week', 'Your number']);
    const btn = moreBtn(container)!;
    expect(btn).toBeTruthy();
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(moreBody(container)!.hasAttribute('hidden')).toBe(true);
    expect(container.querySelector('[data-testid="lesson-card"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="work-extras"]')).toBeTruthy();
  });

  it('hides the Today header once the workday question is answered (nothing left to head)', async () => {
    const ops: any = await import('../api/operations.js');
    ops.listMyAdherence.mockResolvedValueOnce({ listMyAdherence: [{ userId: 'u', dateActionId: '2020-01-01#pref-workday', value: 1 }] });
    const { container } = await mount('work');
    const heads = Array.from(container.querySelectorAll('h2.simple-h')).map(e => e.textContent!.trim());
    expect(heads).toEqual(['This week', 'Your number']);
    expect(container.querySelector('#counts-h')).toBeTruthy();
  });

  it('your-number pills stack name over priority and share one style when ranked', async () => {
    h.profileExtra = { auditTop3: JSON.stringify(['weight', 'gut', 'hearing-vision-dental']) };
    const { container } = await mount('work');
    h.profileExtra = {};
    const pills = Array.from(container.querySelectorAll('[data-testid="your-number"] .pill')) as HTMLElement[];
    expect(pills.length).toBe(3);
    for (const p of pills) {
      expect(p.classList.contains('hot')).toBe(false);
      expect(p.classList.contains('ranked')).toBe(true);
      expect(p.querySelector('b')).toBeTruthy();
      expect(p.querySelector('.pill-s')!.textContent).toMatch(/^#\d priority$/);
    }
  });

  it('keeps counts, lesson and focus outside More; heavy blocks live inside More', async () => {
    const { container } = await mount('work');
    const body = moreBody(container)!;
    expect(body.textContent).toContain('Morning walk'); // week table
    expect(body.textContent).toContain("Today's readings"); // vitals
    expect(body.textContent).toContain('Your weekly steps');
    expect(body.textContent).not.toContain("This week's cohort call");
    expect(body.textContent).toContain('Brain Risk Map');
    expect(body.querySelector('#counts-h')).toBeNull();
    expect(container.querySelector('#counts-h')).toBeTruthy();
    expect(body.querySelector('[data-testid="lesson-card"]')).toBeNull();
    expect(container.textContent).toContain("This week's focus:");
  });

  it('More toggles, persists in localStorage, and restores on next mount', async () => {
    let { container } = await mount('work');
    const btn = moreBtn(container)!;
    expect(btn.style.minHeight || getComputedStyle(btn).minHeight).toBeTruthy();
    await fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(moreBody(container)!.hasAttribute('hidden')).toBe(false);
    expect(localStorage.getItem('my4m_home_more')).toBe('1');
    container.remove();
    ({ container } = await mount('work'));
    expect(moreBtn(container)!.getAttribute('aria-expanded')).toBe('true');
    await fireEvent.click(moreBtn(container)!);
    expect(localStorage.getItem('my4m_home_more')).toBe('0');
  });

  it('family member (familyTag) gets the simple view too', async () => {
    const { container } = await mount('standard', 0, { myOrg: { orgCode: null, programTrack: 'standard', familyTag: 'spouse', familyKind: 'spouse' } });
    expect(moreBtn(container)).toBeTruthy();
  });

  it('retest line shows in Your number; retake prompt stays visible when due (week 18)', async () => {
    let { container } = await mount('work');
    expect(container.querySelector('[data-testid="your-number"]')!.textContent).toContain('You retest in week 18.');
    container.remove();
    ({ container } = await mount('work', 17 * 7 + 1));
    expect(container.textContent).toContain('Close the loop');
    expect(moreBody(container)!.textContent).not.toContain('Close the loop');
  });

  it('bridge move card is in This week, not hidden in More', async () => {
    const { container } = await mount('work', 84);
    expect(container.textContent).toContain('Name the face');
    expect(moreBody(container)!.textContent).not.toContain('Name the face');
    expect(container.querySelector('[data-testid="lesson-card"]')).toBeTruthy();
  });
});

describe('MissionControl standard track is unchanged', () => {
  beforeEach(() => { vi.clearAllMocks(); h.delayMs = 0; });
  it('has every section inline and no More toggle', async () => {
    const { container } = await mount('standard', 11 * 7 + 1);
    expect(moreBtn(container)).toBeUndefined();
    expect(moreBody(container)).toBeNull();
    expect(container.querySelector('h2.simple-h')).toBeNull();
    const t = container.textContent!;
    for (const s of ['MindSpan Score', 'Gut protocol', 'My counts', "Today's readings", 'From your lab results', 'Brain Risk Map',
      'This month', 'Program arc', "This week's cohort call", 'The 12 Moves', 'Close the loop']) expect(t).toContain(s);
  });
  it('past 12 weeks still shows "Your first 12 weeks"', async () => {
    const { container } = await mount('standard', 100);
    expect(container.textContent).toContain('Your first 12 weeks');
    expect(moreBtn(container)).toBeUndefined();
  });
});
