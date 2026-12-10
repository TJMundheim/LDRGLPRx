import { describe, it, expect } from 'vitest';
import { buildWorkWelcomeHtml, WORK_WELCOME_SUBJECT } from './workWelcome';

const top3 = [{ id: 'gut-microbiome', label: 'Gut', score: 5 }, { id: 'sleep', label: 'Sleep', score: 3 }];
const breakdown = [{ id: 'a', label: 'Q1', pillar: 'mind', score: 3 }];
const base = {
  firstName: 'Pat', company: 'Test Company', top3, breakdown, totalScore: 62, band: 'Moderate',
  src: '', nextStep: false, bookUrl: 'https://b.example/book.pdf',
};
const html = (o: Partial<typeof base> = {}) => buildWorkWelcomeHtml({ ...base, ...o });
const idx = (h: string, s: string) => { const i = h.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; };

describe('buildWorkWelcomeHtml', () => {
  it('has the locked subject', () => {
    expect(WORK_WELCOME_SUBJECT).toBe('Welcome to My4MLife at Work: your results and your first step');
  });

  it('contains every section in order', () => {
    const h = html();
    const order = [
      'Welcome, Pat.', 'Test Company is offering My4MLife at Work to you, free.',
      'Your employer never sees your results. They see only group totals, never a name and never your own results. Your account is yours, and it goes with you if you change jobs.',
      'https://www.my4mlife.com/work/privacy', 'Your Top 3 Priorities', 'Your Full Results',
      'Your first step this week: the 32.', 'Chew each bite 32 times, and put your fork down between bites.',
      'Every day, also take your morning walk and log your steps in the app.',
      'https://app.my4mlife.com/?from=work', 'My4MLife Wellness at Work', 'https://b.example/book.pdf',
      "The weekly group session: optional, always open. We'll email you the day and time.",
      '&mdash; The My4MLife at Work team',
    ];
    let last = -1;
    for (const s of order) { const i = idx(h, s); expect(i).toBeGreaterThan(last); last = i; }
    // The closing lines come after everything else (the book card carries its own copy of the dignity line).
    const tail = h.slice(h.indexOf('The weekly group session'));
    expect(tail.indexOf('Begin with the end in mind.')).toBeLessThan(tail.indexOf("Don't lose your identity"));
  });

  it('carries the work book, not Begin with the End in Mind', () => {
    const h = html();
    expect(h).toContain('My4MLife Wellness at Work');
    expect(h).toContain('https://b.example/book.pdf');
    expect(h).toContain('Download the Book (PDF)');
    expect(h).not.toContain('Begin with the End in Mind');
    expect(h).not.toContain('cover-front-email');
  });

  it('has exactly one app button', () => {
    const h = html();
    expect(h.match(/href="https:\/\/app\.my4mlife\.com\/\?from=work"/g)).toHaveLength(1);
  });

  it('book card only when bookUrl is non-empty', () => {
    const h = html({ bookUrl: '' });
    expect(h).not.toContain('Download the Book');
    expect(h).not.toContain('cover-front-email');
  });

  it('coordinator line only when nextStep is true', () => {
    expect(html({ nextStep: false })).not.toContain('care coordinator');
    expect(html({ nextStep: false })).not.toContain('/consult');
    const h = html({ nextStep: true });
    expect(h).toContain('Want to talk it through? Book a free call with a care coordinator.');
    expect(h).toContain('https://www.my4mlife.com/consult');
  });

  it('has no talk block, weekday, Zoom line or consult link even with a talk src', () => {
    const h = html({ src: 'talk-acme', nextStep: false });
    for (const bad of ['Monday', 'Wednesday', 'Zoom with Dr. TJ', '/consult']) expect(h, bad).not.toContain(bad);
  });

  it('escapes user and company strings', () => {
    const h = html({ firstName: '<script>x</script>', company: 'A & "B" <i>' });
    expect(h).not.toContain('<script>');
    expect(h).toContain('&lt;script&gt;');
    expect(h).toContain('A &amp; &quot;B&quot; &lt;i&gt;');
  });

  it('never contains forbidden words, with or without optional parts', () => {
    for (const h of [html(), html({ nextStep: true }), html({ bookUrl: '' })]) {
      // The work book card says "18-week Logbook" by design; only check it when the card is absent.
      for (const bad of ['stack', 'Stack', 'Rx', ...(h.includes('Download the Book') ? [] : ['Logbook']), '$', 'coming soon', 'Protégé', 'retatrutide', 'FDA']) {
        expect(h, bad).not.toContain(bad);
      }
    }
  });

  it('drops the write-one-sentence prompt', () => {
    expect(html()).not.toContain('Before you start');
    expect(html()).not.toContain('Who are you doing this for');
  });

  it('retest line says week 18, not the 12-week program', () => {
    expect(html()).toContain('retest against in week 18');
    expect(html()).not.toContain('12-week');
  });

  it('family and partner audiences get the "yours alone" privacy line; employees keep the employer line', () => {
    for (const audience of ['family', 'partner'] as const) {
      const h = buildWorkWelcomeHtml({ ...base, audience });
      expect(h).toContain('Your results are yours alone. No company ever sees them.');
      expect(h).not.toContain('Your employer never sees');
    }
    expect(html()).toContain('Your employer never sees your results.');
    expect(html()).not.toContain('yours alone');
  });
});

import { buildBookCard } from './emailCards';
import { buildWorkBookCard } from './workBookCard';

describe('work book card / consumer book card', () => {
  it('escapes the title and returns empty without a url', () => {
    expect(buildWorkBookCard('', 'x')).toBe('');
    expect(buildWorkBookCard('https://u', '<b>&')).toContain('&lt;b&gt;&amp;');
  });
  it('consumer book card unchanged', () => {
    const c = buildBookCard('https://u');
    expect(c).toContain('Begin with the End in Mind');
    expect(c).toContain('cover-front-email.png');
  });
  it('demo email = employee email plus demo block', () => {
    const e = html(); const d = buildWorkWelcomeHtml({ ...base, demo: true });
    expect(d).toContain('/work/reporting');
    expect(d.replace(/<div style="margin:20px 0;padding:18px 22px;border:2px dashed[\s\S]*?<\/div>\n/, '')).toBe(e);
  });
});
