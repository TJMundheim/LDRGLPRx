import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pages: Record<string, string> = {
  partners: read('../src/pages/work/partners/index.astro'),
  peo: read('../src/pages/work/partners/peo.astro'),
  brokers: read('../src/pages/work/partners/brokers.astro'),
  talks: read('../src/pages/work/talks.astro'),
  resources: read('../src/pages/work/resources/index.astro'),
  playbook: read('../src/pages/work/resources/playbook.astro'),
};
const competitors = /Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i;

describe('work B4a pages', () => {
  for (const [name, src] of Object.entries(pages)) {
    it(`${name}: layout, audience, canonical, form/next step`, () => {
      expect(src).toContain('<WorkLayout');
      expect(src).toContain('audience="employer"');
      expect(src).toMatch(/canonical="https:\/\/www\.my4mlife\.com\/work/);
      expect(src).toMatch(/description="[^"]{20,}"/);
      expect(src).toMatch(/WorkLeadForm|href="\/work\/pilot"/);
    });
    it(`${name}: no price, banned words, competitors, contact info`, () => {
      expect(src).not.toMatch(/\$\s?\d/);
      expect(src).not.toContain('$0');
      expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
      expect(src).not.toMatch(competitors);
      expect(src).not.toMatch(/[\w.]+@[\w.]+\.\w+/);
    });
  }
  it('partner pages use the partner form and co-brand', () => {
    for (const k of ['partners', 'peo', 'brokers']) expect(pages[k]).toContain('defaultInterest="partner"');
    expect(pages.partners).toMatch(/COBRAND|Your logo beside ours/);
  });
  it('peo: hidden under 5, logo beside ours, free pilot', () => {
    expect(pages.peo).toContain('hidden');
    expect(pages.peo).toContain('under 5');
    expect(pages.peo).toContain('Your logo beside ours');
    expect(pages.peo).toMatch(/free 90-day pilot|PILOT/i);
  });
  it('brokers: kit links', () => {
    for (const l of ['/work-one-pager', '/work/reporting', '/work/talks', '/work/launch']) expect(pages.brokers).toContain(l);
  });
  it('talks: no pitch line, talk form, no fake calendar', () => {
    expect(pages.talks).toContain('No pitch from the stage.');
    expect(pages.talks).toContain('defaultInterest="talk"');
    expect(pages.talks).toMatch(/Optional weekly group session/);
    expect(pages.talks).not.toMatch(/Weekly live group session/);
  });
  it('resources: links to every library item', () => {
    for (const l of ['/work/resources/playbook', '/work/reporting', '/work-one-pager', '/work/launch', '/work/pilot', '/work/cost', '/work/science', '/work/trust'])
      expect(pages.resources).toContain(l);
  });
  it('playbook: print button, 9+ chapters, decide form, privacy', () => {
    expect(pages.playbook).toMatch(/Print or save as PDF/);
    expect(pages.playbook).toContain('@media print');
    expect((pages.playbook.match(/<h2 class="wk-h2" id="ch\d"/g) || []).length).toBeGreaterThanOrEqual(9);
    expect(pages.playbook).toContain('defaultInterest="decide"');
    expect(pages.playbook).toContain('Lancet');
    expect(pages.playbook).toContain('US POINTER');
  });
});
