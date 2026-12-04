import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const assess = readFileSync(new URL('../src/pages/assessment.astro', import.meta.url), 'utf8');
const block = assess.slice(assess.indexOf('id="results-cm-block"'), assess.indexOf('id="event-thanks"'));
const quiet = assess.slice(assess.indexOf('id="results-cm-quiet"'), assess.indexOf('results-disclaimer'));
const cmText = block + quiet;

describe('ConnectedMind step follows their linking guidelines', () => {
  it('is link-only: no iframe/embed/object anywhere near it', () => {
    expect(cmText).not.toMatch(/<(iframe|embed|object)/i);
    expect(assess).not.toMatch(/<(iframe|embed|object)\b/i);
  });
  it('uses plain anchors opening in a new tab with noopener', () => {
    for (const id of ['results-cm-link', 'results-cm-quiet-link']) {
      const m = assess.match(new RegExp(`<a id="${id}"[^>]*>`));
      expect(m, id).toBeTruthy();
      expect(m![0]).toContain('target="_blank"');
      expect(m![0]).toContain('rel="noopener"');
    }
  });
  it('sets href to CONNECTEDMIND_URL exactly, nothing appended', () => {
    expect(assess).toMatch(/cmLink\.href = CONNECTEDMIND_URL;/);
    expect(assess).toMatch(/cmQuietLink\.href = CONNECTEDMIND_URL;/);
    expect(assess).not.toMatch(/CONNECTEDMIND_URL\s*\+/);
    expect(assess).not.toMatch(/CONNECTEDMIND_URL\s*\)\s*\+/);
    expect(assess).not.toMatch(/CONNECTEDMIND_URL[^;\n]*(src=|org=|utm_)/);
    expect(assess).not.toMatch(/`[^`]*\$\{CONNECTEDMIND_URL\}/);
  });
  it('keeps the 988 line beside the main link', () => {
    const link = block.indexOf('id="results-cm-link"');
    const crisis = block.indexOf('href="tel:988"');
    expect(link).toBeGreaterThan(-1);
    expect(crisis).toBeGreaterThan(link);
  });
  it('stays hidden while the URL is empty', () => {
    expect(assess).toMatch(/var CONNECTEDMIND_URL = '';/);
    expect(assess).toMatch(/id="results-cm-block" hidden>/);
    expect(assess).toMatch(/id="results-cm-quiet" hidden>/);
    expect(assess).toMatch(/if \(CONNECTEDMIND_URL\) \{/);
  });
  it('does not imply ConnectedMind endorses My4MLife or make clinical claims for them', () => {
    expect(cmText).not.toMatch(/endorse|partner|official|affiliat|in association|powered by|approved by|recommended by|certified/i);
    expect(cmText).not.toMatch(/clinical-grade|clinically (validated|proven)|best tool|most accurate|validated|proven/i);
    expect(cmText).toContain('My4MLife does not diagnose or treat');
    expect(cmText).toContain('you\'ll be leaving My4MLife');
  });
});
