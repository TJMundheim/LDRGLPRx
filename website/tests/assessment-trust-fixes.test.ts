import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DIAGNOSED_QUESTION } from '../src/data/audit-questions';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const assess = read('../src/pages/assessment.astro');
const layout = read('../src/layouts/BaseLayout.astro');

// Darice Strategies review, TJ approved 2026-12-03
// (docs/plan/darice-strategies-evaluation-2026-12-03.md, changes 2, 4, 6, 7).
describe('assessment trust fixes', () => {
  it('shows a logo-only header but keeps the footer and medical disclaimer', () => {
    expect(assess).toMatch(/<BaseLayout[^>]*\slogoOnlyNav/);
    expect(assess).not.toMatch(/<BaseLayout[^>]*\shideChrome/);
    expect(layout).toContain('{!hideChrome && (logoOnlyNav ? <LogoBar /> : <Navbar />)}');
    expect(layout).toContain("{!hideChrome && (footer === 'work' ? <WorkFooter audience={footerAudience} /> : <Footer />)}");
    expect(layout).toContain("{!hideChrome && footer !== 'work' && <MedicalDisclaimer />}");
    const bar = read('../src/components/LogoBar.astro');
    expect(bar.match(/<a /g)).toHaveLength(1);
    expect(bar).toContain('href="/"');
  });

  it('puts no urgency on people with a diagnosis', () => {
    expect(assess).not.toMatch(/time-sensitive|one path matters most/i);
    expect(DIAGNOSED_QUESTION.categoryNote).not.toMatch(/time-sensitive/i);
  });

  it('does not claim "no account" when finishing creates a free account', () => {
    expect(assess).not.toMatch(/no account required/i);
    expect(assess).toContain('ABOUT 7 MINUTES · FREE ACCOUNT<');
  });

  it('explains why gut and weight rank higher, only when one is listed', () => {
    expect(assess).toMatch(/id="results-top3-why" hidden/);
    expect(assess).toMatch(/t\.slug === 'gut' \|\| t\.slug === 'weight'/);
    // TJ's ranking rule (2026-07-13) is unchanged
    expect(assess).toContain("'gut-microbiome': 3");
    expect(assess).toContain("'weight-body-fat': 2");
  });
});
