import { describe, it, expect, vi } from 'vitest';
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: vi.fn(async () => undefined) }));
import { upsertContact } from '@my4mlife/contact-upsert';
import { recordAssessmentContact } from './contact';

const NOW = '2026-12-19T10:00:00.000Z';
async function run(extra: Record<string, unknown>) {
  const sent: any[] = [];
  await recordAssessmentContact({
    ddb: { send: async (c: any) => { sent.push(c.input); } }, table: 'Contact', contactId: 'c1', email: 'a@b.co',
    firstName: '', phone: '', top3: [], src: undefined, consent: null, aiComms: false, protege: false, now: NOW, ...extra,
  } as any);
  return sent;
}

describe('recordAssessmentContact: At Work label', () => {
  it('still marks everyone a Protégé via upsert', async () => {
    await run({});
    expect((upsertContact as any).mock.calls.at(-1)[1]).toMatchObject({ stage: 'protege', protege: true });
  });
  it('normal signup and parent invite write neither attribute', async () => {
    expect(await run({ workTrack: false, audience: 'employee' })).toEqual([]);
    expect(await run({ workTrack: false, audience: 'family' })).toEqual([]);
  });
  it('org: workSince once, company name relabels, org tag kept', async () => {
    const [w] = await run({ org: { orgCode: 'ex', company: 'Example Manufacturing', peoId: 'p' }, workTrack: false, audience: 'employee' });
    expect(w.UpdateExpression).toContain('#ws = if_not_exists(#ws, :ws)');
    expect(w.UpdateExpression).toContain('#wg = :wg');
    expect(w.ExpressionAttributeValues).toMatchObject({ ':ws': NOW, ':wg': 'Example Manufacturing', ':oc': 'ex', ':peo': 'p' });
  });
  it('demo org is labelled Demo company', async () => {
    const [w] = await run({ org: { orgCode: 'demo', company: 'Your company', peoId: 'demo' } });
    expect(w.ExpressionAttributeValues[':wg']).toBe('Demo company');
  });
  it('spouse/partner and reader get a set-once label, no org attributes', async () => {
    for (const [audience, label] of [['family', 'Spouses and partners'], ['partner', 'Spouses and partners'], ['reader', 'Book readers']]) {
      const [w] = await run({ workTrack: true, audience });
      expect(w.UpdateExpression).toBe('SET #ws = if_not_exists(#ws, :ws), #wg = if_not_exists(#wg, :wg)');
      expect(w.ExpressionAttributeValues[':wg']).toBe(label);
      expect(JSON.stringify(w)).not.toContain('orgCode');
    }
  });
});
