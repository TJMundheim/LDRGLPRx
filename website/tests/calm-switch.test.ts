import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../src/pages/calm-switch.astro');
const footer = read('../src/components/Footer.astro');

describe('/calm-switch page', () => {
  it('has title, Hum Break, and safety line', () => {
    expect(page).toContain('Your Calm Switch: the line between your gut and your brain');
    expect(page).toContain('The Hum Break');
    expect(page).toContain('Cold-water safety');
    expect(page).toContain('ask your doctor before cold exposure');
  });
  it('has all 9 practices', () => {
    for (const n of ['Hum Break', 'The Long Exhale', 'Chew to 32', 'Three Breaths Before the First Bite', 'Cold Splash', 'The 10-Minute Walk After a Meal', 'Car Concert', 'A Real Laugh', 'Lights-Out Exhale'])
      expect(page).toContain(`name: '${n}'`);
  });
  it('has identity line (page and shared footer)', () => {
    expect(page).toContain('identity and your dignity while you still have a choice');
    expect(footer).toContain('identity and your dignity while you still have a choice');
  });
  it('links out and obeys copy rules', () => {
    for (const h of ['/solutions/gut', '/solutions/nervous-system', '/work/program', '/consult']) expect(page).toContain(`href="${h}"`);
    expect(page).not.toMatch(/\$\s?\d|coming soon|workbook|amazon|, DC/i);
  });
  it('is linked from gut, nervous-system, and work/program', () => {
    for (const p of ['../src/pages/solutions/gut.astro', '../src/pages/solutions/nervous-system.astro', '../src/pages/work/program.astro'])
      expect(read(p)).toContain('href="/calm-switch"');
  });
});
