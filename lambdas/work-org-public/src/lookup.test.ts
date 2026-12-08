import { describe, it, expect, vi } from 'vitest';
import { lookup } from './lookup';

const get = (m: Record<string, any>) => async (c: string) => m[c];
const keys = (r: any) => Object.keys(r.body).sort();

describe('lookup', () => {
  it('valid company', async () => {
    const r = await lookup('acme', get({ acme: { company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', active: true } }));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png' });
  });
  it('company with parent', async () => {
    const r = await lookup('acme', get({
      acme: { company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', peoId: 'peo1' },
      peo1: { company: 'Peo One', logoUrl: 'https://my4mlife.com/p.png', active: true },
    }));
    expect(r.body).toEqual({ company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', peoCompany: 'Peo One', peoLogoUrl: 'https://my4mlife.com/p.png' });
  });
  it('bad code 400', async () => {
    for (const c of ['A', 'ACME', 'a b', 'a'.repeat(33), '', 'x/y']) expect((await lookup(c, get({}))).status).toBe(400);
  });
  it('missing 404', async () => { expect((await lookup('nope', get({}))).status).toBe(404); });
  it('inactive 404', async () => {
    expect((await lookup('acme', get({ acme: { company: 'Acme', active: false } }))).status).toBe(404);
  });
  it('item without company 404', async () => {
    expect((await lookup('acme', get({ acme: { company: 5 } }))).status).toBe(404);
  });
  it('fallback ORGS hit, no logo', async () => {
    const r = await lookup('fidelity-title', get({}));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ company: 'Fidelity Title' });
  });
  it('fallback ORGS hit when the table item has no company (reward config only)', async () => {
    // GetItem with a projection returns {} for an item that has none of the projected attributes.
    for (const it of [{}, { peoId: 'fidelity-title' }]) {
      const r = await lookup('fidelity-title', get({ 'fidelity-title': it }));
      expect(r.status).toBe(200);
      expect(r.body).toEqual({ company: 'Fidelity Title' });
    }
  });
  it('fallback code inactive in table stays rejected', async () => {
    expect((await lookup('fidelity-title', get({ 'fidelity-title': { active: false } }))).status).toBe(404);
  });
  it('unsafe or foreign logos dropped, name stays', async () => {
    const bad = ['http://www.my4mlife.com/a.png', 'javascript:alert(1)', 'https://www.my4mlife.com/a".png', "https://www.my4mlife.com/a'.png", 'https://www.my4mlife.com/<a>', 'https://www.my4mlife.com/a b.png',
      'https://www.my4mlife.com/' + 'a'.repeat(300), 'https://x.com/a.png', 'https://my4mlife.com.evil.com/a.png', 'https://evil.com/www.my4mlife.com/a.png',
      'https://evil.my4mlife.com/a.png', 'https://user@www.my4mlife.com/a.png', 'https://www.my4mlife.com:8443/a.png', 'https://www.my4mlife.com@evil.com/a.png', 'https://WWW.EVIL.com/a.png', 5];
    for (const u of bad) {
      const r = await lookup('acme', get({ acme: { company: 'Acme', logoUrl: u } }));
      expect(r.body).toEqual({ company: 'Acme' });
    }
  });
  it('own-site logos accepted on both hosts, also for the parent', async () => {
    const r = await lookup('acme', get({ acme: { company: 'Acme', logoUrl: 'https://my4mlife.com/a.png', peoId: 'pp' }, pp: { company: 'P', logoUrl: 'https://www.my4mlife.com/p.png' } }));
    expect(r.body).toEqual({ company: 'Acme', logoUrl: 'https://my4mlife.com/a.png', peoCompany: 'P', peoLogoUrl: 'https://www.my4mlife.com/p.png' });
    const r2 = await lookup('acme', get({ acme: { company: 'Acme', peoId: 'pp' }, pp: { company: 'P', logoUrl: 'https://cdn.evil.com/p.png' } }));
    expect(r2.body).toEqual({ company: 'Acme', peoCompany: 'P' });
  });
  it('placeholder ORGS code (loman) is not branded from the registry', async () => {
    expect((await lookup('loman', get({}))).status).toBe(404);
    expect((await lookup('loman', get({ loman: {} }))).status).toBe(404);
  });
  it('loman with a real company in the table still works', async () => {
    const r = await lookup('loman', get({ loman: { company: 'Loman Realty', active: true } }));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ company: 'Loman Realty' });
  });
  it('no extra fields leak', async () => {
    const r = await lookup('acme', get({
      acme: { company: 'Acme', logoUrl: 'https://www.my4mlife.com/a.png', hrEmail: 'a@b.c', headcount: 5, signupKey: 'k', peoReportEmail: 'r@b.c', orgKind: 'employer', peoId: 'pp' },
      pp: { company: 'P', logoUrl: 'https://my4mlife.com/p.png', hrEmail: 'z@b.c', signupKey: 's' },
    }));
    expect(keys(r)).toEqual(['company', 'logoUrl', 'peoCompany', 'peoLogoUrl']);
    expect(JSON.stringify(r.body)).not.toMatch(/@|signupKey/);
  });
  it('parent inactive: no peo fields', async () => {
    const r = await lookup('acme', get({ acme: { company: 'Acme', peoId: 'pp' }, pp: { company: 'P', active: false } }));
    expect(r.body).toEqual({ company: 'Acme' });
  });
  it('trims company to 80 chars', async () => {
    const r = await lookup('acme', get({ acme: { company: 'x'.repeat(100) } }));
    expect((r.body as any).company).toHaveLength(80);
  });
  it('self peoId does not fetch parent', async () => {
    const g = vi.fn(get({ acme: { company: 'Acme', peoId: 'acme' } }));
    await lookup('acme', g);
    expect(g).toHaveBeenCalledTimes(1);
  });
  it('dynamo throws -> 503', async () => {
    const r = await lookup('acme', async () => { throw new Error('x'); });
    expect(r.status).toBe(503);
    expect(r.body).toEqual({});
  });
});
