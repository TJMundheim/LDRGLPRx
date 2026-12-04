import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';

const h = vi.hoisted(() => ({ profile: {} as Record<string, unknown>, track: null as string | null | 'fail', delayMs: 0 }));

vi.mock('../api/operations.js', () => ({
  getMyProfile: vi.fn(async () => ({ getMyProfile: h.profile })),
  listMyAdherence: vi.fn(async () => ({ listMyAdherence: [] })),
  upcomingEvents: vi.fn(async () => ({ upcomingEvents: [] })),
  recordAdherence: vi.fn(),
  upsertMyProfile: vi.fn(),
  getMyOrgCode: vi.fn(async () => {
    if (h.delayMs) await new Promise(res => setTimeout(res, h.delayMs));
    if (h.track === 'fail') throw new Error('schema');
    return { getMyProfile: { orgCode: null, programTrack: h.track } };
  }),
}));
vi.mock('../auth/cognito.js', () => ({ getIdToken: () => 'tok' }));

import MissionControl from './MissionControl.svelte';

const BANNED = /gut protocol|eating window|9–6|biome|seed oils|pantry/i;
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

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

  it('week 1: Name the face, why copy, Morning walk, no product copy', async () => {
    const { container } = await mount('work');
    expect(container.textContent).toContain('Name the face');
    expect(container.textContent).toContain('We keep promises to other people better');
    expect(container.textContent).toContain('Morning walk');
    expect(container.textContent).not.toMatch(BANNED);
    expect(container.querySelector('button[aria-label^="Log Gut protocol"]')).toBeNull();
  });

  it('work subheader shows the pillar alone; standard keeps "<theme> month"', async () => {
    let { container } = await mount('work');
    expect(container.querySelector('p.sub')!.textContent).toMatch(/Week 1 of 12 · MOTIVATE$/);
    container.remove();
    ({ container } = await mount('standard'));
    expect(container.querySelector('p.sub')!.textContent).toMatch(/MITIGATE month$/);
  });

  it('work grid hint matches the Move: walked only in week 2; week 7 is generic', async () => {
    let { container } = await mount('work', 8);
    expect(container.querySelector('.gridhint')!.textContent).toContain('walked');
    container.remove();
    ({ container } = await mount('work', 43));
    const hint = container.querySelector('.gridhint')!.textContent!;
    expect(hint).not.toContain('walked');
    expect(hint).toContain("Tap each day you did this week's step.");
  });

  it('uses the myOrg prop and skips its own fetch when given', async () => {
    const ops = await import('../api/operations.js');
    h.profile = { createdAt: daysAgo(0), sex: 'female' };
    const r = render(MissionControl, { props: { firstName: 'Pat', myOrg: { orgCode: null, programTrack: 'work' } } });
    await waitFor(() => expect(r.container.textContent).toContain('Name the face'));
    expect(ops.getMyOrgCode).not.toHaveBeenCalled();
  });

  it('week 3 count Move has no tap row and points at My counts', async () => {
    const { container } = await mount('work', 15);
    expect(container.textContent).toContain('My counts');
    expect(container.querySelector('button[aria-label^="Log Water before noon"]')).toBeNull();
    expect(container.textContent).not.toMatch(BANNED);
  });

  it('past week 12 shows the year-round card with no banned copy', async () => {
    const { container } = await mount('work', 100);
    expect(container.textContent).toContain("This week's one thing");
    expect(container.textContent).not.toMatch(BANNED);
  });

  it.each([[null], ['standard'], ['fail']])('standard (%s) is unchanged', async (t) => {
    const { container } = await mount(t as any);
    expect(container.textContent).toContain('Gut protocol');
    expect(container.textContent).toContain('Eating window');
    expect(container.textContent).not.toContain('Name the face');
    expect(container.textContent).not.toContain('Morning walk');
  });

  it('work member never sees standard copy on first render, even when the track query is slow', async () => {
    h.track = 'work';
    h.delayMs = 40;
    h.profile = { createdAt: daysAgo(0), sex: 'female' };
    const { container } = render(MissionControl, { props: { firstName: 'Pat' } });
    // Assert at the very first render of the dashboard, before any extra settle time.
    await waitFor(() => expect(container.querySelector('.head')).toBeTruthy(), { interval: 1 });
    expect(container.textContent).toContain('Name the face');
    expect(container.textContent).not.toMatch(BANNED);
  });

  it('standard past week 12 shows the year-round card', async () => {
    const { container } = await mount('standard', 100);
    expect(container.textContent).toContain("This week's one thing");
  });
});
