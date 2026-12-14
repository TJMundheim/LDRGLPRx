import { describe, it, expect } from 'vitest';
import { esc, sourceSummary, alertSubject, alertContent, thanksContent, type OrderPayload } from './compose';

const base: OrderPayload = {
  sessionId: 'cs_1', lane: 'glp1', product: 'GLP-3 · Reta', buyerFirst: 'Jane', buyerLastInitial: 'D', buyerEmail: 'jane@x.com',
  heard: {}, src: {}, at: '2026-12-14T18:30:00Z',
};

describe('sourceSummary', () => {
  it('prefers who', () => expect(sourceSummary({ ...base, heard: { who: 'Sam', how: 'friend' }, src: { utm: 'a/b/c' } })).toBe('referred by Sam'));
  it('then campaign', () => expect(sourceSummary({ ...base, src: { utm: 'fb/cpc/spring' } })).toBe('from "spring"'));
  it('then how label', () => expect(sourceSummary({ ...base, heard: { how: 'facebook' } })).toBe('Facebook'));
  it('then first-touch site', () => expect(sourceSummary({ ...base, src: { ref: 'google.com' } })).toBe('google.com'));
  it('else unknown', () => expect(sourceSummary(base)).toBe('source unknown'));
});

describe('alert', () => {
  it('subject uses lane label, name and source', () => {
    expect(alertSubject({ ...base, heard: { who: 'Sam' } })).toBe('New GLP-1 order: Jane D. — referred by Sam');
    expect(alertSubject({ ...base, lane: 'push-patch' })).toMatch(/^New Push Patch order: Jane D\./);
  });
  it('body shows details, Chicago time, escaped values', () => {
    const { html, text } = alertContent({ ...base, heard: { who: '<b>Sam</b>', how: 'friend', email: 's@x.com' }, src: { ref: 'facebook.com', landing: '/go/glp-1', utm: 'fb/cpc/spring', click: 'fb' } }, 'Thank-you sent');
    expect(html).not.toContain('<b>Sam');
    expect(html).toContain('&lt;b&gt;Sam');
    for (const s of ['GLP-3', 'Jane D.', '12:30', 'Facebook', 'yes', 'Thank-you sent', 'facebook.com', '/go/glp-1', 'campaign spring']) expect(text + html).toContain(s);
  });
  it('says no referrer email when absent', () => {
    expect(alertContent(base, 'Not applicable').text).toMatch(/Referrer email given: no/);
  });
});

describe('thanks', () => {
  it('has the exact wording', () => {
    const t = thanksContent({ ...base, heard: { who: 'Sam Lee', email: 's@x.com' } });
    expect(t.subject).toBe('Thank you for sending Jane our way');
    expect(t.text).toBe([
      'Hi Sam,', '',
      "Jane just joined My4MLife and told us you're the reason. Thank you. Word of mouth from people like you is how we grow, and I don't take it lightly.", '',
      'If you ever want to see what we do, start here: my4mlife.com', '',
      'Gratefully,', 'Dr. TJ', 'Founder, My4MLife', '',
      "Don't lose your identity and your dignity while you still have a choice.", '',
      "You're getting this one-time note because Jane gave us your email so we could thank you. We won't add you to any list.",
    ].join('\n'));
  });
  it('falls back to "there", escapes buyer name, never mentions health', () => {
    const t = thanksContent({ ...base, buyerFirst: '<i>J</i>', heard: { email: 's@x.com' } });
    expect(t.text).toMatch(/^Hi there,/);
    expect(t.html).toContain('&lt;i&gt;J');
    expect(t.html + t.text).not.toMatch(/GLP|Reta|order|medic|patch/i);
  });
  it('esc handles quotes', () => expect(esc(`<a href="x">&`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;'));
});
