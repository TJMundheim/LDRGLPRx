import { describe, it, expect } from 'vitest';
import { parseAttribution, attributionMetadata } from './attribution';

const GOOD = { v: 1, at: '2026-12-13T12:00:00.000Z', landing: '/go/glp-1', ref: 'l.facebook.com', utm_source: 'fb', utm_medium: 'paid', utm_campaign: 'dec', click: 'fb' };

describe('parseAttribution', () => {
  it('accepts a clean object', () => {
    expect(parseAttribution(GOOD)).toEqual({ at: GOOD.at, landing: '/go/glp-1', ref: 'l.facebook.com', utm_source: 'fb', utm_medium: 'paid', utm_campaign: 'dec', click: 'fb' });
  });
  it('drops unknown keys (incl. fbclid values and ids)', () => {
    const a = parseAttribution({ ...GOOD, fbclid: 'SECRET', email: 'a@b.com', extra: 'x' });
    expect(JSON.stringify(a)).not.toMatch(/SECRET|a@b\.com|extra/);
  });
  it('accepts direct and internal refs', () => {
    expect(parseAttribution({ ...GOOD, ref: 'direct' })?.ref).toBe('direct');
    expect(parseAttribution({ ...GOOD, ref: 'internal' })?.ref).toBe('internal');
  });
  it.each([
    ['full URL ref', { ref: 'https://l.facebook.com/l.php?u=1' }],
    ['ref with slash', { ref: 'a.com/x' }],
    ['ref with space', { ref: 'a b' }],
    ['landing with query', { landing: '/go?a=1' }],
    ['landing with hash', { landing: '/go#x' }],
    ['landing not starting with slash', { landing: 'go' }],
    ['landing too long', { landing: '/' + 'a'.repeat(100) }],
    ['bad click', { click: 'tiktok' }],
    ['bad at', { at: 'yesterday' }],
    ['non-string at', { at: 5 }],
  ])('rejects %s', (_n, patch) => {
    const a = parseAttribution({ ...GOOD, ...patch });
    if ('click' in patch) expect(a?.click).toBeUndefined();
    else expect(a).toBeUndefined();
  });
  it('drops bad or long utm values only', () => {
    const a = parseAttribution({ ...GOOD, utm_source: 'a b', utm_medium: 'x'.repeat(61), utm_campaign: 'ok-1.2_x', utm_content: 7 });
    expect(a?.utm_source).toBeUndefined();
    expect(a?.utm_medium).toBeUndefined();
    expect(a?.utm_campaign).toBe('ok-1.2_x');
    expect(a?.utm_content).toBeUndefined();
  });
  it('returns undefined for non-objects', () => {
    for (const v of [null, undefined, 'x', 5, [], true]) expect(parseAttribution(v)).toBeUndefined();
  });
});

describe('attributionMetadata', () => {
  it('maps to short stripe strings', () => {
    expect(attributionMetadata(parseAttribution(GOOD)!)).toEqual({
      src_ref: 'l.facebook.com', src_landing: '/go/glp-1', src_utm: 'fb/paid/dec', src_click: 'fb', src_at: GOOD.at,
    });
  });
  it('omits src_utm and src_click when none', () => {
    const m = attributionMetadata(parseAttribution({ at: GOOD.at, landing: '/', ref: 'direct' })!);
    expect(m).toEqual({ src_ref: 'direct', src_landing: '/', src_at: GOOD.at });
  });
  it('every value <= 100 chars', () => {
    const m = attributionMetadata(parseAttribution({ ...GOOD, utm_source: 'a'.repeat(60), utm_medium: 'b'.repeat(60), utm_campaign: 'c'.repeat(60) })!);
    for (const v of Object.values(m)) expect(v.length).toBeLessThanOrEqual(100);
  });
});
