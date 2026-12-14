import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const src = readFileSync(new URL('../src/components/push-patch/PushPatchLanding.astro', import.meta.url), 'utf8');

describe('push-patch first-touch source', () => {
  it('reads the m4m-ft first touch from localStorage and sends it as payload.src', () => {
    expect(src).toContain("localStorage.getItem('m4m-ft')");
    expect(src).toMatch(/payload\.src\s*=/);
  });
  it('only keeps a v1 object no older than 90 days', () => {
    expect(src).toMatch(/\.v\s*===\s*1/);
    expect(src).toContain('90 * 86400000');
  });
});
