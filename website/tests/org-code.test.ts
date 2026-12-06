import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { readOrgCode, ORG_KEY, ORG_RE } from '../src/lib/orgCode';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const mem = () => {
  const m: Record<string, string> = {};
  return { getItem: (k: string) => (k in m ? m[k] : null), setItem: (k: string, v: string) => { m[k] = v; }, m };
};
const u = (s: string) => new URL('https://www.my4mlife.com' + s);

describe('readOrgCode', () => {
  it('reads ?org=, lowercases, stores in my4m_org', () => {
    const st = mem();
    expect(readOrgCode(u('/assessment?org=ACME-1'), st)).toBe('acme-1');
    expect(st.m['my4m_org']).toBe('acme-1');
  });
  it('reads /work/<code>', () => {
    expect(readOrgCode(u('/work/Acme'), mem())).toBe('acme');
  });
  it('returns stored value when URL has none', () => {
    const st = mem(); st.setItem('my4m_org', 'acme');
    expect(readOrgCode(u('/assessment'), st)).toBe('acme');
  });
  it('rejects invalid codes and keeps the stored one', () => {
    const st = mem(); st.setItem('my4m_org', 'acme');
    for (const bad of ['a', 'x'.repeat(33), 'a b', 'a_b', '<script>']) {
      expect(readOrgCode(u('/assessment?org=' + encodeURIComponent(bad)), st)).toBe('acme');
    }
    expect(st.m['my4m_org']).toBe('acme');
    expect(readOrgCode(u('/assessment?org=!!'), mem())).toBeNull();
  });
  it('returns null with nothing', () => {
    expect(readOrgCode(u('/assessment'), mem())).toBeNull();
  });
});

describe('assessment inline org copy', () => {
  const assess = read('../src/pages/assessment.astro');
  it('uses the same regex and storage key as the lib', () => {
    expect(ORG_KEY).toBe('my4m_org');
    expect(assess).toContain(`var RE = ${ORG_RE.toString()};`);
    expect(assess).toContain("sessionStorage.setItem('my4m_org'");
    expect(assess).toContain("sessionStorage.getItem('my4m_org')");
  });
  it('sends org in the audit-complete POST and leaves src alone', () => {
    const body = assess.slice(assess.indexOf("fetch(apiBase + '/api/audit-complete'"));
    expect(body).toContain('org: orgCode() || undefined,');
    expect(body).toContain('src: eventSrc() || undefined,');
    expect(assess).toContain("new URLSearchParams(location.search).get('src')");
    expect(assess).toContain("sessionStorage.setItem('my4m_src', v)");
  });
});

describe('/work/join company link page', () => {
  const join = read('../src/pages/work/join.astro');
  it('stores a validated code, forwards to /assessment, shows the welcome line', () => {
    expect(join).toContain('Your company is offering this free through My4MLife at Work.');
    expect(join).toContain(`var RE = ${ORG_RE.toString()};`);
    expect(join).toContain("sessionStorage.setItem('my4m_org'");
    expect(join).toContain("'/assessment' + (qs");
    expect(join).not.toContain('setTimeout');
    expect(join).not.toContain('location.replace');
  });

  const run = (search: string) => {
    const code = join.match(/<script is:inline>([\s\S]*?)<\/script>/)![1];
    const store = mem();
    const els: Record<string, { href: string; textContent: string; innerHTML: string }> = {};
    const doc = { getElementById: (id: string) => (els[id] ??= { href: '', textContent: '', innerHTML: '' }) };
    new Function('location', 'sessionStorage', 'document', 'URLSearchParams', code)(
      { search }, store, doc, URLSearchParams);
    return { dest: els['work-join-go']?.href ?? '', store: store.m };
  };
  it('forwards org AND src (talk QR attribution reaches the assessment POST)', () => {
    expect(run('?org=Acme-Co&src=talk-acme-co')).toEqual({ dest: '/assessment?org=acme-co&src=talk-acme-co', store: { my4m_org: 'acme-co' } });
  });
  it('drops an invalid org but still forwards src; bare link goes to /assessment', () => {
    expect(run('?org=bad%20code!&src=talk-x').dest).toBe('/assessment?src=talk-x');
    expect(run('').dest).toBe('/assessment');
  });
});
