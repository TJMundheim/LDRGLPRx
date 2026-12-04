import { describe, it, expect } from 'vitest';
import { renderPage, renderSidebar, type RenderContext } from './renderer';
import { createEmptyWorkbook } from './data/schema';

const ctx = (curTab: string, track?: 'work' | 'standard' | null): RenderContext => ({
  W: createEmptyWorkbook('wb', 'u'), curTab, openFactor: null, factorTab: 'imm', sex: null, track,
});

describe('renderer hides product-led week tabs for the work track', () => {
  it('work sidebar has no week tabs or regen', () => {
    const nav = renderSidebar(ctx('dash', 'work'));
    expect(nav).toContain('Dashboard');
    for (const id of ['w1', 'w2', 'w3', 'w4', 'regen']) expect(nav).not.toContain(`'goTo','${id}'`);
  });
  it('work member on w1 still gets the w1 page (track hides tabs, never gates pages)', () => {
    expect(renderPage(ctx('w1', 'work'))).toBe(renderPage(ctx('w1', 'standard')));
    expect(renderPage(ctx('w1', 'work'))).not.toBe(renderPage(ctx('dash', 'work')));
    expect(renderPage(ctx('dash', 'work'))).not.toContain("portalAction('goTo','w1')");
  });
  it.each([[undefined], [null], ['standard' as const]])('standard (%s) is unchanged', (t) => {
    const nav = renderSidebar(ctx('dash', t));
    for (const id of ['w1', 'w2', 'w3', 'w4', 'regen']) expect(nav).toContain(`'goTo','${id}'`);
    expect(renderPage(ctx('dash', t))).toBe(renderPage(ctx('dash')));
    expect(renderPage(ctx('dash', t))).toContain("portalAction('goTo','w1')");
  });
});
