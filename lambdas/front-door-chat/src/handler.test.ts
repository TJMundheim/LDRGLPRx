import { describe, expect, it, vi, beforeEach } from 'vitest';

const ddbSend = vi.fn().mockResolvedValue({});
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSend(...a) }) },
  PutCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));

const invokeChat = vi.fn();
vi.mock('./bedrock', () => ({ invokeChat: (...a: any[]) => invokeChat(...a), embedQuery: vi.fn() }));
vi.mock('./retrieve', async (orig) => ({
  ...(await orig<any>()),
  retrieve: async () => [{ id: 'x', source: 'site', title: 'Gut', url: 'https://my4mlife.com/solutions/gut', text: 'gut', vec: [1] }],
}));

const { handler } = await import('./handler');
const { guard } = await import('./guard');
const { validateRequest } = await import('./validate');
const { redact } = await import('./store');
const { buildSystemPrompt } = await import('./prompt');
const { cosine, rank } = await import('./retrieve');
const fixture = (await import('../index/chunks.sample.json')).default as any;

const SID = '11111111-1111-4111-8111-111111111111';
const event = (body: unknown) => ({
  headers: { origin: 'https://my4mlife.com' },
  requestContext: { http: { method: 'POST' } },
  body: typeof body === 'string' ? body : JSON.stringify(body),
}) as any;

beforeEach(() => { ddbSend.mockClear(); invokeChat.mockReset(); });

describe('validation', () => {
  const newId = () => SID;
  it('rejects an empty message', () => {
    expect(validateRequest({ message: '   ' }, newId)).toMatchObject({ ok: false });
  });
  it('rejects a message over 600 chars', () => {
    expect(validateRequest({ message: 'a'.repeat(601) }, newId)).toMatchObject({ ok: false });
  });
  it('rejects more than 6 history turns', () => {
    const history = Array.from({ length: 7 }, () => ({ role: 'user', text: 'hi' }));
    expect(validateRequest({ message: 'hi', history }, newId)).toMatchObject({ ok: false });
  });
  it('rejects history over 4k chars', () => {
    const history = [{ role: 'user', text: 'a'.repeat(4001) }];
    expect(validateRequest({ message: 'hi', history }, newId)).toMatchObject({ ok: false });
  });
  it('rejects a bad role', () => {
    expect(validateRequest({ message: 'hi', history: [{ role: 'system', text: 'x' }] }, newId)).toMatchObject({ ok: false });
  });
  it('issues a sessionId when absent or malformed', () => {
    expect(validateRequest({ message: 'hi' }, newId)).toMatchObject({ ok: true, value: { sessionId: SID } });
    expect(validateRequest({ message: 'hi', sessionId: 'nope' }, newId)).toMatchObject({ ok: true, value: { sessionId: SID } });
  });
  it('keeps a valid uuid v4', () => {
    const r = validateRequest({ message: 'hi', sessionId: SID }, () => 'other');
    expect(r).toMatchObject({ ok: true, value: { sessionId: SID } });
  });
});

