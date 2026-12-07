import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';

const h = vi.hoisted(() => ({ profile: {} as Record<string, unknown>, track: null as string | null | 'fail', delayMs: 0 }));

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
vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));

import MissionControl from './MissionControl.svelte';

const BANNED = /gut protocol|eating window|9–6|biome|seed oils|pantry|fasted/i;
// Anchored at Wednesday noon of this week so week counts never depend on today's weekday or a DST change.
const daysAgo = (n: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 2 - n); return d.toISOString(); };

async function mount(track: string | null | 'fail', createdDaysAgo = 0) {
  h.track = track;
  h.profile = { createdAt: daysAgo(createdDaysAgo), sex: 'female' };
  const r = render(MissionControl, { props: { firstName: 'Pat' } });
  await waitFor(() => expect(r.container.querySelector('.head')).toBeTruthy());
  // let the fail-alone track query settle
  await new Promise(res => setTimeout(res, 30));
  return r;
}

describe('MissionControl work track', () => {
  beforeEach(() => { vi.clearAllMocks(); h.delayMs = 0; });

  it('week 1: the 32 focus, why copy, daily rows, no product copy', async () => {
    const { container } = await mount('work');
    expect(container.textContent).toContain('The 32');
    expect(container.textContent).toContain("This week's focus:");
    expect(container.textContent).toContain('Slow chewing gives your body time');
    expect(container.textContent).toContain('Morning walk');
    expect(container.textContent).toContain('10 min morning light');
    expect(container.textContent).not.toContain('3 hours before bed'); // from week 6
    expect(container.textContent).not.toMatch(BANNED);
    expect(container.querySelector('button[aria-label^="Log Gut protocol"]')).toBeNull();
  });

  it('week 1 counts card: six boxes including overnight hours and drinks', async () => {
    const { container } = await mount('work');
    const t = container.textContent!;
    for (const l of ['Steps', 'Chews per bite', 'Last bite to first', 'Water before noon', 'Sleep last night', 'Alcohol today']) expect(t).toContain(l);
  });

  it('week 6 adds the 3 hours before bed row', async () => {
    const { container } = await mount('work', 36);
    expect(container.querySelector('button[aria-label^="Log 3 hours before bed"]')).toBeTruthy();
  });

  it('work subheader is just the week; standard keeps "<theme> month"', async () => {
    let { container } = await mount('work');
    expect(container.querySelector('p.sub')!.textContent).toMatch(/Week 1$/);
    container.remove();
    ({ container } = await mount('standard'));
    expect(container.querySelector('p.sub')!.textContent).toMatch(/MITIGATE month$/);
  });

  it('work grid hint: walked only on the walk weeks; other weeks are generic', async () => {
    let { container } = await mount('work', 15);
    expect(container.querySelector('.gridhint')!.textContent).toContain('walked');
    container.remove();
    ({ container } = await mount('work', 43));
    const hint = container.querySelector('.gridhint')!.textContent!;
    expect(hint).not.toContain('walked');
    expect(hint).toContain('Tap each day you did these.');
  });

  it('work copy: daily numbers heading, MindSpan Score explainer, ranked focus pills', async () => {
    localStorage.setItem('audit-v1', JSON.stringify({ scores: { 'hearing-vision-dental': 3, 'weight-body-fat': 3, alcohol: 3, 'gut-microbiome': 2, 'already-diagnosed': 0 } }));
    const { container } = await mount('work');
    h.profile = {};
    const t = container.textContent!;
    expect(t).toContain('your daily numbers');
    expect(t).not.toContain('Count Yourself Skinny');
    expect(t).not.toContain('resets each week');
    expect(t).toContain('Lower is better.');
    expect(t).not.toContain('Made from four numbers');
    localStorage.removeItem('audit-v1');
  });

  it('focus pills follow the stored top 3 and say #1 priority', async () => {
    localStorage.setItem('audit-v1', JSON.stringify({ scores: { 'hearing-vision-dental': 3, 'weight-body-fat': 3, alcohol: 3, 'gut-microbiome': 2 } }));
    h.track = 'work';
    h.profile = { createdAt: daysAgo(0), auditTop3: JSON.stringify([{ id: 'weight-body-fat', label: 'Weight', slug: 'weight', score: 3 }, { id: 'gut-microbiome', label: 'Gut health', slug: 'gut', score: 2 }, { id: 'hearing-vision-dental', label: 'Hearing, vision & dental', slug: 'x', score: 3 }]) };
    const r = render(MissionControl, { props: { firstName: 'Pat' } });
    await waitFor(() => expect(r.container.querySelector('.pill')).toBeTruthy());
    const pills = [...r.container.querySelectorAll('.pill')].slice(0, 3).map(p => p.textContent);
    expect(pills[0]).toContain('Weight');
    expect(pills[0]).toContain('#1 priority');
    expect(pills[1]).toContain('Gut health');
    expect(pills[2]).toContain('Hearing, vision & dental');
    localStorage.removeItem('audit-v1');
  });

  it('uses the myOrg prop and skips its own fetch when given', async () => {
    const ops = await import('../api/operations.js');
    h.profile = { createdAt: daysAgo(0), sex: 'female' };
    const r = render(MissionControl, { props: { firstName: 'Pat', myOrg: { orgCode: null, programTrack: 'work' } } });
    await waitFor(() => expect(r.container.textContent).toContain('The 32'));
    expect(ops.getMyOrgCode).not.toHaveBeenCalled();
  });

  it('week 1 count Move has no tap row and points at My counts', async () => {
    const { container } = await mount('work', 0);
    expect(container.textContent).toContain('My counts');
    expect(container.querySelector('button[aria-label^="Log 32 chews"]')).toBeNull();
    expect(container.textContent).not.toMatch(BANNED);
  });

  it('weeks 13-18: bridge header + bridge step, intro on week 13, counts still there', async () => {
    const { container } = await mount('work', 84);
    expect(container.querySelector('p.sub')!.textContent).toMatch(/Week 13$/);
    expect(container.textContent).toContain("This week's one thing");
    expect(container.textContent).toContain('Now the next voyage: Begin with the End in Mind.');
    expect(container.textContent).toContain('Name the face');
    expect(container.textContent).toContain('Last bite to first');
    expect(container.textContent).toContain('Morning walk');
    expect(container.textContent).not.toMatch(BANNED);
  });

  it('bridge week 18 retake card says "I did it today", not "the Move"; standard week 12 unchanged', async () => {
    let { container } = await mount('work', 17 * 7 + 1);
    expect(container.textContent).toContain('Close the loop');
    expect(container.textContent).toContain('then tap I did it today');
    expect(container.textContent).not.toContain('tap the Move');
    container.remove();
    ({ container } = await mount('standard', 11 * 7 + 1));
    expect(container.textContent).toContain('Retake the assessment, then tap the Move');
  });

  it('focus-area note: work retests in week 18, standard in Week 12', async () => {
    localStorage.setItem('audit-v1', JSON.stringify({ scores: { sleep: 3, stress: 2, activity: 1 } }));
    try {
      let { container } = await mount('work');
      expect(container.textContent).toContain('You retest in week 18.');
      expect(container.textContent).not.toContain('You retest in Week 12.');
      container.remove();
      ({ container } = await mount('standard'));
      expect(container.textContent).toContain('You retest in Week 12.');
    } finally {
      localStorage.removeItem('audit-v1');
    }
  });

  it('week 19 on shows the year-round card with no banned copy', async () => {
    const { container } = await mount('work', 140);
    expect(container.textContent).toContain("This week's one thing");
    expect(container.textContent).not.toContain('Bridge week');
    expect(container.textContent).not.toMatch(BANNED);
  });

  it.each([[null], ['standard'], ['fail']])('standard (%s) is unchanged', async (t) => {
    const { container } = await mount(t as any);
    expect(container.textContent).toContain('Gut protocol');
    expect(container.textContent).toContain('Eating window');
    expect(container.textContent).not.toContain('Name the face');
    expect(container.textContent).not.toContain('Morning walk');
    expect(container.textContent).not.toContain('Overnight hours');
    expect(container.textContent).not.toContain('Alcoholic drinks today');
  });

  it('work member never sees standard copy on first render, even when the track query is slow', async () => {
    h.track = 'work';
    h.delayMs = 40;
    h.profile = { createdAt: daysAgo(0), sex: 'female' };
    const { container } = render(MissionControl, { props: { firstName: 'Pat' } });
    // Assert at the very first render of the dashboard, before any extra settle time.
    await waitFor(() => expect(container.querySelector('.head')).toBeTruthy(), { interval: 1 });
    expect(container.textContent).toContain('The 32');
    expect(container.textContent).not.toMatch(BANNED);
  });

  it('standard past week 12 shows the year-round card', async () => {
    const { container } = await mount('standard', 100);
    expect(container.textContent).toContain("This week's one thing");
  });
});

describe('MissionControl work extras scaffold', () => {
  it('standard member: no work-extras wrapper', async () => {
    const { container } = await mount('standard');
    expect(container.querySelector('[data-testid="work-extras"]')).toBeNull();
  });
  it('work member: work-extras wrapper mounts', async () => {
    const { container } = await mount('work');
    expect(container.querySelector('[data-testid="work-extras"]')).toBeTruthy();
  });
});
