import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/svelte';

const h = vi.hoisted(() => ({ profile: {} as Record<string, unknown>, track: null as string | null, org: null as string | null, fam: null as string | null, ws: null as string | null }));

vi.mock('../api/operations.js', () => ({
  getMyProfile: vi.fn(async () => ({ getMyProfile: h.profile })),
  listMyAdherence: vi.fn(async () => ({ listMyAdherence: [] })),
  upcomingEvents: vi.fn(async () => ({ upcomingEvents: [] })),
  recordAdherence: vi.fn(async () => undefined),
  listMyAssessments: vi.fn(async () => ({ listMyAssessments: [] })),
  listMyWorkPoints: vi.fn(async () => ({ listMyWorkPoints: [] })),
  listMyWorkRewards: vi.fn(async () => ({ listMyWorkRewards: [] })),
  getMyWorkRewardPlan: vi.fn(async () => ({ getMyWorkRewardPlan: null })),
  upsertMyProfile: vi.fn(),
  getMyWorkStart: vi.fn(async () => ({ getMyProfile: { workStartedAt: h.ws } })),
  getMyOrgCode: vi.fn(async () => ({ getMyProfile: { orgCode: h.org, programTrack: h.track, familyTag: h.fam } })),
}));
vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));

import MissionControl from './MissionControl.svelte';
import * as ops from '../api/operations.js';

// Anchored at Wednesday noon of this week so week counts never depend on today's weekday or a DST change.
const daysAgo = (n: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 2 - n); return d.toISOString(); };

async function mount(track: string, createdDaysAgo = 0, extra: { org?: string | null; fam?: string | null } = {}) {
  h.track = track; h.org = extra.org ?? null; h.fam = extra.fam ?? null;
  h.profile = { createdAt: daysAgo(createdDaysAgo), sex: 'female' };
  const r = render(MissionControl, { props: { firstName: 'Pat' } });
  await waitFor(() => expect(r.container.querySelector('.head')).toBeTruthy());
  await new Promise(res => setTimeout(res, 30));
  return r;
}