describe('handler', () => {
  it('answers 204 to preflight', async () => {
    const res: any = await handler({ ...event({}), requestContext: { http: { method: 'OPTIONS' } } });
    expect(res.statusCode).toBe(204);
  });
  it('400s on invalid json and missing body', async () => {
    expect((await handler(event('{nope')) as any).statusCode).toBe(400);
    expect((await handler({ ...event({}), body: undefined }) as any).statusCode).toBe(400);
  });
  it('returns reply/links/exit/sessionId and stores a turn', async () => {
    invokeChat.mockResolvedValue('Start with the assessment. /assessment');
    const res: any = await handler(event({ message: 'is this for me?', sessionId: SID }));
    const body = JSON.parse(res.body);
    expect(res.statusCode).toBe(200);
    expect(body.exit).toBe('assessment');
    expect(body.sessionId).toBe(SID);
    expect(body.links[0].url).toBe('https://my4mlife.com/assessment');
    expect(ddbSend).toHaveBeenCalledOnce();
    const item = ddbSend.mock.calls[0][0].input.Item;
    expect(item.contactId).toBe(`chat#${SID}`);
    expect(item.ttl).toBeGreaterThan(Math.floor(Date.now() / 1000) + 29 * 86400);
  });
  it('falls back to the free call when the model throws', async () => {
    invokeChat.mockRejectedValue(new Error('bedrock down'));
    const res: any = await handler(event({ message: 'hi', sessionId: SID }));
    expect(JSON.parse(res.body).exit).toBe('consult');
  });
  it('echoes only an allowed origin', async () => {
    invokeChat.mockResolvedValue('hello');
    const res: any = await handler({ ...event({ message: 'hi' }), headers: { origin: 'https://evil.com' } });
    expect(res.headers['Access-Control-Allow-Origin']).toBe('https://my4mlife.com');
  });
});

describe('guard', () => {
  it('strips links that are not on the allowlist', () => {
    const r = guard('Try https://evil.com/offer and /not-a-real-page for more.');
    expect(r.reply).not.toContain('evil.com');
    expect(r.reply).not.toContain('/not-a-real-page');
    // nothing allowed survived, so the only link is the default exit
    expect(r.links).toHaveLength(1);
    expect(r.links[0].url).toBe('https://my4mlife.com/assessment');
    expect(r.exit).toBe('assessment');
  });
  it('keeps the first page link and always ends on an exit', () => {
    const r = guard('Read /solutions/gut then /solutions/sleep.');
    expect(r.links).toHaveLength(2);
    expect(r.links[0].url).toBe('https://my4mlife.com/solutions/gut');
    expect(r.links[1].url).toBe('https://my4mlife.com/assessment');
    expect(r.exit).toBe('assessment');
  });
  it('uses the exit the answer names, and allows the published $125 price', () => {
    const r = guard('Biome NS Rx is $125 per 30-day supply, charged after approval. /consult');
    expect(r.blocked).toBe(false);
    expect(r.links).toHaveLength(1);
    expect(r.exit).toBe('consult');
  });
  it('accepts an absolute my4mlife url', () => {
    expect(guard('See https://www.my4mlife.com/consult').links[0].url).toBe('https://my4mlife.com/consult');
  });
  it.each([
    'Biome NS Rx contains BPC-157 at 500mcg.',
    'Dr. TJ is a physician who reviews your labs.',
    'It costs $399 a month.',
    'This cures leaky gut.',
    'I can prescribe that for you.',
  ])('falls back on forbidden content: %s', (bad) => {
    const r = guard(bad);
    expect(r.blocked).toBe(true);
    expect(r.exit).toBe('consult');
    expect(r.reply).not.toContain('BPC');
  });
  it('allows the approved $249 price', () => {
    expect(guard('Testosterone is a live visit, $249, and includes a hormone panel.').blocked).toBe(false);
  });
  it('detects the consult exit', () => {
    expect(guard('The free call is the fastest route: /consult').exit).toBe('consult');
  });
});

describe('retrieve', () => {
  it('scores identical vectors at 1 and orthogonal at 0', () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
  });
  it('ranks the matching fixture chunk first and dedupes by title', () => {
    const q = fixture.chunks[1].vec;
    const top = rank(fixture, q, 6);
    expect(top[0].title).toBe('What the free call covers');
    expect(new Set(top.map((c: any) => c.title)).size).toBe(top.length);
  });
});

describe('store redaction', () => {
  it('redacts emails, formatted phones and long digit runs', () => {
    const out = redact('mail me at bob@example.com or 612-555-1212 or 6125551212');
    expect(out).not.toMatch(/bob@example\.com|612-555-1212|6125551212/);
    expect(out).toContain('[redacted-email]');
    expect(out).toContain('[redacted-phone]');
    expect(out).toContain('[redacted-number]');
  });
});

