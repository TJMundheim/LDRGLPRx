import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const join = read('../src/pages/work/join.astro');
const asm = read('../src/pages/assessment.astro');
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return s.slice(i, s.indexOf(b, i + a.length)); };

describe('/work/join page', () => {
  it('has top space under the fixed header', () => {
    expect(join).toMatch(/\.wj-top\s*\{[^}]*padding-top:\s*(?:[89]\d|1\d\d)px/);
    expect(join).toContain('wj-top');
  });
  it('lists what you get, without the lesson and the book', () => {
    expect(join).toContain('Your MindSpan Score and Brain Risk Map');
    expect(join).toContain('You keep it all');
    expect(join).not.toMatch(/2-minute lesson|Still You/);
  });
  it('asks for about 7 minutes (matches the assessment copy)', () => {
    expect(asm).toContain('about 7 minutes');
    expect(join).toMatch(/about 7 minutes/);
  });
  it('uses no banned words', () => {
    expect(join).not.toMatch(/Prot[eé]g|cohort|Zoom|Logbook|coming soon|\$\d/i);
  });
  it('family visitors do not see the company rewards list', () => {
    expect(join).toContain('wj-gets');
    expect(join).toMatch(/wj-gets[\s\S]*hidden = true/);
  });
});

describe('assessment: work and family visitors', () => {
  it('renders the At Work footer and swaps footers on a code, before paint', () => {
    expect(asm).toContain("import WorkFooter from '../components/WorkFooter.astro'");
    expect(asm).toContain('<WorkFooter audience="employee" />');
    expect(asm).toMatch(/:global\(\.work-visit \.footer\)[^{]*\{[^}]*display:\s*none/);
    expect(asm).toMatch(/:global\(\.work-visit \.medical-disclaimer\)/);
    expect(asm).toMatch(/:global\(\.wkf\)\s*\{\s*display:\s*none/);
    expect(asm).toMatch(/:global\(\.work-visit \.wkf\)\s*\{[^}]*display:\s*block/);
  });
  it('early script flags work-visit from the same codes', () => {
    const early = between(asm, "<script is:inline>\n  (function () { // work-visit", '</script>');
    expect(early).toContain("classList.add('work-visit')");
    for (const k of ['my4m_org', 'my4m_fam', 'my4m_rel']) expect(early).toContain(k);
  });
  it('has work-only wording with consumer wording kept as the default', () => {
    expect(asm).toContain('Results + book + logbook + app');
    expect(asm).toContain('Results + app');
    expect(asm).toContain('I agree to the terms (free account)');
    expect(asm).toContain('I agree to the Prot&eacute;g&eacute; terms (free account; no purchase required).');
  });
  it('keeps the consent id, version and recorded text unchanged', () => {
    expect(asm).toContain('id="field-protege-consent"');
    expect(asm).toContain("version: 'consent-protege-v1'");
    expect(asm).toContain("text: 'I agree to the Protégé terms (free account; no purchase required).'");
  });
  it('work results: email list, app button, quiet call link, no consumer links', () => {
    const w = between(asm, 'id="results-work-email"', '</div>');
    expect(w).toMatch(/results/i);
    expect(w).toMatch(/app sign-in/i);
    expect(w).toContain('The 32');
    expect(w).not.toMatch(/book|Logbook|Zoom|cohort|Prot/i);
    expect(asm).toContain('https://app.my4mlife.com/?from=work');
    expect(asm).toContain('Open your app');
    expect(asm).toContain('id="results-work-call"');
    expect(asm).toMatch(/isWork\(\)/);
  });
  it('work results hide consumer-only blocks via a work-visit class', () => {
    expect(asm).toMatch(/:global\(\.work-visit\) \.results-consumer-only[^{]*\{[^}]*display:\s*none/);
    expect(asm).toMatch(/results-coordinator-block results-consumer-only/);
  });
  it('solution links are not rendered for work visitors', () => {
    const h = between(asm, "var listEl = document.getElementById('results-top3-list')", 'Say plainly');
    expect(h).toMatch(/if \(isWork\(\)\) \{\s*return '<li><div class="top3-plain">/);
  });
  it('hides the next-step card and the diagnosis banner for work visitors', () => {
    expect(asm).toMatch(/:global\(\.work-visit \[data-next-step-card\]\)[^{]*\{[^}]*display:\s*none !important/);
    expect(asm).toMatch(/:global\(\.work-visit\) \.results-diag-banner[^{]*\{[^}]*display:\s*none !important/);
  });
  it('uses plain wording for the unchecked-terms error for work visitors', () => {
    expect(asm).toContain('Please agree to the terms to create your free account.');
    expect(asm).toMatch(/isWork\(\)\s*\?\s*'Please agree to the terms to create your free account\.'/);
    expect(asm).toContain('Please agree to the Protégé terms to continue.');
  });
  it('join: time line and button come before "What you get"', () => {
    const body = join.slice(join.indexOf('<h1>'));
    const g = body.indexOf('<h2>What you get</h2>');
    expect(body.indexOf('id="work-join-go"')).toBeGreaterThan(-1);
    expect(body.indexOf('id="work-join-go"')).toBeLessThan(g);
    expect(body.indexOf('wj-time')).toBeLessThan(g);
  });
  it('gates See My Results on a sex choice, re-checks on change, never dead-ends', () => {
    const up = between(asm, 'function updateProgress()', 'function highlightDiag');
    expect(up).toContain("var allDone = count >= total && diagnosed !== null && !!selectedSex();");
    expect(up).toContain('One more: choose Woman or Man at the top to continue');
    const ch = between(asm, "document.querySelectorAll('input[name=\"sex\"]')", 'function persist');
    expect(ch).toContain('updateProgress()');
    const sub = between(asm, "Please choose Woman or Man so", 'userSex = sexValue');
    expect(sub).toMatch(/getElementById\('questions-section'\); if \(qSec\) qSec\.hidden = false[\s\S]*scrollIntoView/);
  });
  it('capture and results clear the fixed header', () => {
    expect(asm).toMatch(/\.assess-capture\s*\{\s*scroll-margin-top:\s*96px/);
    expect(asm).toMatch(/\.assess-results\s*\{\s*scroll-margin-top:\s*96px/);
  });
  it('capture and results clear the 72px fixed header when they start at the top', () => {
    expect(asm).toMatch(/\.assess-capture\s*\{[^}]*padding:\s*calc\(72px \+ 2rem\) 0 64px/);
    expect(asm).toMatch(/\.assess-results\s*\{[^}]*padding:\s*calc\(72px \+ 2rem\) 0 64px/);
  });
  it('join: "What you get" has space above it', () => {
    expect(join).toMatch(/#wj-gets\s*\{[^}]*margin-top:\s*2\.5rem/);
  });
});
