import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TexasRace from './TexasRace.svelte';

const route = [
  { town: 'El Paso', mile: 0 }, { town: 'Midland', mile: 305 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 },
  { town: 'Dallas', mile: 637 }, { town: 'Waco', mile: 732 }, { town: 'Austin', mile: 834 }, { town: 'San Antonio', mile: 914 },
  { town: 'Houston', mile: 1111 }, { town: 'Galveston', mile: 1161 },
];
const standings = [
  { name: 'Alpha', miles: 512, mine: true }, { name: 'Beta', miles: 640, mine: false }, { name: 'Gamma', miles: 300, mine: false },
  { name: 'Delta', miles: 900, mine: false }, { name: 'Title Pros', miles: 75, mine: false },
];
const props = (o: object = {}) => ({ route, miles: 512, standings, who: 'team' as const, seenKey: 'w1_team', ...o });

describe('TexasRace', () => {
  beforeEach(() => localStorage.clear());
  it('draws an accessible map with a marker per team and a text legend', () => {
    const r = render(TexasRace, { props: props() });
    const img = r.container.querySelector('svg[role="img"]')!;
    expect(img.getAttribute('aria-label')).toMatch(/Your team: 512 of 1,161 map miles/);
    expect(img.getAttribute('aria-label')).toMatch(/1\. Delta 900/);
    expect(r.container.querySelectorAll('[data-testid="race-marker"]')).toHaveLength(5);
    expect(r.container.querySelectorAll('[data-testid="race-marker"][data-mine="true"]')).toHaveLength(1);
    const legend = [...r.container.querySelectorAll('[data-testid="race-legend"] li')].map(li => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(legend[0]).toBe('1. Delta — 900 miles');
    expect(legend[2]).toContain('Alpha');
  });
  it('opens the full-screen view, shows the TV line, Escape closes', async () => {
    const r = render(TexasRace, { props: props() });
    expect(screen.queryByRole('dialog')).toBeNull();
    await fireEvent.click(screen.getByText('See the whole map'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText("Every 1,000 steps moves your team 5 map miles. Teams move by their average, so size doesn't matter.")).toBeTruthy();
    expect(screen.getByText('Cast or mirror this screen to put the race on the office TV.')).toBeTruthy();
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(r.container).toBeTruthy();
  });
  it('close button closes', async () => {
    render(TexasRace, { props: props() });
    await fireEvent.click(screen.getByText('See the whole map'));
    await fireEvent.click(screen.getByLabelText('Close map'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('first load: no postcard; later load in a new town: postcard once', () => {
    render(TexasRace, { props: props() });
    expect(screen.queryByTestId('race-postcard')).toBeNull();
    expect(localStorage.getItem('m4m_race_seen_w1_team')).toBe('Abilene');
    const r2 = render(TexasRace, { props: props({ miles: 620 }) });
    expect(screen.getByTestId('race-postcard').textContent).toContain('Your team rolled into Fort Worth! Next stop: Dallas, 17 miles.');
    r2.unmount();
    render(TexasRace, { props: props({ miles: 620 }) });
    expect(screen.queryByTestId('race-postcard')).toBeNull();
  });
  it('never mentions individual people', () => {
    const r = render(TexasRace, { props: props() });
    expect(r.container.textContent).not.toMatch(/@/);
  });
});

describe('TexasRaceView scroll lock', () => {
  it('hides body overflow while open and restores it on close', async () => {
    const { default: View } = await import('./TexasRaceView.svelte');
    document.body.style.overflow = 'auto';
    const r = render(View, { props: { route, miles: 512, standings, who: 'team' as const, onclose: () => {} } });
    expect(document.body.style.overflow).toBe('hidden');
    r.unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
