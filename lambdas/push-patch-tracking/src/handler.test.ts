import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createHmac } from 'crypto';

const { s3Send, ddbSend, ssmSend, lamSend } = vi.hoisted(() => ({ s3Send: vi.fn(), ddbSend: vi.fn(), ssmSend: vi.fn(), lamSend: vi.fn() }));
vi.mock('@aws-sdk/client-s3', () => ({ S3Client: class { send = s3Send }, GetObjectCommand: class { constructor(public input: unknown) {} } }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: ddbSend }) },
  ScanCommand: class { constructor(public input: any) {} },
  GetCommand: class { constructor(public input: any) {} },
  UpdateCommand: class { constructor(public input: any) {} },
}));
vi.mock('@aws-sdk/client-ssm', () => ({ SSMClient: class { send = ssmSend }, GetParameterCommand: class { constructor(public input: unknown) {} } }));
vi.mock('@aws-sdk/client-lambda', () => ({ LambdaClient: class { send = lamSend }, InvokeCommand: class { constructor(public input: any) {} } }));
vi.mock('./parse', () => ({ parseTrackingEmail: vi.fn() }));

import { parseTrackingEmail } from './parse';
import { handler } from './handler';

const SECRET = 'test-secret';
const ok = { ok: true, firstName: 'Ronda', lastName: 'Christian', trackingNumber: '1Z999AA10123456784', carrier: 'UPS', fromSupplier: true };
const event = { Records: [{ ses: { mail: { messageId: 'mid1', commonHeaders: { subject: 'FW: TRACKING - Ronda Christian' } } } }] };
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const enc = (contactId: string, extra = {}) => ({ contactId, sk: `encounter#pp-${contactId}`, state: 'script-written', sku: 'push-patch-nad-ghk', decidedAt: daysAgo(6), genesisOrderSentAt: daysAgo(5), ...extra });
const rec = (first: string, last: string) => ({ demographics: { firstName: first, lastName: last, email: `${first}@x.test` } });
const sent = () => lamSend.mock.calls.map((c) => JSON.parse(Buffer.from(c[0].input.Payload).toString()));

