import { describe, it, expect, vi } from 'vitest';
import { validate } from './validate';
import { slugify, candidates } from './slug';
import { signup, type Deps } from './signup';
import { botCheck } from './http';
import { contactInput } from './contact';

const base = { kind: 'employer', company: 'Acme Bakery, Inc.', name: 'Jane Doe', email: 'Jane@Acme.com', consent: true, hp: '', t: 9000 };
const CODE_RE = /^[a-z0-9-]{2,32}$/;

function mem(seed: Record<string, any> = {}) {
  const items: Record<string, any> = { ...seed };
  const deps: Deps = {
    store: {
      get: async (c) => items[c],
      put: async (it) => { if (items[it.orgCode]) return 'exists'; items[it.orgCode] = it; return 'ok'; },
    },
    contact: vi.fn(async () => {}),
    mail: vi.fn(async () => {}),
    now: () => '2026-12-05T00:00:00.000Z',
  };
  return { items, deps };
}

describe('validate', () => {
  it('accepts a good employer body and normalizes', () => {
    const v: any = validate(base);
    expect(v.email).toBe('jane@acme.com');
    expect(v.company).toBe('Acme Bakery, Inc.');
    expect(v.kind).toBe('employer');
  });
  it.each([
    [{ kind: 'x' }], [{ company: '' }], [{ company: 'x'.repeat(81) }], [{ name: '' }], [{ email: 'nope' }],
    [{ consent: false }], [{ headcount: -3 }], [{ headcount: 'abc' }], [{ logoUrl: 'http://a.com/l.png' }], [{ logoUrl: 'javascript:alert(1)' }],
    [{ peoId: 'BAD CODE!' }], [{ company: 'Bad\u0000name' }],
  ])('rejects %j', (patch) => { expect(typeof validate({ ...base, ...patch })).toBe('string'); });
  it('accepts optional fields', () => {
    const v: any = validate({ ...base, headcount: '120', peoId: 'Acme-PEO', logoUrl: 'https://cdn.x.com/l.png' });
    expect(v.headcount).toBe(120); expect(v.peoId).toBe('acme-peo'); expect(v.logoUrl).toBe('https://cdn.x.com/l.png');
  });
});

describe('slug', () => {
  it('matches the org code regex', () => {
    expect(slugify('Acme Bakery, Inc.')).toBe('acme-bakery-inc');
    for (const n of ['A', '日本', '!!!', 'x'.repeat(90), '--a--b--']) expect(candidates(n, 3).every((c) => CODE_RE.test(c))).toBe(true);
  });
  it('suffixes candidates and stays within 32 chars', () => {
    const c = candidates('x'.repeat(90), 5);
    expect(c[0].length).toBeLessThanOrEqual(32);
    expect(c[1]).toMatch(/-2$/); expect(c.every((x) => x.length <= 32)).toBe(true);
  });
});

describe('botCheck', () => {
  it('flags honeypot and too-fast', () => {
    expect(botCheck({ hp: 'x', t: 9000 })).toBe('honeypot');
    expect(botCheck({ hp: '', t: 100 })).toBe('too-fast');
    expect(botCheck({ hp: '', t: 9000 })).toBeNull();
  });
});