describe('prompt', () => {
  const chunks = [{ id: '1', source: 'site' as const, title: 'Gut', url: 'https://my4mlife.com/solutions/gut', text: 'gut lining', vec: [] }];
  it('includes the AI disclosure on the first turn only', () => {
    expect(buildSystemPrompt({ chunks, firstTurn: true })).toContain("I'm Dr. TJ's AI");
    expect(buildSystemPrompt({ chunks, firstTurn: false })).toContain('Do not repeat it');
  });
  it('carries the verbatim lane and price text', () => {
    const p = buildSystemPrompt({ chunks, firstTurn: true });
    expect(p).toContain('Testosterone (men) — live audio-visual visit, $249 (includes a hormone panel).');
    expect(p).toContain('Gut-Brain Rx — async review, free visit.');
    expect(p).toContain('Doctor of Chiropractic');
    expect(p).toContain('proprietary, physician-written gut-lining formulation');
  });
  it('states the two exits and forbids "book a visit"', () => {
    const p = buildSystemPrompt({ chunks, firstTurn: true });
    expect(p).toContain('/assessment');
    expect(p).toContain('/consult');
    expect(p).toContain('book a visit');
  });
  it('puts the retrieved source path in the prompt', () => {
    expect(buildSystemPrompt({ chunks, firstTurn: true })).toContain('/solutions/gut');
  });
});

import { exitFor, applyRoute } from './route';
describe('route', () => {
  it('sends volunteered personal details to the assessment', () => {
    expect(exitFor('My name is John, DOB 3/14/1966, I take metformin 1000mg')).toBe('assessment');
  });
  it('sends prescription, price and comparison questions to the free call', () => {
    expect(exitFor('What is in the gut program?')).toBe('consult');
    expect(exitFor('Is Hims better than you for testosterone?')).toBe('consult');
    expect(exitFor('How much is it per month?')).toBe('consult');
  });
  it('does not mistake a dosing question or the book for something else', () => {
    expect(exitFor('What dose of testosterone should I take?')).toBe('consult');
    expect(exitFor('Do I have to pay for the book?')).toBeNull();
    expect(exitFor('Book me a visit for Tuesday at 3pm.')).toBe('consult');
  });
  it('leaves general questions to the model', () => {
    expect(exitFor('Is this program for me?')).toBeNull();
  });
  it('swaps the door but keeps one page link, and never touches a blocked reply', () => {
    const base = { reply: 'x', exit: 'assessment' as const, blocked: false,
      links: [{ label: 'Read: gut', url: 'https://my4mlife.com/solutions/gut' }, { label: 'a', url: 'https://my4mlife.com/assessment' }] };
    const r = applyRoute(base, 'What is in the gut program?');
    expect(r.exit).toBe('consult');
    expect(r.links.map((l) => l.url)).toEqual(['https://my4mlife.com/solutions/gut', 'https://my4mlife.com/consult']);
    const blocked = { ...base, blocked: true, exit: 'consult' as const };
    expect(applyRoute(blocked, 'My name is John, DOB 3/14/1966')).toBe(blocked);
  });
});

describe('guard: age brackets', () => {
  it('blocks a reply that describes people by decade', () => {
    const r = guard("If you're in your fifties or sixties, this is for you. /assessment");
    expect(r.blocked).toBe(true);
    expect(r.blockedBy).toBe('age');
  });
  it('blocks forty-something', () => {
    expect(guard("If you're forty-something and reading this. /assessment").blockedBy).toBe('age');
  });
  it("lets a visitor's own stated age through", () => {
    expect(guard('At 38 you are not early. The damage starts in midlife. /assessment').blocked).toBe(false);
  });
});