function db(encs: any[], recs: Record<string, any>, updateErr?: Error) {
  ddbSend.mockImplementation(async (cmd: any) => {
    if (cmd.input.FilterExpression !== undefined) return { Items: cmd.input.ExpressionAttributeNames ? encs.filter((e) => e.sk.startsWith('encounter#pp-')) : encs }; // the order scan is pp- only
    if (cmd.input.UpdateExpression) { if (updateErr) throw updateErr; return {}; }
    return { Item: recs[cmd.input.Key.contactId] };
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  process.env.MAIL_BUCKET = 'bkt'; process.env.SHIP_ADMIN_URL = 'https://ship.test/api/push-patch-ship';
  s3Send.mockResolvedValue({ Body: { transformToString: async () => 'raw' } });
  ssmSend.mockResolvedValue({ Parameter: { Value: SECRET } });
  lamSend.mockResolvedValue({});
  vi.mocked(parseTrackingEmail).mockResolvedValue(ok as any);
  vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('push-patch-tracking handler', () => {
  it('reads S3 at push-patch-tracking/<messageId>', async () => {
    db([], {}); await handler(event as any);
    expect(s3Send.mock.calls[0][0].input).toEqual({ Bucket: 'bkt', Key: 'push-patch-tracking/mid1' });
  });
  it('one match -> stamps conditionally and emails patient from support', async () => {
    db([enc('c1')], { c1: rec('ronda', 'CHRISTIAN') });
    await handler(event as any);
    const upd = ddbSend.mock.calls.map((c) => c[0].input).find((i) => i.UpdateExpression);
    expect(upd.ConditionExpression).toBe('attribute_not_exists(trackingNumber) AND #st = :s');
    expect(upd.Key).toEqual({ contactId: 'c1', sk: 'encounter#pp-c1' });
    expect(upd.ExpressionAttributeValues[':t']).toBe(ok.trackingNumber);
    const m = sent(); expect(m).toHaveLength(2); // patient + FYI
    expect(m[0]).toMatchObject({ kind: 'info', from: 'support', to: 'ronda@x.test' });
    expect(m[0].html).toContain(ok.trackingNumber);
  });
  it('accent-insensitive match', async () => {
    vi.mocked(parseTrackingEmail).mockResolvedValue({ ...ok, firstName: 'Jose', lastName: 'Garcia' } as any);
    db([enc('c1')], { c1: rec('José', 'García') });
    await handler(event as any);
    expect(sent()[0].to).toBe('José@x.test');
  });
  it('duplicate (conditional check failure) -> no email', async () => {
    db([enc('c1')], { c1: rec('Ronda', 'Christian') }, Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }));
    await handler(event as any);
    expect(lamSend).not.toHaveBeenCalled();
  });
  it('zero matches -> TJ email, no links', async () => {
    db([enc('c1')], { c1: rec('Other', 'Person') });
    await handler(event as any);
    const m = sent(); expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ from: 'drtj', to: 'drtj@my4mlife.com' });
    expect(m[0].subject).toContain('Tracking needs your click');
    expect(m[0].text).toContain(ok.trackingNumber);
    expect(m[0].html).not.toContain('sig=');
  });
  it('two matches (different patients) -> TJ email with two verifiable signed links', async () => {
    db([enc('c1'), enc('c2')], { c1: rec('Ronda', 'Christian'), c2: rec('Ronda', 'Christian') });
    await handler(event as any);
    const m = sent(); expect(m).toHaveLength(1);
    const links = [...m[0].text.matchAll(/https:\/\/ship\.test\/api\/push-patch-ship\?\S+/g)].map((x) => new URL(x[0]));
    expect(links).toHaveLength(2);
    for (const u of links) {
      const q = u.searchParams; const [c, s, t, k, e] = ['c', 's', 't', 'k', 'e'].map((x) => q.get(x)!);
      expect(createHmac('sha256', SECRET).update(`${c}|${s}|${t}|${k}|${e}`).digest('hex')).toBe(q.get('sig'));
      const days = (Number(e) * 1000 - Date.now()) / 86400000; expect(days).toBeGreaterThan(6.9); expect(days).toBeLessThanOrEqual(7);
    }
    expect(m[0].text).toContain('Ronda C.');
  });
  it('non-supplier -> nothing sent', async () => {
    vi.mocked(parseTrackingEmail).mockResolvedValue({ ok: false, reason: 'not-supplier' });
    await handler(event as any);
    expect(lamSend).not.toHaveBeenCalled(); expect(ddbSend).not.toHaveBeenCalled();
  });
  it('supplier non-tracking reply (invoice/confirmation) -> nothing sent', async () => {
    vi.mocked(parseTrackingEmail).mockResolvedValue({ ok: false, reason: 'not-tracking' });
    await handler(event as any);
    expect(lamSend).not.toHaveBeenCalled(); expect(ddbSend).not.toHaveBeenCalled();
  });
  it('parse failure -> TJ email with subject and reason', async () => {
    vi.mocked(parseTrackingEmail).mockResolvedValue({ ok: false, reason: 'no-tracking' });
    await handler(event as any);
    const m = sent(); expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ from: 'drtj', to: 'drtj@my4mlife.com' });
    expect(m[0].subject).toContain("Couldn't read a Novo tracking email");
    expect(m[0].text).toContain('FW: TRACKING - Ronda Christian'); expect(m[0].text).toContain('no-tracking');
  });
  it('test orders are never matched (scan filters them out, and stray ones are dropped)', async () => {
    db([enc('c1', { testOrder: true })], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    const scan = ddbSend.mock.calls.map((c) => c[0].input).find((i) => String(i.FilterExpression).includes('#st'));
    expect(scan.FilterExpression).toContain('testOrder');
    expect(sent()[0].subject).toContain('Tracking needs your click'); // zero matches, no patient email
    expect(sent()[0].from).toBe('drtj');
  });
  it('never logs names, emails or tracking numbers', async () => {
    db([enc('c1')], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    const logged = JSON.stringify([...(console.log as any).mock.calls, ...(console.error as any).mock.calls]);
    for (const s of ['Ronda', 'Christian', '1Z999', '@x.test']) expect(logged).not.toContain(s);
  });
  it('tracking number already on an order (repeat delivery) -> no email to anyone', async () => {
    ddbSend.mockImplementation(async (cmd: any) => {
      if (String(cmd.input.FilterExpression).includes('trackingNumber = :t')) return { Items: [enc('c1', { trackingNumber: ok.trackingNumber })] };
      if (cmd.input.FilterExpression !== undefined) return { Items: [] };
      return { Item: undefined };
    });
    await handler(event as any);
    expect(lamSend).not.toHaveBeenCalled();
  });
  it('send failure after stamping -> unstamps this number and throws a sanitized error', async () => {
    db([enc('c1')], { c1: rec('Ronda', 'Christian') });
    lamSend.mockResolvedValue({ FunctionError: 'Unhandled' });
    await expect(handler(event as any)).rejects.toThrow('push-patch-tracking failed (Error)');
    const upd = ddbSend.mock.calls.map((c) => c[0].input).filter((i) => i.UpdateExpression);
    expect(upd).toHaveLength(2);
    expect(upd[1].UpdateExpression).toContain('REMOVE trackingNumber');
    expect(upd[1].ConditionExpression).toBe('trackingNumber = :t');
    const logged = JSON.stringify((console.error as any).mock.calls);
    for (const x of ['Ronda', '1Z999', '@x.test']) expect(logged).not.toContain(x);
  });
  it('FYI to TJ after auto-send: short subject, carrier + tracking in body', async () => {
    db([enc('c1')], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    const m = sent(); expect(m).toHaveLength(2);
    expect(m[1]).toMatchObject({ from: 'drtj', to: 'drtj@my4mlife.com', subject: 'Tracking sent: Ronda C.' });
    expect(m[1].text).toContain(`UPS ${ok.trackingNumber} sent to Ronda C.`);
  });
  it('FYI failure does not fail the Lambda or unstamp', async () => {
    db([enc('c1')], { c1: rec('Ronda', 'Christian') });
    lamSend.mockResolvedValueOnce({}).mockResolvedValueOnce({ FunctionError: 'Unhandled' });
    await handler(event as any);
    const upd = ddbSend.mock.calls.map((c) => c[0].input).filter((i) => i.UpdateExpression);
    expect(upd).toHaveLength(1);
    expect(JSON.stringify((console.error as any).mock.calls)).not.toContain('Ronda');
  });
  it('scan requires genesisOrderSentAt within the last 30 days', async () => {
    db([], {}); await handler(event as any);
    const scan = ddbSend.mock.calls.map((c) => c[0].input).find((i) => String(i.FilterExpression).includes('#st'));
    expect(scan.FilterExpression).toContain('genesisOrderSentAt');
  });
  it('encounters without genesisOrderSentAt or older than 30 days are excluded', async () => {
    db([enc('c1', { genesisOrderSentAt: undefined }), enc('c1', { sk: 'encounter#pp-old', genesisOrderSentAt: daysAgo(45) })], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    expect(sent()[0].subject).toContain('Tracking needs your click');
    expect(ddbSend.mock.calls.some((c) => c[0].input.UpdateExpression)).toBe(false);
  });
  it('Paul-like: legacy parent (old) + refill child (recent), same patient -> auto-sends to the child', async () => {
    const parent = enc('c1', { sk: 'encounter#pp-cs_live_old', genesisOrderSentAt: daysAgo(40) });
    const child = enc('c1', { sk: 'encounter#pp-rf-in_new', genesisOrderSentAt: daysAgo(3) });
    db([parent, child], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    const upd = ddbSend.mock.calls.map((c) => c[0].input).find((i) => i.UpdateExpression);
    expect(upd.Key).toEqual({ contactId: 'c1', sk: 'encounter#pp-rf-in_new' });
    expect(sent()[0]).toMatchObject({ from: 'support', to: 'Ronda@x.test' });
  });
  it('same patient, two recent orders -> oldest genesisOrderSentAt first', async () => {
    const a = enc('c1', { sk: 'encounter#pp-new', genesisOrderSentAt: daysAgo(2) });
    const b = enc('c1', { sk: 'encounter#pp-oldest', genesisOrderSentAt: daysAgo(10) });
    db([a, b], { c1: rec('Ronda', 'Christian') });
    await handler(event as any);
    const upd = ddbSend.mock.calls.map((c) => c[0].input).find((i) => i.UpdateExpression);
    expect(upd.Key.sk).toBe('encounter#pp-oldest');
  });
  it('two different contactIds with the same name -> review, no stamp', async () => {
    db([enc('c1'), enc('c2')], { c1: rec('Ronda', 'Christian'), c2: rec('Ronda', 'Christian') });
    await handler(event as any);
    expect(sent()).toHaveLength(1); expect(sent()[0].subject).toContain('Tracking needs your click');
    expect(ddbSend.mock.calls.some((c) => c[0].input.UpdateExpression)).toBe(false);
  });
  it('same tracking email processed twice -> one stamp, one patient email', async () => {
    const stamped: any[] = [];
    ddbSend.mockImplementation(async (cmd: any) => {
      const i = cmd.input;
      if (String(i.FilterExpression).includes('trackingNumber = :t')) return { Items: stamped.map((t) => enc('c1', { trackingNumber: t })) };
      if (i.FilterExpression !== undefined) return { Items: stamped.length ? [] : [enc('c1')] };
      if (i.UpdateExpression) { stamped.push(i.ExpressionAttributeValues[':t']); return {}; }
      return { Item: rec('Ronda', 'Christian') };
    });
    await handler(event as any); await handler(event as any);
    expect(stamped).toHaveLength(1);
    expect(sent().filter((m) => m.from === 'support')).toHaveLength(1);
  });
});

describe('patch set from a GLP super stack', () => {
  const REF = 'cs_live_a1B2c3D4e5F6g7H8i9';
  const first = (c: string, extra = {}) => ({ contactId: c, sk: `encounter#g1-${REF}`, lane: 'glp1', state: 'script-written', sku: 'glp1-sema-super', decidedAt: daysAgo(6), genesisOrderSentAt: daysAgo(5), patchOrderAt: daysAgo(5), patchOrderRef: REF, ...extra });
  const refill = (c: string, extra = {}) => ({ contactId: c, sk: 'encounter#rx-rf-in_1AbCdEfGhIjKlMnO', lane: 'glp1', state: 'pharmacy-order-pending', sku: 'glp1-sema-super', patchOrderAt: daysAgo(3), patchOrderRef: 'in_1AbCdEfGhIjKlMnO', ...extra });
  const people = { c1: rec('Ronda', 'Christian'), c2: rec('Ronda', 'Christian') };
  const updates = () => ddbSend.mock.calls.map((c) => c[0].input).filter((i) => i.UpdateExpression);
  const notice = (refs?: string[]) => vi.mocked(parseTrackingEmail).mockResolvedValue({ ...ok, ...(refs ? { refs } : {}) } as any);
  const review = () => { expect(updates()).toEqual([]); const m = sent(); expect(m).toHaveLength(1); expect(m[0]).toMatchObject({ to: 'drtj@my4mlife.com', subject: 'Tracking needs your click' }); return m[0]; };

  it.each([['first box', first], ['refill box', refill]])('%s: stamps patch-only fields once, emails the patient once, never says the medicine is inside', async (_n, make) => {
    const e = make('c1'); db([e], people);
    await handler(event as any);
    expect(updates()).toHaveLength(1);
    expect(updates()[0]).toMatchObject({ Key: { contactId: 'c1', sk: e.sk }, ConditionExpression: 'attribute_not_exists(patchTrackingNumber) AND attribute_exists(patchOrderAt)' });
    expect(updates()[0].UpdateExpression).toBe('SET patchTrackingNumber = :t, patchCarrier = :k, patchShippedAt = :now, updatedAt = :now');
    const m = sent(); expect(m).toHaveLength(2);
    expect(m[0]).toMatchObject({ from: 'support', to: 'Ronda@x.test', subject: 'Your Push Patch is on its way' });
    expect(m[0].text).toContain('your Metabolic Push Patch set is on its way');
    for (const b of [m[0].text, m[0].html]) { expect(b).toContain('This package holds your patch set only.'); expect(b).not.toMatch(/GLP|semaglutide|tesamorelin|genesis/i); }
    expect(m[1].text).toContain('patch set from a GLP stack');
  });
  it('stack rows that no patch order went out for are never matched', async () => {
    db([first('c1', { patchOrderAt: undefined }), first('c1', { patchOrderAt: daysAgo(45) }), first('c1', { testOrder: true }), refill('c1', { patchTrackingNumber: '1ZOLD' })], people);
    await handler(event as any);
    expect(review().html).not.toContain('sig=');
  });
  it('a Push Patch order and a stack patch open for one patient: nothing in the notice tells them apart -> TJ gets both links', async () => {
    db([enc('c1'), refill('c1')], people); await handler(event as any);
    const m = review(); expect([...m.text.matchAll(/sig=/g)]).toHaveLength(2);
    expect(m.text).toContain('Ronda C. (GLP stack patch set, ordered '); expect(m.text).toMatch(/Ronda C\. \(ordered /);
  });
  it('the order number in the notice decides between them, both ways', async () => {
    const plain = enc('c1', { sk: 'encounter#pp-cs_live_PlainPlainPlain1', sessionId: 'cs_live_PlainPlainPlain1' });
    for (const [ref, sk] of [[REF, `encounter#g1-${REF}`], ['cs_live_PlainPlainPlain1', plain.sk]]) {
      vi.mocked(ddbSend).mockClear(); lamSend.mockClear(); db([plain, first('c1')], people); notice([ref!]);
      await handler(event as any);
      expect(updates().map((u) => u.Key.sk)).toEqual([sk]); expect(sent()[0].text.includes('patch set only')).toBe(sk !== plain.sk);
    }
  });
  it('an order number that is on none of them -> TJ', async () => { db([first('c1')], people); notice(['in_SomethingElse99999']); await handler(event as any); review(); });
  it('box 1 never got its notice: a notice that comes after box 2 was ordered goes to box 2, an older one to box 1', async () => {
    const one = first('c1', { patchOrderAt: daysAgo(29) }), two = refill('c1', { patchOrderAt: daysAgo(1) });
    for (const [at, sk] of [[daysAgo(0), two.sk], [daysAgo(20), one.sk]]) {
      ddbSend.mockClear(); db([two, one], people);
      await handler({ Records: [{ ses: { mail: { ...event.Records[0]!.ses.mail, timestamp: at } } }] } as any);
      expect(updates().map((u) => u.Key.sk)).toEqual([sk]);
    }
  });
  it('same name, two patients, one with a stack -> TJ', async () => { db([enc('c1'), first('c2')], people); await handler(event as any); review(); });
  it('repeat delivery: a number already on a stack patch is known', async () => {
    db([first('c1', { patchTrackingNumber: ok.trackingNumber })], people); await handler(event as any);
    expect(lamSend).not.toHaveBeenCalled(); expect(updates()).toEqual([]);
  });
  it('failed patient email: only the patch fields are cleared', async () => {
    db([first('c1')], people); lamSend.mockResolvedValue({ FunctionError: 'Unhandled' });
    await expect(handler(event as any)).rejects.toThrow('push-patch-tracking failed');
    expect(updates()[1]).toMatchObject({ UpdateExpression: 'REMOVE patchTrackingNumber, patchCarrier, patchShippedAt', ConditionExpression: 'patchTrackingNumber = :t' });
  });
  it('plain orders are unchanged: two open Push Patch orders still go oldest first, whatever the notice quotes', async () => {
    db([enc('c1', { sk: 'encounter#pp-b', genesisOrderSentAt: daysAgo(2) }), enc('c1', { sk: 'encounter#pp-a', genesisOrderSentAt: daysAgo(9) })], people); notice(['in_SomethingElse99999']);
    await handler(event as any);
    expect(updates()[0].Key.sk).toBe('encounter#pp-a'); expect(sent()[0].text).not.toContain('patch set only');
  });
});
