import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.astro') ? [p] : [];
  });
}
const files = [
  ...walk('src/pages/work'),
  'src/pages/work.astro',
  'src/pages/work-one-pager.astro',
  'src/components/WorkLeadForm.astro',
  'src/data/work.ts',
];

describe('At Work does not depend on the founder', () => {
  for (const f of files) {
    it(`${f} has no "Dr. TJ's team" or "Dr. TJ in the room"`, () => {
      const s = readFileSync(f, 'utf8');
      expect(s).not.toMatch(/Dr\. TJ(’|'|&rsquo;|\\u2019)s team/);
      expect(s).not.toMatch(/Dr\. TJ in the room/);
    });
  }
  it('home keeps the lunch-and-learn anchor with the new title', () => {
    const s = readFileSync('src/pages/work.astro', 'utf8');
    expect(s).toContain("'lunch-and-learn'");
    expect(s).toContain('A kickoff talk in the room');
    expect(s).toContain('trained My4MLife presenter');
  });
  it('talks page describes live, virtual and recorded delivery', () => {
    const s = readFileSync('src/pages/work/talks.astro', 'utf8');
    expect(s).toMatch(/trained My4MLife presenter/);
    expect(s).toMatch(/Recorded/);
  });
});
