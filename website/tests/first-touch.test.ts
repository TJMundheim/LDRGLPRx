import { describe, it, expect } from 'vitest';
import { buildFirstTouch, readFirstTouch, recordFirstTouch } from '../src/scripts/first-touch';

const NOW = '2026-12-13T12:00:00.000Z';
const mem = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('buildFirstTouch', () => {
  it('facebook referrer with fbclid: host + click flag, no id value anywhere', () => {
    const ft = buildFirstTouch('https://www.my4mlife.com/?fbclid=IwAR0SECRETVALUE&utm_source=fb', 'https://l.facebook.com/l.php?u=x&h=abc', NOW);
    expect(ft.ref).toBe('l.facebook.com');
    expect(ft.click).toBe('fb');
    expect(ft.landing).toBe('/');
    expect(ft.at).toBe(NOW);
    expect(ft.v).toBe(1);
    expect(JSON.stringify(ft)).not.toContain('SECRETVALUE');
    expect(JSON.stringify(ft)).not.toContain('l.php');
  });
  it('never keeps the query string in landing; caps at 80', () => {
    expect(buildFirstTouch('https://x.com/go/glp-1?email=a@b.com#frag', '', NOW).landing).toBe('/go/glp-1');
    expect(buildFirstTouch('https://x.com/' + 'a'.repeat(200), '', NOW).landing.length).toBe(80);
  });
  it('keeps clean utms, drops bad or long ones', () => {
    const ft = buildFirstTouch('https://x.com/?utm_source=fb-ad_1.2&utm_medium=bad value&utm_campaign=' + 'a'.repeat(61) + '&utm_content=ok', '', NOW);
    expect(ft.utm_source).toBe('fb-ad_1.2');
    expect(ft.utm_medium).toBeUndefined();
    expect(ft.utm_campaign).toBeUndefined();
    expect(ft.utm_content).toBe('ok');
  });
  it('gclid and msclkid flags', () => {
    expect(buildFirstTouch('https://x.com/?gclid=abc', '', NOW).click).toBe('google');
    expect(buildFirstTouch('https://x.com/?msclkid=abc', '', NOW).click).toBe('ms');
  });
  it('direct and internal referrers', () => {
    expect(buildFirstTouch('https://x.com/', '', NOW).ref).toBe('direct');
    expect(buildFirstTouch('https://x.com/', 'https://www.my4mlife.com/foo?a=1', NOW).ref).toBe('internal');
    expect(buildFirstTouch('https://x.com/', 'https://my4mlife.com/', NOW).ref).toBe('internal');
    expect(buildFirstTouch('https://x.com/', 'https://shop.my4mlife.com/', NOW).ref).toBe('internal');
    expect(buildFirstTouch('https://x.com/', 'https://evilmy4mlife.com/', NOW).ref).toBe('evilmy4mlife.com');
    expect(buildFirstTouch('https://x.com/', 'not a url', NOW).ref).toBe('direct');
  });
});

describe('readFirstTouch / recordFirstTouch', () => {
  it('records once and reads back', () => {
    const s = mem();
    recordFirstTouch(s, 'https://x.com/a', 'https://google.com/', new Date(NOW));
    expect(readFirstTouch(s, Date.parse(NOW))?.ref).toBe('google.com');
  });
  it('second visit does not overwrite', () => {
    const s = mem();
    recordFirstTouch(s, 'https://x.com/a', 'https://google.com/', new Date(NOW));
    recordFirstTouch(s, 'https://x.com/b', 'https://l.facebook.com/', new Date(Date.parse(NOW) + 1000));
    expect(readFirstTouch(s, Date.parse(NOW))?.landing).toBe('/a');
  });
  it('expires after 90 days and is then replaced', () => {
    const s = mem();
    recordFirstTouch(s, 'https://x.com/a', '', new Date(NOW));
    const later = Date.parse(NOW) + 91 * 86400000;
    expect(readFirstTouch(s, later)).toBeNull();
    recordFirstTouch(s, 'https://x.com/b', '', new Date(later));
    expect(readFirstTouch(s, later)?.landing).toBe('/b');
  });
  it('null for missing, garbage, wrong shape', () => {
    expect(readFirstTouch(mem(), 0)).toBeNull();
    expect(readFirstTouch({ getItem: () => '{nope' }, 0)).toBeNull();
    expect(readFirstTouch({ getItem: () => '{"v":2}' }, 0)).toBeNull();
  });
  it('storage that throws never throws', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(() => recordFirstTouch(bad, 'https://x.com/', '', new Date(NOW))).not.toThrow();
    expect(readFirstTouch(bad, 0)).toBeNull();
  });
});

describe('glp1 body src', () => {
  it('includes src when present, omits when absent', async () => {
    const { buildGlp1Body } = await import('../src/data/glp1');
    const base = { skuId: 's', autoShip: true, answers: {}, health: {} as never, typedName: 'a', contact: { firstName: 'a', lastName: 'b', email: 'e', phone: 'p' }, consentVersion: 'v' };
    const src = buildFirstTouch('https://x.com/', '', NOW);
    expect(buildGlp1Body({ ...base, src }).src).toEqual(src);
    expect('src' in buildGlp1Body(base)).toBe(false);
  });
});
