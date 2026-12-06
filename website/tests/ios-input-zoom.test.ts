import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');

// iOS Safari zooms into any field under 16px and the page stays zoomed.
describe('iOS input zoom guard', () => {
  it('forces 16px on text fields inside a max-width 768px media block', () => {
    const start = css.indexOf('@media (max-width: 768px)', css.indexOf('iOS zooms'));
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start);
    expect(block).toContain('input:not([type="radio"]):not([type="checkbox"]):not([type="range"])');
    expect(block).toMatch(/select/);
    expect(block).toMatch(/textarea/);
    expect(block).toMatch(/font-size:\s*16px\s*!important/);
  });
});
