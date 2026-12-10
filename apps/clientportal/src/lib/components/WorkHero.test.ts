import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import WorkHero from './WorkHero.svelte';
import { heroModel } from '../workHome.js';
import { WORK_MOVES } from '../program.js';

const model = (week = 1, entries: { dateActionId: string }[] = []) =>
  heroModel({ week, title: WORK_MOVES[Math.min(week, 12) - 1].title, theme: WORK_MOVES[Math.min(week, 12) - 1].theme, entries, today: '2026-12-10' });

function mount(week = 1, onCta = vi.fn()) {
  return render(WorkHero, { props: { model: model(week), greeting: 'Good morning, Pat.', dateLine: 'Thursday, December 10 · Week 1', onCta } });
}

describe('WorkHero', () => {
  it('greeting h1 + date sub, week label, week name, move line, one CTA, streak', () => {
    const { container } = mount();
    expect(container.querySelector('h1.head')!.textContent).toBe('Good morning, Pat.');
    expect(container.querySelector('p.sub')!.textContent).toBe('Thursday, December 10 · Week 1');
    const t = container.textContent!;
    expect(t).toContain('Week 1 of 18');
    expect(t).toContain('The 32');
    expect(t).toContain('Welcome aboard.');
    expect(t).toContain('Chew each bite 32 times');
    expect(t).toContain('Start your streak today');
    expect(container.querySelectorAll('button').length).toBe(1);
  });

  it('CTA calls onCta', async () => {
    const onCta = vi.fn();
    const { container } = mount(1, onCta);
    await fireEvent.click(container.querySelector('button')!);
    expect(onCta).toHaveBeenCalledTimes(1);
  });

  it('week photo slot: decorative, lazy, sized; gradient band always underneath', () => {
    const { container } = mount();
    const band = container.querySelector('[data-testid="work-hero-band"]') as HTMLElement;
    expect(band).toBeTruthy();
    expect(band.className).toMatch(/tone-mitigate/);
    const img = band.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/images/weeks/week-01.jpg');
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('width')).toBeTruthy();
    expect(img.getAttribute('height')).toBeTruthy();
  });

  it('a missing photo removes the <img> (no broken icon); week number stays on the gradient', async () => {
    const { container } = mount();
    const img = container.querySelector('[data-testid="work-hero-band"] img')!;
    await fireEvent.error(img);
    expect(container.querySelector('[data-testid="work-hero-band"] img')).toBeNull();
    expect(container.querySelector('[data-testid="work-hero-band"]')!.textContent).toContain('The 32');
  });

  it('past week 18 never requests a photo', () => {
    const { container } = render(WorkHero, { props: { model: heroModel({ week: 22, title: 'Keep what you’ve built', theme: '', entries: [], today: '2026-12-10' }), greeting: 'Hi.', dateLine: 'x · Week 22', onCta: vi.fn() } });
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('Week 22');
    expect(container.textContent).not.toContain('of 18');
  });
});
