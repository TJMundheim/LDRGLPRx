import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/', import.meta.url).pathname;
function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = [
  ...walk(join(root, 'pages/work')),
  join(root, 'pages/work.astro'),
  ...readdirSync(join(root, 'components')).filter((f) => f.startsWith('Work')).map((f) => join(root, 'components', f)),
];

describe('At Work decisions 2026-12-07', () => {
  const banned = ['launch partner', 'run it for you', 'We test your company link', 'time is shown in the app'];
  for (const b of banned) {
    it(`no file contains "${b}"`, () => {
      const hits = files.filter((f) => readFileSync(f, 'utf8').toLowerCase().includes(b.toLowerCase()));
      expect(hits).toEqual([]);
    });
  }
  it('launch page is self-serve', () => {
    const s = readFileSync(join(root, 'pages/work/launch.astro'), 'utf8');
    expect(s).toContain('Launch it yourself, in a week.');
    expect(s).not.toContain('kickoff call');
  });
});
