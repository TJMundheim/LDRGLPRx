import { describe, it, expect, vi } from 'vitest';
import { run, type Deps } from './run';

const win = { start: '2026-12-01', end: '2026-12-31' };
const mk = (id: string, n: number) => Array.from({ length: n }, (_, i) => `${id}${i}`);
const members = [...mk('a', 5), ...mk('b', 5), ...mk('c', 2)].map(u => ({ userId: u, teamId: u[0] }));
const teams = [{ teamId: 'a', name: 'Alpha', joinCode: 'AAAAAA' }, { teamId: 'b', name: 'Beta', joinCode: 'BBBBBB' }, { teamId: 'c', name: 'Gamma', joinCode: 'CCCCCC' }];
// texas = total steps / 200 per person, averaged: a = 200 miles, b = 600 miles
const rows = [...mk('a', 5).map(u => ({ userId: u, dateActionId: '2026-12-02#count-steps', value: 40000 })), ...mk('b', 5).map(u => ({ userId: u, dateActionId: '2026-12-02#count-steps', value: 120000 }))];

function deps(over: Partial<Deps> = {}): Deps & { sent: any[]; logs: string[] } {
  const sent: any[] = [], logs: string[] = [];
  return {
    sent, logs, sendEnabled: true, metric: 'texas', window: win,
    orgs: async () => ['demo-co'],
    loadOrg: async () => ({ teams, members }),
    rows: async () => rows as never,
    contact: async (id) => (id === 'a1' ? { email: 'fam@x.com', familyTag: 'f' } : id === 'a2' ? { email: 'out@x.com', emailOptOut: true } : id === 'a3' ? {} : { email: `${id}@x.com` }),
    send: async (to, subject, html) => { sent.push({ to, subject, html }); },
    log: (l) => { logs.push(l); },
    ...over,
  };
}

describe('run', () => {
  it('does nothing unless metric is texas', async () => {
    const d = deps({ metric: 'steps' });
    expect(await run(d)).toMatchObject({ sent: 0 });
    expect(d.sent).toEqual([]);
  });
  it('emails members of ranked teams only; skips family, opt-out, no email, warming-up teams', async () => {
    const d = deps();
    const r = await run(d);
    const to = d.sent.map(s => s.to).sort();
    expect(to).toEqual(['a0@x.com', 'a4@x.com', 'b0@x.com', 'b1@x.com', 'b2@x.com', 'b3@x.com', 'b4@x.com']);
    expect(r.sent).toBe(7);
    expect(d.sent.some(s => /^c/.test(s.to))).toBe(false);
  });
  it('email content never has join codes or user ids', async () => {
    const d = deps(); await run(d);
    const all = JSON.stringify(d.sent.map(s => s.html));
    expect(all).not.toMatch(/AAAAAA|BBBBBB|CCCCCC/);
    expect(d.sent.find(s => s.to === 'b0@x.com').html).toContain('#1 of 2');
  });
  it('dry run sends nothing and logs counts without emails', async () => {
    const send = vi.fn();
    const d = deps({ sendEnabled: false, send });
    const r = await run(d);
    expect(send).not.toHaveBeenCalled();
    expect(r).toMatchObject({ sent: 0, eligible: 7 });
    const log = d.logs.join(' ');
    expect(log).toContain('eligible');
    expect(log).not.toMatch(/@|Alpha|Beta/);
  });
  it('one failure does not stop the rest', async () => {
    let n = 0;
    const d = deps({ send: async () => { if (n++ === 0) throw new Error('x@y.com boom'); } });
    const r = await run(d);
    expect(r.sent).toBe(6);
    expect(d.logs.join(' ')).not.toContain('@');
  });
});

describe('run dedupe', () => {
  it('a user listed twice (two teams) gets one email, from their first team; shared addresses get one', async () => {
    const mem = [...members, { userId: 'b0', teamId: 'a' }, { userId: 'a0', teamId: 'b' }];
    const d = deps({ loadOrg: async () => ({ teams, members: mem }),
      contact: async (id) => ({ email: id === 'a4' ? 'A0@x.com' : `${id}@x.com` }) });
    await run(d);
    const to = d.sent.map(s => s.to.toLowerCase());
    expect(to.filter(t => t === 'a0@x.com')).toHaveLength(1);
    expect(to.filter(t => t === 'b0@x.com')).toHaveLength(1);
    expect(d.sent.find(s => s.to === 'b0@x.com').html).toContain('#1 of 2');
    expect(new Set(to).size).toBe(to.length);
  });
});