describe('signup', () => {
  it('employer: writes a WorkOrg item with company-level fields only', async () => {
    const { items, deps } = mem();
    const r: any = await signup(validate(base) as any, deps);
    expect(r.orgCode).toBe('acme-bakery-inc');
    const it = items['acme-bakery-inc'];
    expect(it).toMatchObject({ orgCode: 'acme-bakery-inc', company: 'Acme Bakery, Inc.', peoId: 'acme-bakery-inc', active: true, hrEmail: 'jane@acme.com', createdAt: '2026-12-05T00:00:00.000Z' });
    expect(it).not.toHaveProperty('reward'); expect(it).not.toHaveProperty('reportsEnabled');
    expect(r.joinLink).toBe('https://www.my4mlife.com/work/join?org=acme-bakery-inc');
    expect(r.kitLink).toContain('/work/launch?');
    expect(r.kitLink).toContain('code=acme-bakery-inc');
    expect(r.peoLink).toBeUndefined();
  });
  it('same email+company returns the existing code, sends nothing twice', async () => {
    const { items, deps } = mem();
    await signup(validate(base) as any, deps);
    const r: any = await signup(validate({ ...base, email: 'JANE@acme.com' }) as any, deps);
    expect(r.orgCode).toBe('acme-bakery-inc'); expect(r.existing).toBe(true);
    expect(Object.keys(items)).toHaveLength(1);
    expect(deps.mail).toHaveBeenCalledTimes(2); // welcome + internal, first signup only
  });
  it('different signer, same company name gets a suffixed code', async () => {
    const { items, deps } = mem();
    await signup(validate(base) as any, deps);
    const r: any = await signup(validate({ ...base, email: 'bob@other.com' }) as any, deps);
    expect(r.orgCode).toBe('acme-bakery-inc-2'); expect(Object.keys(items)).toHaveLength(2);
  });
  it('peo: item is its own peoId, returns a client sign-up link', async () => {
    const { items, deps } = mem();
    const r: any = await signup(validate({ ...base, kind: 'peo', company: 'Heritage PEO', logoUrl: 'https://x.com/l.png' }) as any, deps);
    expect(items['heritage-peo']).toMatchObject({ peoId: 'heritage-peo', orgKind: 'peo', logoUrl: 'https://x.com/l.png' });
    expect(r.peoLink).toBe('https://www.my4mlife.com/work/start?peo=heritage-peo');
  });
  it('peo kit link prefills no code or company, only the PEO co-brand', async () => {
    const { deps } = mem();
    const r: any = await signup(validate({ ...base, kind: 'peo', company: 'Heritage PEO', logoUrl: 'https://x.com/l.png' }) as any, deps);
    expect(r.kitLink).toBe('https://www.my4mlife.com/work/launch?peo=Heritage%20PEO&logo=https%3A%2F%2Fx.com%2Fl.png#generator');
    expect(r.kitLink).not.toMatch(/code=|company=/);
    const again: any = await signup(validate({ ...base, kind: 'peo', company: 'Heritage PEO' }) as any, deps);
    expect(again.existing).toBe(true); expect(again.kitLink).not.toMatch(/code=|company=/);
  });
  it('peo item opts into its own monthly rollup with the signer email', async () => {
    const { items, deps } = mem();
    await signup(validate({ ...base, kind: 'peo', company: 'Heritage PEO' }) as any, deps);
    expect(items['heritage-peo']).toMatchObject({ peoReportEmail: 'jane@acme.com', peoReportsEnabled: true });
    await signup(validate(base) as any, deps);
    expect(items['acme-bakery-inc']).not.toHaveProperty('peoReportsEnabled');
  });
  it('employer under a PEO gets its name and https logo back and in the kit link', async () => {
    const { deps } = mem({ 'h-peo': { orgCode: 'h-peo', company: 'Heritage PEO', peoId: 'h-peo', active: true, orgKind: 'peo', logoUrl: 'https://x.com/l.png' }, 'bad-peo': { orgCode: 'bad-peo', company: 'Bad', peoId: 'bad-peo', active: true, orgKind: 'peo', logoUrl: 'javascript:alert(1)' } });
    const r: any = await signup(validate({ ...base, peoId: 'h-peo' }) as any, deps);
    expect(r.peoCompany).toBe('Heritage PEO'); expect(r.peoLogoUrl).toBe('https://x.com/l.png');
    expect(r.kitLink).toContain('&peo=Heritage%20PEO&logo=https%3A%2F%2Fx.com%2Fl.png');
    const r2: any = await signup(validate({ ...base, company: 'Q Co', peoId: 'bad-peo' }) as any, deps);
    expect(r2.peoLogoUrl).toBeUndefined(); expect(r2.kitLink).not.toContain('logo=');
    const r3: any = await signup(validate({ ...base, company: 'R Co' }) as any, deps);
    expect(r3.peoCompany).toBeUndefined();
  });
  it('employer under a known PEO takes its peoId; unknown or inactive PEO is ignored', async () => {
    const { items, deps } = mem({ 'heritage-peo': { orgCode: 'heritage-peo', company: 'Heritage PEO', peoId: 'heritage-peo', active: true, orgKind: 'peo' }, 'dead-peo': { orgCode: 'dead-peo', company: 'D', peoId: 'dead-peo', active: false } });
    await signup(validate({ ...base, peoId: 'heritage-peo' }) as any, deps);
    expect(items['acme-bakery-inc'].peoId).toBe('heritage-peo');
    await signup(validate({ ...base, company: 'Zed Co', peoId: 'ghost' }) as any, deps);
    expect(items['zed-co'].peoId).toBe('zed-co');
    await signup(validate({ ...base, company: 'Yak Co', peoId: 'dead-peo' }) as any, deps);
    expect(items['yak-co'].peoId).toBe('yak-co');
  });
  it('peoId pointing at a non-peo employer record is ignored', async () => {
    const { items, deps } = mem({ 'other-co': { orgCode: 'other-co', company: 'Other', peoId: 'other-co', active: true, orgKind: 'employer' }, 'plain-co': { orgCode: 'plain-co', company: 'Plain', peoId: 'plain-co', active: true } });
    const r: any = await signup(validate({ ...base, peoId: 'other-co' }) as any, deps);
    expect(items['acme-bakery-inc'].peoId).toBe('acme-bakery-inc'); expect(r.peoCompany).toBeUndefined();
    await signup(validate({ ...base, company: 'Zed Co', peoId: 'plain-co' }) as any, deps);
    expect(items['zed-co'].peoId).toBe('zed-co');
  });
  it('never claims a code reserved in the static ORGS registry', async () => {
    const { items, deps } = mem();
    const r: any = await signup(validate({ ...base, company: 'Fidelity Title' }) as any, deps);
    expect(r.orgCode).toBe('fidelity-title-2');
    expect(items['fidelity-title']).toBeUndefined();
    const l: any = await signup(validate({ ...base, company: 'Loman' }) as any, deps);
    expect(l.orgCode).toBe('loman-2');
    const t: any = await signup(validate({ ...base, company: 'Test Co' }) as any, deps);
    expect(t.orgCode).toBe('test-co-2');
  });
  it('writes the contact with source work-signup and consent, no health data; emails signer and internal', async () => {
    const { deps } = mem();
    await signup(validate(base) as any, deps);
    expect((deps.contact as any).mock.calls[0][0]).toMatchObject({ email: 'jane@acme.com', kind: 'employer' });
    const c = contactInput((deps.contact as any).mock.calls[0][0]);
    expect(c).toMatchObject({ email: 'jane@acme.com', firstName: 'Jane', lastName: 'Doe', source: 'work-signup' });
    expect(c.marketingConsent).toMatchObject({ status: 'opted_in', source: 'work-signup' });
    const mails = (deps.mail as any).mock.calls;
    const welcome = mails.find((m: any[]) => m[0] === 'jane@acme.com');
    expect(welcome[2]).toContain('/work/join?org=acme-bakery-inc');
    expect(welcome[2]).toContain('/work/launch');
    expect(welcome[2]).toContain("Don't lose your identity and your dignity while you still have a choice.");
    expect(welcome[2]).not.toMatch(/\$\s?\d|, DC|FDA/);
    expect(mails.some((m: any[]) => m[0] === 'drtj@my4mlife.com')).toBe(true);
  });
  it('contact or email failures do not fail the signup', async () => {
    const { deps } = mem();
    deps.contact = vi.fn(async () => { throw new Error('x'); });
    deps.mail = vi.fn(async () => { throw new Error('y'); });
    const r: any = await signup(validate(base) as any, deps);
    expect(r.orgCode).toBe('acme-bakery-inc');
  });
});
