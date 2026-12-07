import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const p = readFileSync(new URL('../src/pages/work/program.astro', import.meta.url), 'utf8');

describe('/work/program small fixes', () => {
  it('rewards line keeps the MindSpan capital (no whole-line lowercase)', () => {
    expect(p).not.toMatch(/join\(', '\)\.toLowerCase\(\)/);
    expect(p).toMatch(/charAt\(0\)\.toLowerCase\(\)/);
  });
  it('year-round examples are labeled by month, not "Week 1" after "From week 19"', () => {
    expect(p).toMatch(/'January, week 1'/);
    expect(p).not.toMatch(/w: 'Week 1', t: 'Name the face/);
    expect(p).toMatch(/three real examples from January/);
  });
  it('sample week counts days for every row', () => {
    expect(p).toMatch(/<th scope="col">Days hit<\/th>/);
    expect(p).not.toMatch(/hit: '2,800'/);
  });
});
