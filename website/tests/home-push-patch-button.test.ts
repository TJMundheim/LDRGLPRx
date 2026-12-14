import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');

describe('homepage hero Push Patch button', () => {
  it('links straight to /go/push-patch right after the GLP button, with its own PostHog event', () => {
    const glp = src.indexOf('href="/go/glp-1" class="hp-glp1-btn"');
    const pp = src.indexOf('href="/go/push-patch" class="hp-glp1-btn"');
    expect(glp).toBeGreaterThan(-1);
    expect(pp).toBeGreaterThan(glp);
    expect(src).toContain("posthog.capture('hp_hero_push_patch')");
    expect(src).toContain('Push Patch options &rarr;');
  });
});