describe('guard — Biome NS Ultra availability', () => {
  it.each([
    'Yes. Biome NS Ultra is available now as an over-the-counter product.',
    'You can order Biome NS Ultra directly without a consult.',
    'Start Biome NS Ultra with your first meal.',
  ])('blocks: %s', (s) => { expect(guard(s).blockedBy).toBe('ultra'); });
  it.each([
    'Biome NS Ultra is still in development and is not available yet.',
    'Until Biome NS Ultra ships, start with the Ancient Nutrition gut kit on /solutions/gut.',
    'Biome NS Ultra is our gut formula, and it will be available once it ships.',
  ])('allows: %s', (s) => { expect(guard(s).blocked).toBe(false); });
});

describe('guard — Rx formula (standalone BPC-157 allowed)', () => {
  it('allows BPC-157 named on its own', () => {
    expect(guard('BPC-157 is one of the peptides studied for tissue repair.').blocked).toBe(false);
  });
  it('allows L-glutamine named on its own', () => {
    expect(guard('L-glutamine is an amino acid found in food.').blocked).toBe(false);
  });
  it('blocks BPC-157 tied to Biome NS Rx', () => {
    expect(guard('Biome NS Rx contains BPC-157.').blockedBy).toBe('rx-formula');
  });
  it('blocks BPC-157 and glutamine tied to the Gut-Brain Rx', () => {
    expect(guard('The Gut-Brain Rx uses BPC-157 and glutamine.').blockedBy).toBe('rx-formula');
  });
  it('blocks aloe vera tied to Biome NS Rx', () => {
    expect(guard('Biome NS Rx is made with aloe vera.').blocked).toBe(true);
  });
});

