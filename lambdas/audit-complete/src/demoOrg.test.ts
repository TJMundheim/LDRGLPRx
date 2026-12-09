import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isDemoOrg } from './demoOrg';
import { resolveOrg } from './orgs';
import { buildWorkWelcomeHtml } from './workWelcome';

const top3 = [{ id: 'sleep', label: 'Sleep', score: 3 }];
const base = { firstName: 'Pat', company: 'Your company', top3, breakdown: [], totalScore: 60, band: 'Moderate', src: 'demo', nextStep: false, bookUrl: 'https://b.example/b.pdf' };
const BLOCK = `<div style="margin:20px 0;padding:18px 22px;border:2px dashed #1a3656;border-radius:10px;background:#f7f9fc"><p style="color:#222;font-size:14px;line-height:1.55;margin:0">You just walked in your employees' shoes. <a href="https://www.my4mlife.com/work/reporting" style="color:#1a3656;font-weight:600">Now see what you'd get as the employer: the sample monthly report &rarr;</a></p></div>`;

describe('demo org', () => {
  it('isDemoOrg only matches demo', () => {
    expect(isDemoOrg('demo')).toBe(true);
    for (const v of ['loman', '', undefined, null, 'Demo ', 5]) expect(isDemoOrg(v as any)).toBe(false);
  });
  it('is registered with its own peoId and reads naturally', () => {
    expect(resolveOrg('demo')).toEqual({ orgCode: 'demo', company: 'Your company', peoId: 'demo' });
  });
  it('registry entry is one line', () => {
    expect(readFileSync(new URL('./orgs.ts', import.meta.url), 'utf8')).toContain("  demo: { company: 'Your company', peoId: 'demo' },\n");
  });
  it('non-demo email never has the block; demo = plain + exactly the block before the tagline', () => {
    const plain = buildWorkWelcomeHtml(base);
    expect(plain).not.toContain('walked in your employees');
    expect(buildWorkWelcomeHtml({ ...base, demo: false })).toBe(plain);
    const demo = buildWorkWelcomeHtml({ ...base, demo: true });
    const i = plain.indexOf('<p style="color:#666;font-size:13px;font-style:italic');
    expect(i).toBeGreaterThan(-1);
    expect(demo).toBe(plain.slice(0, i) + BLOCK + '\n' + plain.slice(i));
  });
  it('family and partner never get the block', () => {
    for (const audience of ['family', 'partner'] as const) {
      expect(buildWorkWelcomeHtml({ ...base, demo: true, audience })).not.toContain('walked in your employees');
    }
  });
  it('handler passes demo only into the welcome email', () => {
    const h = readFileSync(new URL('./handler.ts', import.meta.url), 'utf8');
    expect(h).toContain("from './demoOrg'");
    expect(h).toMatch(/isDemoOrg\(seeded\?\.orgCode \?\? org\?\.orgCode\)/);
    expect(h).toMatch(/buildWorkWelcomeHtml\(\{[^}]*demo[^}]*\}\)/);
  });
});
