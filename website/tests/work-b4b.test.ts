import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pages: Record<string, string> = {
  caregivers: read('../src/pages/work/caregivers.astro'),
  faq: read('../src/pages/work/faq.astro'),
  'small-teams': read('../src/pages/work/for/small-teams.astro'),
  'frontline-and-shift': read('../src/pages/work/for/frontline-and-shift.astro'),
  'midlife-workforce': read('../src/pages/work/for/midlife-workforce.astro'),
  index: read('../src/pages/work/for/index.astro'),
};
const competitors = /Wellable|CoreHealth|Woliba|Wellness360|NeuroAcademy|BetterBrain|GoMo|CogniFit|Total Brain|Unmind|Headspace|MindWell|Personify|Castlight|Virgin Pulse/i;

describe('work b4b pages', () => {
  for (const [name, src] of Object.entries(pages)) {
    describe(name, () => {
      it('uses WorkLayout employer, canonical, description', () => {
        expect(src).toContain('<WorkLayout');
        expect(src).toContain('audience="employer"');
        expect(src).toMatch(/canonical="https:\/\/www\.my4mlife\.com\/work/);
        expect(src).toMatch(/description="[^"]{20,}"/);
      });
      it('no price, banned strings or competitors', () => {
        expect(src).not.toMatch(/\$\s?\d/);
        expect(src).not.toContain('$0');
        expect(src).not.toMatch(/coming soon|FDA-approved|retatrutide|, DC|workbook/i);
        expect(src).not.toMatch(competitors);
      });
      it('has a next step', () => {
        expect(src).toMatch(/WorkLeadForm|\/work\/pilot/);
      });
    });
  }
  it('faq has FAQPage JSON-LD, free pilot, no Spanish', () => {
    expect(pages.faq).toContain('FAQPage');
    expect(pages.faq).toContain('<details');
    expect(pages.faq).toMatch(/free 90-day pilot/i);
    expect(pages.faq).not.toMatch(/Spanish/i);
    expect(pages.faq).not.toMatch(/HIPAA-certified/);
  });
  it('midlife page prints no age range', () => {
    expect(pages['midlife-workforce']).not.toMatch(/\b\d{2}\s?(-|to|–)\s?\d{2}\b/);
    expect(pages['midlife-workforce']).toContain("disease of middle age");
  });
  it('caregivers is education, not diagnosis, with the pilot form', () => {
    expect(pages.caregivers).toMatch(/not a diagnosis|not diagnosis/);
    expect(pages.caregivers).toContain('defaultInterest="pilot"');
  });
  it('frontline has no text-message promises', () => {
    expect(pages['frontline-and-shift']).not.toMatch(/\bSMS\b|text reminder|text message/i);
    expect(pages['frontline-and-shift']).toContain('QR');
  });
  it('small teams says one week', () => {
    expect(pages['small-teams']).toContain('in a week');
  });
  it('for index links to three pages', () => {
    for (const s of ['small-teams', 'frontline-and-shift', 'midlife-workforce']) expect(pages.index).toContain(`/work/for/${s}`);
  });
});