describe('MissionControl work home (A.7)', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); });

  it('header is just "Week N" for work members, no "of 12" or program name', async () => {
    const { container } = await mount('work');
    const sub = container.querySelector('p.sub')!.textContent!;
    expect(sub).toMatch(/Week 1$/);
    expect(sub).not.toMatch(/of 12|Count Yourself/);
  });

  it('this-week banner says "Your step this week." for work, cohort line for standard', async () => {
    let { container } = await mount('work');
    expect(container.textContent).toContain('Your step this week.');
    expect(container.textContent).not.toContain('whole cohort');
    container.remove();
    ({ container } = await mount('standard'));
    expect(container.textContent).toContain('Your whole cohort is on this Move this week');
  });

  it('work "More" has no cohort call card, 12-week program or week 12 wording', async () => {
    const { container } = await mount('work', 15);
    const t = container.textContent!;
    expect(t).not.toContain("This week's cohort call");
    expect(t).not.toMatch(/12-week program|week 12|Week 12|90 days/);
    expect(t).not.toContain('Weekly Zoom');
  });

  it('standard keeps its cohort call card', async () => {
    const { container } = await mount('standard', 15);
    expect(container.textContent).toContain("This week's cohort call");
  });

  it('Your number shows the assessment total as the MindSpan Score, lower is better', async () => {
    localStorage.setItem('audit-v1', JSON.stringify({ scores: {
      cognitive: 2, sleep: 1, 'hearing-vision-dental': 3, mood: 2, 'social-connection': 1, 'mental-challenge': 0,
      'movement-strength': 2, 'weight-body-fat': 3, nutrition: 1, 'pain-injury': 2, 'blood-pressure': 1, 'blood-sugar': 2,
      'ldl-cholesterol': 0, 'smoking-nicotine': 1, alcohol: 3, 'gut-microbiome': 2, 'hormone-balance': 1,
      'erectile-dysfunction': 2, environment: 1, 'purpose-accountability': 0, 'already-diagnosed': 0,
    } }));
    try {
      const { container } = await mount('work');
      const t = container.querySelector('[data-testid="your-number"]')!.textContent!;
      expect(t).toContain('MindSpan Score: 30 of 100 · Early drift');
      expect(t).toMatch(/lower is better/i);
      expect(container.textContent).not.toMatch(/protocol score|higher is better/i);
    } finally { localStorage.removeItem('audit-v1'); }
  });

  for (const [days, label] of [[15, 'week 3 walk'], [36, 'week 6 three hours'], [64, 'week 10 invite'], [71, 'week 11 keepers'], [77, 'week 12 finish']] as const) {
    it(`${label}: "I did it today" logs the Move and the new id, then shows done`, async () => {
      const { container } = await mount('work', days);
      const btn = Array.from(container.querySelectorAll('[data-testid="simple-week"] button')).find(b => /I did it today/.test(b.textContent ?? '')) as HTMLButtonElement;
      expect(btn).toBeTruthy();
      await fireEvent.click(btn);
      const ids = (ops.recordAdherence as any).mock.calls.map((c: any[]) => c[0].actionId);
      expect(ids).toContain('work-move-done');
      expect(ids.length).toBe(2);
      await waitFor(() => expect(btn.textContent).toMatch(/Done today/));
      expect(btn.disabled).toBe(true);
    });
  }

  it('count Moves (week 1) get no "I did it today" button; standard users never do', async () => {
    let { container } = await mount('work');
    expect(container.querySelector('[data-testid="simple-week"]')!.textContent).not.toMatch(/I did it today/);
    container.remove();
    ({ container } = await mount('standard', 15));
    expect(container.textContent).not.toMatch(/I did it today/);
  });

  it('retake link carries the company code, or the family code', async () => {
    let { container } = await mount('work', 119, { org: 'ACME1' });
    let a = Array.from(container.querySelectorAll('a')).find(x => /Retake the assessment/.test(x.textContent ?? ''))!;
    expect(a.getAttribute('href')).toBe('https://my4mlife.com/assessment?org=ACME1');
    container.remove();
    ({ container } = await mount('work', 119, { fam: 'FAM9' }));
    a = Array.from(container.querySelectorAll('a')).find(x => /Retake the assessment/.test(x.textContent ?? ''))!;
    expect(a.getAttribute('href')).toBe('https://my4mlife.com/assessment?fam=FAM9');
  });

  it('More label does not promise live sessions for work members', async () => {
    const { container } = await mount('work');
    expect(container.querySelector('.more-btn')!.textContent).not.toMatch(/live sessions/);
  });

  it('a June account switched to work today opens at Week 1 (workStartedAt), standard ignores it', async () => {
    h.ws = daysAgo(0);
    let { container } = await mount('work', 200);
    expect(container.querySelector('p.sub')!.textContent).toMatch(/Week 1$/);
    container.remove();
    ({ container } = await mount('standard', 200));
    expect(container.querySelector('p.sub')!.textContent).toMatch(/Week 2\d|Week 3\d/);
    h.ws = null;
  });

  it('first sign-in (work, week 1, nothing logged): warm hero sits on top with one first action', async () => {
    const { container } = await mount('work');
    const hero = container.querySelector('[data-testid="work-hero"]')!;
    expect(hero).toBeTruthy();
    expect(container.querySelector('.mc')!.firstElementChild).toBe(hero);
    expect(hero.contains(container.querySelector('.head'))).toBe(true);
    const t = hero.textContent!;
    expect(t).toContain('Week 1 of 18');
    expect(t).toContain('The 32');
    expect(t).toContain('Welcome aboard.');
    expect(t).toContain('Start your streak today');
    const ctas = hero.querySelectorAll('button');
    expect(ctas.length).toBe(1);
    expect(ctas[0].textContent).toContain("Log today's first count");
  });

  it("hero CTA focuses this week's count box (week 1: chews)", async () => {
    const { container } = await mount('work');
    await fireEvent.click(container.querySelector('[data-testid="work-hero"] button')!);
    expect((document.activeElement as HTMLInputElement).getAttribute('aria-label')).toBe('Chews per bite average');
  });

  it('standard members and family on the standard track never get the work hero', async () => {
    let { container } = await mount('standard');
    expect(container.querySelector('[data-testid="work-hero"]')).toBeNull();
    expect(container.querySelector('.mc')!.firstElementChild!.classList.contains('head')).toBe(true);
    container.remove();
    ({ container } = await mount('standard', 0, { fam: 'FAM9' }));
    expect(container.querySelector('[data-testid="work-hero"]')).toBeNull();
    expect(container.querySelector('.mc')!.firstElementChild!.classList.contains('head')).toBe(true);
  });

  it('greeting follows the local time of day for everyone', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 7, 20, 0, 0));
    let { container } = await mount('work');
    expect(container.querySelector('.head')!.textContent).toMatch(/^Good evening, Pat/);
    container.remove();
    ({ container } = await mount('standard'));
    expect(container.querySelector('.head')!.textContent).toMatch(/^Good evening, Pat/);
  });
});