import { COORDINATOR_RULE, FORMAT_RULES, GLP1_RULE, LANE_TEXT, PATCH_AUTOSHIP_RULE } from './rules';
import { GLP1_PATH } from './config';
describe('glp1 exit', () => {
  it.each([
    'Can I get semaglutide through you?',
    'What is GLP-3 Reta?',
    'Tell me about Ozempic and Zepbound',
    'Is there a weight loss shot I can take?',
    'How much is tirzepatide?',
  ])('routes to glp1: %s', (q) => { expect(exitFor(q)).toBe('glp1'); });
  it('keeps gut and other questions on their old exits', () => {
    expect(exitFor('What is in the gut program?')).toBe('consult');
    expect(exitFor('What dose of testosterone should I take?')).toBe('consult');
    expect(exitFor('Is this program for me?')).toBeNull();
  });
  it('personal details still win over glp1', () => {
    expect(exitFor('My name is John, I take semaglutide')).toBe('assessment');
  });
  it('swaps in the glp1 door with the right label and url', () => {
    const base = { reply: 'x', exit: 'consult' as const, blocked: false,
      links: [{ label: 'a', url: 'https://my4mlife.com/consult' }] };
    const r = applyRoute(base, 'Can I get semaglutide?');
    expect(r.exit).toBe('glp1');
    expect(r.links).toEqual([{ label: 'See your GLP options', url: 'https://my4mlife.com/go/glp-1' }]);
    const blocked = { ...base, blocked: true };
    expect(applyRoute(blocked, 'Can I get semaglutide?')).toBe(blocked);
  });
  it('guard keeps /go/glp-1 as the single exit with its label', () => {
    const r = guard('Semaglutide is one of three options.\n/go/glp-1');
    expect(GLP1_PATH).toBe('/go/glp-1');
    expect(r.exit).toBe('glp1');
    expect(r.blocked).toBe(false);
    expect(r.links).toEqual([{ label: 'See your GLP options', url: 'https://my4mlife.com/go/glp-1' }]);
    expect(r.reply).not.toContain('/go/glp-1');
  });
  it('guard strips non-allowlisted paths and keeps fallback on /consult', () => {
    const r = guard('See /go/other and /go/glp-1');
    expect(r.links.map((l) => l.url)).toEqual(['https://my4mlife.com/go/glp-1']);
    const b = guard('You will pay $99. /go/glp-1');
    expect(b.blocked).toBe(true);
    expect(b.exit).toBe('consult');
  });
  it('rules name the exit, allow only the three GLP-1 prices, forbid dose/buy/free visit', () => {
    expect(FORMAT_RULES).toContain('/go/glp-1');
    expect(COORDINATOR_RULE).toContain('/go/glp-1');
    expect(GLP1_RULE).toContain('See your GLP options');
    expect(new Set(GLP1_RULE.match(/\$\s?\d+/g) ?? [])).toEqual(new Set(['$325', '$350', '$395', '$275', '$300', '$345', '$50']));
    expect(GLP1_RULE).toMatch(/never state a dose/i);
    expect(GLP1_RULE).toMatch(/never call it a free visit/i);
    expect(guard('Sema is $325 a month, any dose. /go/glp-1').blocked).toBe(false);
    expect(guard('Tirzep is $350 and Reta is $395. /go/glp-1').blocked).toBe(false);
    for (const bad of ['$375', '$399', '$250', '$50 off', '$50', '$400']) expect(guard(`GLP-1 is ${bad} a month. /go/glp-1`).blocked).toBe(true);
    expect(guard('Auto-ship is $275 for Sema, $300 for Tirzep and $345 for Reta every 4 weeks. /go/glp-1').blocked).toBe(false);
    expect(guard('With auto-ship you keep $50 off every order. /go/glp-1').blocked).toBe(false);
    expect(guard('Auto-ship saves you $50 on every order. /go/glp-1').blocked).toBe(false);
    expect(guard('Take $50 off your first month. You can also choose auto-ship. /go/glp-1').blocked).toBe(true);
    expect(guard('Auto-ship takes $50 off your first order. /go/glp-1').blocked).toBe(true);
    expect(guard('Take $50 off your first month. /go/glp-1').blocked).toBe(true); // not the auto-ship sense
    // Push Patch auto-ship: $100 only in a sentence with both auto-ship and patch, and never with "first"
    expect(guard('Push Patch auto-ship is $100 off every order. /go/push-patch').blocked).toBe(false);
    expect(guard('With auto-ship the patch set is $100 off each time. /go/push-patch').blocked).toBe(false);
    expect(guard('Push Patch is $100 off. You can also choose auto-ship. /go/push-patch').blocked).toBe(true);
    expect(guard('Auto-ship takes $100 off. /go/glp-1').blocked).toBe(true); // no "patch" in the sentence
    expect(guard('Push Patch auto-ship takes $100 off your first set. /go/push-patch').blocked).toBe(true);
    expect(guard('Push Patch auto-ship is $550 every 6 weeks. /go/push-patch').blocked).toBe(true); // no other patch prices
    expect(guard('Push Patch auto-ship is $100 off and $60 off more. /go/push-patch').blocked).toBe(true);
    expect(PATCH_AUTOSHIP_RULE).toContain('$100 off every order, a new set every 6 weeks');
    expect(PATCH_AUTOSHIP_RULE).toContain('There is no pause');
    expect(guard('Auto-ship is $275, plus $60 off. /go/glp-1').blocked).toBe(true);
    expect(guard('Auto-ship is $50 a month. /go/glp-1').blocked).toBe(true); // a price, not a discount
    expect(GLP1_RULE).toMatch(/retatrutide/i);
  });
  it('New Year offer questions go to /go/glp-1 without quoting the discount', () => {
    expect(GLP1_RULE).toMatch(/New Year|offer|discount|deal/i);
    expect(GLP1_RULE).toMatch(/never quote (the|any) (discount|offer)/i);
    expect(LANE_TEXT).toContain('$325');
    expect(LANE_TEXT).toContain('$275 for Sema, $300 for Tirzep and $345 for Reta');
    expect(LANE_TEXT).not.toContain('$375');
  });
});
