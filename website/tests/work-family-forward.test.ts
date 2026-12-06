import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { readFamilyCode, FAM_KEY, FAM_RE } from '../src/lib/familyCode';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const mem = (init: Record<string, string> = {}) => {
  const m: Record<string, string> = { ...init };
  return { getItem: (k: string) => (k in m ? m[k] : null), setItem: (k: string, v: string) => { m[k] = v; }, removeItem: (k: string) => { delete m[k]; }, m };
};
const u = (s: string) => new URL('https://www.my4mlife.com' + s);

describe('readFamilyCode', () => {
  it('reads ?fam=, lowercases, stores in my4m_fam', () => {
    const st = mem();
    expect(FAM_KEY).toBe('my4m_fam');
    expect(readFamilyCode(u('/work/join?fam=AbCd-12'), st)).toBe('abcd-12');
    expect(st.m['my4m_fam']).toBe('abcd-12');
  });
  it('falls back to the stored code, rejects bad ones', () => {
    const st = mem({ my4m_fam: 'abcd1234' });
    expect(readFamilyCode(u('/assessment'), st)).toBe('abcd1234');
    for (const bad of ['abc', 'x'.repeat(41), 'a b c d', '<script>', 'a_b_c_d']) {
      expect(readFamilyCode(u('/assessment?fam=' + encodeURIComponent(bad)), st)).toBe('abcd1234');
    }
    expect(readFamilyCode(u('/assessment?fam=!!!!'), mem())).toBeNull();
  });
});

describe('/work/join forwards the family code', () => {
  const join = read('../src/pages/work/join.astro');
  const run = (search: string, stored: Record<string, string> = {}) => {
    const code = join.match(/<script is:inline>([\s\S]*?)<\/script>/)![1];
    const store = mem(stored);
    const els: Record<string, { href: string; textContent: string; innerHTML: string }> = {};
    const doc = { getElementById: (id: string) => (els[id] ??= { href: '', textContent: '', innerHTML: '' }) };
    new Function('location', 'sessionStorage', 'document', 'URLSearchParams', code)(
      { search }, store, doc, URLSearchParams);
    return { dest: els['work-join-go']?.href ?? '', store: store.m };
  };
  it('stores and forwards a valid fam', () => {
    const r = run('?fam=abcd1234');
    expect(r.dest).toBe('/assessment?fam=abcd1234');
    expect(r.store['my4m_fam']).toBe('abcd1234');
  });
  it('fam wins: org and rel are not forwarded and the stored org is cleared', () => {
    const r = run('?fam=abcd1234&org=test-co&rel=partner&src=talk-x', { my4m_org: 'test-co', my4m_rel: 'partner' });
    expect(r.dest).toBe('/assessment?fam=abcd1234&src=talk-x');
    expect(r.store['my4m_org']).toBeUndefined();
    expect(r.store['my4m_rel']).toBeUndefined();
  });
  it('invalid fam is dropped and the old org/rel behavior is unchanged', () => {
    expect(run('?fam=<x>&org=test-co').dest).toBe('/assessment?org=test-co');
    expect(run('?org=test-co&rel=partner').dest).toBe('/assessment?org=test-co&rel=partner');
  });
  it('a plain company link clears a stale family/partner tag left in the tab', () => {
    const r = run('?org=test-co', { my4m_fam: 'abcd1234', my4m_rel: 'partner' });
    expect(r.dest).toBe('/assessment?org=test-co');
    expect(r.store['my4m_fam']).toBeUndefined();
    expect(r.store['my4m_rel']).toBeUndefined();
    expect(run('?org=test-co&rel=partner', { my4m_fam: 'abcd1234' }).store['my4m_rel']).toBe('partner');
  });
  it('mirrors the lib regex', () => {
    expect(join).toContain(`var FAM_RE = ${FAM_RE.toString()};`);
  });
});

describe('/assessment inline helpers and POST', () => {
  const assess = read('../src/pages/assessment.astro');
  const helpers = (search: string, stored: Record<string, string> = {}) => {
    const fnSrc = (n: string) => assess.match(new RegExp(`function ${n}\\(\\) \\{[\\s\\S]*?\\n  \\}\\n`))![0];
    const store = mem(stored);
    const loc = { search, pathname: '/assessment' };
    const f = new Function('location', 'sessionStorage', 'URLSearchParams',
      `${fnSrc('relCode')}${fnSrc('famCode')}return { relCode, famCode };`);
    return { ...f(loc, store, URLSearchParams), store: store.m };
  };
  it('relCode returns partner only when exact, from the URL or storage', () => {
    expect(helpers('?rel=partner').relCode()).toBe('partner');
    expect(helpers('', { my4m_rel: 'partner' }).relCode()).toBe('partner');
    for (const bad of ['?rel=Partner', '?rel=spouse', '?rel=']) expect(helpers(bad).relCode()).toBe('');
    expect(helpers('', { my4m_rel: 'spouse' }).relCode()).toBe('');
  });
  it('famCode validates and falls back to storage', () => {
    expect(helpers('?fam=ABCD1234').famCode()).toBe('abcd1234');
    expect(helpers('', { my4m_fam: 'abcd1234' }).famCode()).toBe('abcd1234');
    expect(helpers('?fam=no').famCode()).toBe('');
    expect(assess).toContain(`var FAM_RE = ${FAM_RE.toString()};`);
  });
  it('sends rel and fam in the audit-complete POST, org untouched', () => {
    const body = assess.slice(assess.indexOf("fetch(apiBase + '/api/audit-complete'"));
    expect(body).toContain('rel: relCode() || undefined,');
    expect(body).toContain('fam: famCode() || undefined,');
    expect(body).toContain('org: orgCode() || undefined,');
  });
});
