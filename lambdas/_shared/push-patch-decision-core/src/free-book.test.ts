import { describe, it, expect, vi } from 'vitest';
vi.mock('./mailer', () => ({ send: vi.fn() }));
import { freeBookEmail, sendFreeBookOnce } from './free-book';

const body = { transformToByteArray: async () => new Uint8Array([37, 80, 68, 70]) };
const mk = (over: any = {}) => ({
  s3: { send: vi.fn(async () => ({ Body: body })) }, ddb: { send: vi.fn(async () => ({})) }, mail: vi.fn(async () => {}), alert: vi.fn(async () => {}), ...over,
});
const a = (enc: any = { quote: { freeBook: true } }) => ({ contactId: 'c1', encounterId: 'g1-cs_1', enc, email: 'j@example.com', firstName: 'Jane' });

describe('freeBookEmail', () => {
  it('exact copy', () => {
    expect(freeBookEmail('Jane').text).toBe([
      'Hi Jane,',
      "As promised, here's your free copy of Count Yourself Skinny. It's attached to this email as a PDF.",
      'The book is the habit plan: six easy things to count instead of calories. Start with the first one tonight: put your fork down between bites and chew each bite 32 times.',
      'Your free Count Log, to track the counts week by week, is at my4mlife.com/go/count-yourself-skinny.',
      "Dr. TJ\nDon't lose your identity and your dignity while you still have a choice.",
    ].join('\n\n'));
    expect(freeBookEmail('Jane').subject).toBe('Your free book: Count Yourself Skinny');
  });
  it('no first name -> Hi there; no health, price, order or forbidden words', () => {
    const e = freeBookEmail('  ');
    expect(e.text.startsWith('Hi there,')).toBe(true);
    for (const w of [/GLP/i, /sema|tirz|reta/i, /\$\d/, /order/i, /workbook/i, /, DC/, /chiropract/i, /drtj@/i, /patient/i, /dose/i]) expect(e.text + e.html).not.toMatch(w);
    expect(e.html).toContain('<a href="https://my4mlife.com/go/count-yourself-skinny">');
  });
});

describe('sendFreeBookOnce', () => {
  it('eligible + paid: sends from drtj with the PDF attached, claims freeBookSentAt conditionally', async () => {
    const d = mk();
    expect(await sendFreeBookOnce(a(), d)).toBe('sent');
    const m = d.mail.mock.calls[0][0];
    expect(m).toMatchObject({ to: 'j@example.com', from: 'drtj', subject: 'Your free book: Count Yourself Skinny' });
    expect(m.attachments).toEqual([{ filename: 'Count-Yourself-Skinny.pdf', contentBase64: Buffer.from([37, 80, 68, 70]).toString('base64'), contentType: 'application/pdf' }]);
    const u = d.ddb.send.mock.calls[0][0].input;
    expect(u.UpdateExpression).toContain('freeBookSentAt');
    expect(u.ConditionExpression).toBe('attribute_not_exists(freeBookSentAt)');
    expect(d.s3.send.mock.calls[0][0].input).toEqual({ Bucket: 'my4mlife-digital-fulfillment', Key: 'count-yourself-skinny.pdf' });
  });
  it.each([['already sent', { quote: { freeBook: true }, freeBookSentAt: '2027-01-02T00:00:00Z' }], ['not eligible', { quote: {} }], ['no quote', {}]])('%s: no send', async (_n, enc) => {
    const d = mk();
    expect(await sendFreeBookOnce(a(enc), d)).toBe('skipped');
    expect(d.mail).not.toHaveBeenCalled(); expect(d.ddb.send).not.toHaveBeenCalled();
  });
  it('a concurrent pass that loses the claim does not send', async () => {
    const d = mk({ ddb: { send: vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }); }) } });
    expect(await sendFreeBookOnce(a(), d)).toBe('skipped');
    expect(d.mail).not.toHaveBeenCalled();
  });
  it('PDF fetch failure: never throws, no email, claim released, TJ alerted', async () => {
    const w = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = mk({ s3: { send: vi.fn(async () => { throw new Error('AccessDenied'); }) } });
    expect(await sendFreeBookOnce(a(), d)).toBe('failed');
    expect(d.mail).not.toHaveBeenCalled();
    expect(d.ddb.send.mock.calls[1][0].input.UpdateExpression).toBe('REMOVE freeBookSentAt');
    expect(d.alert).toHaveBeenCalledOnce();
    w.mockRestore();
  });
  it('mail failure: never throws, claim released; an alert failure is swallowed too', async () => {
    const w = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const d = mk({ mail: vi.fn(async () => { throw new Error('email-sender failed'); }), alert: vi.fn(async () => { throw new Error('x'); }) });
    expect(await sendFreeBookOnce(a(), d)).toBe('failed');
    expect(d.ddb.send).toHaveBeenCalledTimes(2);
    w.mockRestore();
  });
});
