import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { parseBrand, brandMessage, brandHeading, orgCodeToFetch, safeLogos, GENERIC_MSG } from '../src/scripts/work-join-brand';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../src/pages/work/join.astro');

describe('parseBrand', () => {
  it('accepts company and https logos', () => {
    expect(parseBrand({ company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', peoCompany: 'Peo', peoLogoUrl: 'https://my4mlife.com/p.png' }))
      .toEqual({ company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', peoCompany: 'Peo', peoLogoUrl: 'https://my4mlife.com/p.png' });
  });
  it('rejects bad shapes', () => {
    for (const b of [null, 'x', 5, [], {}, { company: 5 }, { company: '  ' }]) expect(parseBrand(b)).toBeNull();
  });
  it('drops foreign or tricky logo hosts, keeps the name', () => {
    for (const u of ['https://x.com/a.png', 'https://my4mlife.com.evil.com/a.png', 'https://evil.com/www.my4mlife.com/a.png', 'https://evil.my4mlife.com/a.png',
      'https://user@www.my4mlife.com/a.png', 'https://www.my4mlife.com:8443/a.png', 'https://www.my4mlife.com@evil.com/a.png', 'https://www.my4mlife.com/a b.png', 'https://www.my4mlife.com/' + 'a'.repeat(300)]) {
      expect(parseBrand({ company: 'Acme', logoUrl: u, peoCompany: 'P', peoLogoUrl: u })).toEqual({ company: 'Acme', peoCompany: 'P' });
    }
  });
  it('drops unsafe logo urls', () => {
    for (const u of ['http://x.com/a.png', 'javascript:alert(1)', 'https://www.my4mlife.com/a"b', "https://www.my4mlife.com/a'b", 'https://www.my4mlife.com/<a>', 'data:image/png;base64,AA', 5]) {
      expect(parseBrand({ company: 'Acme', logoUrl: u })).toEqual({ company: 'Acme' });
    }
  });
  it('ignores unknown fields', () => {
    expect(parseBrand({ company: 'Acme', hrEmail: 'a@b.c' })).toEqual({ company: 'Acme' });
  });
});

describe('text rules', () => {
  it('message names the company', () => {
    expect(brandMessage('Acme')).toBe('Acme is offering this free through My4MLife at Work.');
  });
  it('heading uses the name up to 40 chars', () => {
    expect(brandHeading('Acme')).toBe('Welcome, Acme team');
    expect(brandHeading('x'.repeat(40))).toBe('Welcome, ' + 'x'.repeat(40) + ' team');
    expect(brandHeading('x'.repeat(41))).toBe('Welcome');
  });
  it('generic wording is unchanged', () => {
    expect(GENERIC_MSG).toBe('Your company is offering this free through My4MLife at Work.');
    expect(page).toContain(GENERIC_MSG);
  });
});

describe('orgCodeToFetch guard', () => {
  it('valid company code fetches', () => {
    expect(orgCodeToFetch('?org=Acme')).toBe('acme');
    expect(orgCodeToFetch('?org=acme&src=talk-x')).toBe('acme');
  });
  it('family and partner never fetch', () => {
    expect(orgCodeToFetch('?org=acme&rel=partner')).toBeNull();
    expect(orgCodeToFetch('?org=acme&fam=abcd1234')).toBeNull();
    expect(orgCodeToFetch('?fam=abcd1234')).toBeNull();
  });
  it('missing or invalid code never fetches', () => {
    for (const s of ['', '?org=', '?org=a', '?org=has space', '?org=' + 'a'.repeat(33), '?org=a/b']) expect(orgCodeToFetch(s)).toBeNull();
  });
});

describe('safeLogos', () => {
  it('orders company then parent', () => {
    expect(safeLogos({ company: 'A', logoUrl: 'https://www.my4mlife.com/a', peoLogoUrl: 'https://my4mlife.com/p' })).toEqual(['https://www.my4mlife.com/a', 'https://my4mlife.com/p']);
    expect(safeLogos({ company: 'A' })).toEqual([]);
  });
});

describe('page wiring', () => {
  it('has hidden brand row and imports the module', () => {
    expect(page).toMatch(/id="wj-brand"[^>]*hidden/);
    expect(page).toContain('work-join-brand');
  });
  it('module never uses innerHTML and has a 3s abort and no-referrer', () => {
    const mod = read('../src/scripts/work-join-brand.ts');
    expect(mod).not.toMatch(/innerHTML|insertAdjacentHTML/);
    expect(mod).toContain('AbortController');
    expect(mod).toContain('3000');
    expect(mod).toContain('no-referrer');
  });
});

describe('join page branding is switched off until TJ confirms (2026-12-08)', () => {
  it('siteMode switch is off and the page only passes the API base when it is on', async () => {
    const { WORK_JOIN_BRANDING } = await import('../src/lib/siteMode');
    expect(WORK_JOIN_BRANDING).toBe(false);
    const { readFileSync } = await import('node:fs');
    const page = readFileSync(new URL('../src/pages/work/join.astro', import.meta.url), 'utf8');
    expect(page).toContain('data-api={WORK_JOIN_BRANDING ? API : undefined}');
  });
});
