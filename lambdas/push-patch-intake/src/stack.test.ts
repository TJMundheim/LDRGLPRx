// GLP stacks through this lambda, end to end: order form -> quote -> saved form -> finalize -> record, physician email, packet, alert.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ddbSendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => {
  const cmd = (name: string) => ({ [name]: class { kind = name; input: any; constructor(input: any) { this.input = input; } } })[name];
  return {
    DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => ddbSendMock(...a) }) },
    GetCommand: cmd('GetCommand'), PutCommand: cmd('PutCommand'), UpdateCommand: cmd('UpdateCommand'), DeleteCommand: cmd('DeleteCommand'), QueryCommand: cmd('QueryCommand'),
  };
});
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));
const lambdaSendMock = vi.fn();
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { constructor(_: any) {} send = (...a: any[]) => lambdaSendMock(...a); },
  InvokeCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: class { constructor(_: any) {} send = async (c: any) => ({ Parameter: { Value: c.input.Name.includes('provider') ? 'doc@example.com' : 'secret' } }); },
  GetParameterCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
const create = vi.fn(), retrieve = vi.fn(), promoList = vi.fn(), priceRetrieve = vi.fn();
vi.mock('@my4mlife/stripe-client', () => ({
  getStripeClient: async () => ({ checkout: { sessions: { create, retrieve } }, promotionCodes: { list: promoList }, prices: { retrieve: priceRetrieve } }),
}));
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: vi.fn() }));
import { handler } from './handler';
import { STACK_CONSENT_VERSIONS, STACK_LIST_CENTS, STACK_NAMES, STACK_SCREEN_VERSIONS, STACK_SKUS, stackKind } from '@my4mlife/push-patch-checkout';

const shared = (p: string) => import(/* @vite-ignore */ new URL(p, import.meta.url).href); // by path: tsc's rootDir stays src/
const TESA = 'glp1-sema-tesa', SUPER = 'glp1-reta-super';
const GLP_KO = ['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder'];
const KO = { tesa: [...GLP_KO, 'cancer', 'pituitary', 'tesa-allergy'], super: [...GLP_KO, 'cancer', 'pituitary', 'tesa-allergy', 'seizures', 'pacemaker'] };
const no = (ids: string[]) => Object.fromEntries(ids.map((i) => [i, false]));
const HEALTH = { dob: '1980-05-02', sex: 'female', heightFt: 5, heightIn: 6, weightLb: 200, conditions: [], safetyHistory: [], priorGlp1: 'never', interactingMeds: [], otherMeds: 'none', allergies: 'none' };
const body = (skuId: string, o: any = {}): any => {
  const kind = stackKind(skuId)!;
  return {
    lane: 'glp1', skuId, autoShip: false, consentVersion: STACK_CONSENT_VERSIONS[kind],
    screening: { version: STACK_SCREEN_VERSIONS[kind], answers: { ...no(KO[kind]), ...(kind === 'super' ? { suitableArea: true } : {}) } },
    health: { ...HEALTH, tesa: { sugarOrRetinopathy: true, ghUse: false, pastCancer: true }, ...(kind === 'super' ? { patch: { woundOrScar: true } } : {}) },
    signature: { typedName: 'Jane Q Doe' }, contact: { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', phone: '+15551234567' }, ...o,
  };
};
const PLAIN = { ...body(TESA), skuId: 'glp1-sema', consentVersion: 'consent-telehealth-glp1-v4', health: HEALTH, screening: { version: 'glp1-screen-v1', answers: no(GLP_KO) } };
const call = async (b: any) => (await handler({ rawPath: '/api/push-patch-pre-intake', body: JSON.stringify(b), headers: {}, requestContext: { http: { method: 'POST', path: '/api/push-patch-pre-intake' } } } as any)) as any;
const cmds = () => ddbSendMock.mock.calls.map((c) => c[0]);
const pendingItem = () => cmds().map((c) => c.input).find((i) => String(i.Item?.sk).startsWith('pending-intake#'))?.Item;
const params = () => create.mock.calls[0]![0];
const meta = () => params().metadata;
const AMB = { data: [{ id: 'promo_a', code: 'ANN', active: true, metadata: { partner: 'true', type: 'ambassador', clientDiscount: '0' } }] };
const HERITAGE = { data: [{ id: 'promo_h', code: 'HERITAGE', active: true, metadata: { partner: 'true' }, coupon: { id: 'co', valid: true, amount_off: 5000 } }] };
const nothingHappened = () => { expect(pendingItem()).toBeUndefined(); expect(create).not.toHaveBeenCalled(); };

let setPrices: (p: any) => void;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-20T18:00:00Z')); // inside the New Year window
  process.env['STRIPE_MODE'] = 'test'; process.env['CHARGE_ON_APPROVAL_LANES'] = 'glp1';
  ({ setGlp1PricesForTest: setPrices } = await shared('../../_shared/push-patch-checkout/src/lanes.ts'));
  setPrices((await shared('../../_shared/push-patch-checkout/src/stacks.fixture.ts')).STACK_PRICES);
  ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
  lambdaSendMock.mockReset();
  lambdaSendMock.mockImplementation(async (c: any) => (c.input.FunctionName.includes('export-clinical-packet') ? { Payload: Buffer.from(JSON.stringify({ ok: true, summaryUrl: 'https://s3/p' })) } : {}));
  create.mockReset(); create.mockResolvedValue({ url: 'https://checkout.stripe.com/c/setup/x' });
  promoList.mockReset(); promoList.mockResolvedValue({ data: [] });
  priceRetrieve.mockReset(); priceRetrieve.mockImplementation(async (id: string) => ({ unit_amount: STACK_LIST_CENTS[id.slice(2)] ?? 32500, product: 'prod_1' }));
});
afterEach(() => { vi.useRealTimers(); setPrices(undefined); delete process.env['CHARGE_ON_APPROVAL_LANES']; });

describe('what a stack order must carry', () => {
  it.each([...STACK_SKUS])('%s: a complete form is accepted', async (sku) => {
    expect((await call(body(sku))).statusCode).toBe(200);
    expect(pendingItem()).toMatchObject({ skuId: sku, lane: 'glp1', consentVersion: STACK_CONSENT_VERSIONS[stackKind(sku)!] });
  });
  it.each([
    ['no tesa answers', TESA, { tesa: undefined }], ['one tesa answer missing', TESA, { tesa: { ghUse: false, pastCancer: false } }], ['no past cancer answer', TESA, { tesa: { sugarOrRetinopathy: false, ghUse: false } }], ['a text past cancer answer', SUPER, { tesa: { sugarOrRetinopathy: false, ghUse: false, pastCancer: 'no' } }],
    ['a declined add-on on a stack', TESA, { addOnDeclined: ['cancer'] }], ['an empty declined list on a stack', SUPER, { addOnDeclined: [] }], ['a text answer', TESA, { tesa: { sugarOrRetinopathy: 'no', ghUse: false, pastCancer: false } }],
    ['super without tesa', SUPER, { tesa: undefined }], ['super without patch', SUPER, { patch: undefined }], ['super with a text patch answer', SUPER, { patch: { woundOrScar: 'no' } }],
  ])('400: %s', async (_n, sku, health) => {
    const b = body(sku);
    expect((await call({ ...b, health: { ...b.health, ...health } })).statusCode).toBe(400);
    nothingHappened();
  });
  it.each([undefined, 'consent-telehealth-glp1-v4', STACK_CONSENT_VERSIONS.tesa, 'consent-telehealth-glp1-stack-v1', 'made-up', 3])('400: consent version %s on a super stack', async (consentVersion) => {
    expect((await call({ ...body(SUPER), consentVersion })).statusCode).toBe(400);
    nothingHappened();
  });
  it.each([['tesa sku, plain version', TESA, 'glp1-screen-v1'], ['tesa sku, super version', TESA, STACK_SCREEN_VERSIONS.super], ['super sku, tesa version', SUPER, STACK_SCREEN_VERSIONS.tesa], ['plain GLP, tesa version', '', STACK_SCREEN_VERSIONS.tesa], ['plain GLP, super version', '', STACK_SCREEN_VERSIONS.super]])('400: %s', async (_n, sku, version) => {
    // Every question answered, so only the version can be what is wrong.
    const b = { ...(sku ? body(sku) : PLAIN), screening: { version, answers: { ...no(KO.super), suitableArea: true } } };
    expect((await call(b)).statusCode).toBe(400);
    nothingHappened();
  });
  it.each(['cancer', 'pituitary', 'tesa-allergy', 'pancreatitis', 'seizures', 'pacemaker'])('403: super knockout %s', async (id) => {
    const b = body(SUPER); b.screening.answers[id] = true;
    expect((await call(b)).statusCode).toBe(403);
    nothingHappened();
  });
  it('400: the super consent on a tesa stack', async () => {
    expect((await call({ ...body(TESA), consentVersion: STACK_CONSENT_VERSIONS.super })).statusCode).toBe(400);
    nothingHappened();
  });
  it('a plain GLP can never record the stack consent, and stack answers sent with it are dropped', async () => {
    expect((await call({ ...PLAIN, consentVersion: STACK_CONSENT_VERSIONS.tesa, health: { ...HEALTH, tesa: { sugarOrRetinopathy: true, ghUse: true } } })).statusCode).toBe(200);
    expect(pendingItem().consentVersion).toBeUndefined();
    expect(pendingItem().glp1.health).not.toHaveProperty('tesa');
  });
  it('a tesa stack keeps no patch answer', async () => {
    const b = body(TESA); b.health.patch = { woundOrScar: true };
    expect((await call(b)).statusCode).toBe(200);
    expect(pendingItem().glp1.health).not.toHaveProperty('patch');
  });
  it('503 outside charge-on-approval; a plain GLP still goes pay-first', async () => {
    delete process.env['CHARGE_ON_APPROVAL_LANES'];
    for (const sku of [TESA, SUPER]) expect((await call(body(sku))).statusCode).toBe(503);
    nothingHappened();
    expect((await call(PLAIN)).statusCode).toBe(200);
    expect(params().mode).toBe('payment');
  });
  it('503 while the live price file has no stack', async () => {
    process.env['STRIPE_MODE'] = 'live';
    expect((await call(body(TESA))).statusCode).toBe(503);
    nothingHappened();
  });
});

describe('what a stack costs', () => {
  it('one month, no link: list price inside the New Year window, and the order history is never read', async () => {
    await call(body(TESA));
    expect(meta()).toMatchObject({ q_listCents: '59900', q_amountCents: '59900' });
    expect(meta().q_offerId).toBeUndefined();
    expect(cmds().some((c) => c.kind === 'QueryCommand')).toBe(false);
  });
  it.each([[TESA, '52400', 'glp-tesa'], [SUPER, '104900', 'glp-super']])('%s: ambassador one month, and auto-ship', async (sku, cents, id) => {
    const n = sku === TESA ? '75' : '100';
    promoList.mockResolvedValue(AMB);
    await call({ ...body(sku), ref: 'ann' });
    expect(meta()).toMatchObject({ q_amountCents: cents, q_offerId: `${id}-ambassador-${n}`, q_partnerRef: 'ANN' });
    expect(meta().q_renewalCents).toBeUndefined();
    create.mockClear();
    await call({ ...body(sku), ref: 'ann', autoShip: true });
    expect(meta()).toMatchObject({ q_amountCents: cents, q_renewalCents: cents, q_offerId: `${id}-autoship-${n}`, q_partnerRef: 'ANN' });
  });
  it('a partner who is not an ambassador is credited at list price; a typed code does nothing', async () => {
    promoList.mockResolvedValue(HERITAGE);
    expect((await call({ ...body(TESA), ref: 'heritage', promoCode: 'SAVE50' })).statusCode).toBe(200);
    expect(meta()).toMatchObject({ q_amountCents: '59900', q_partnerRef: 'HERITAGE' });
    expect(meta().q_promotionCodeId).toBeUndefined(); expect(meta().q_offerId).toBeUndefined();
  });
  it('partner lookup error: retryable 503, nothing saved', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    promoList.mockRejectedValue(new Error('down'));
    expect((await call({ ...body(TESA), ref: 'ann' })).statusCode).toBe(503);
    nothingHappened(); spy.mockRestore();
  });
});

/** Order -> webhook finalize, with the session and saved form the first half really produced. */
async function order(b: any, earlier: any[] | Error = []) {
  const logs = (['log', 'error', 'warn'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
  expect((await call(b)).statusCode).toBe(200);
  const stripeParams = params(), saved = pendingItem();
  ddbSendMock.mockReset();
  ddbSendMock.mockImplementation(async (c: any) => (c.kind === 'GetCommand' && String(c.input.Key.sk).startsWith('pending-intake#') ? { Item: saved } : {}));
  const base = ddbSendMock.getMockImplementation()!;
  ddbSendMock.mockImplementation(async (c: any) => { if (c.kind !== 'QueryCommand') return base(c); if (earlier instanceof Error) throw earlier; return { Items: earlier }; });
  retrieve.mockResolvedValue({
    id: 'cs_test_s', mode: 'setup', status: 'complete', livemode: false, customer: 'cus_1', setup_intent: { status: 'succeeded', payment_method: 'pm_1' }, metadata: stripeParams.metadata,
    customer_details: { email: 'jane@example.com' }, shipping_details: { name: 'Jane Doe', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } },
  });
  expect(await handler({ mode: 'finalize', sessionId: 'cs_test_s', intakeId: saved.intakeId, stripeMode: 'test' } as any)).toEqual({ result: 'ok' });
  const logged = JSON.stringify(logs.flatMap((l) => l.mock.calls)); logs.forEach((l) => l.mockRestore());
  const sent = lambdaSendMock.mock.calls.map((c) => ({ fn: c[0].input.FunctionName as string, p: JSON.parse(Buffer.from(c[0].input.Payload).toString()) }));
  const set = cmds().map((c) => c.input).find((i) => Object.values(i.ExpressionAttributeNames ?? {}).includes('glp1'))!;
  const at = (f: string) => set.ExpressionAttributeValues[`:v${Object.entries(set.ExpressionAttributeNames).find(([, v]) => v === f)![0].slice(2)}`];
  const encounter = cmds().map((c) => c.input).find((i) => i.Item?.lane === 'glp1')!.Item;
  return { stripeParams, logged, at, encounter, consentKeys: Object.values(set.ExpressionAttributeNames).filter((n: any) => n.startsWith('consent-')), mail: sent.find((s) => s.p.subject?.includes('GLP-1 review'))!.p, alert: sent.find((s) => s.fn.includes('order-referral-notify'))!.p };
}

describe('after the card is saved', () => {
  it('super: the stack consent and the extra answers are on the record and readable in the packet', async () => {
    const o = await order(body(SUPER));
    expect(o.consentKeys).toEqual(['consent-telehealth-glp1-super-v1#g1-cs_test_s']); // one per order: a later stack never replaces it
    expect(o.at('consent-telehealth-glp1-super-v1#g1-cs_test_s')).toEqual({ version: STACK_CONSENT_VERSIONS.super, agreed: true, name: 'Jane Q Doe', at: '2026-12-20T18:00:00.000Z', sku: SUPER, encounterId: 'g1-cs_test_s' });
    const rec = o.at('glp1');
    expect(rec).toMatchObject({ version: STACK_SCREEN_VERSIONS.super, denied: KO.super, suitableArea: true, health: { tesa: { sugarOrRetinopathy: true, ghUse: false, pastCancer: true }, patch: { woundOrScar: true } } });
    expect(rec).not.toHaveProperty('answers'); // patch-lane questions this patient was never asked
    expect(rec).not.toHaveProperty('placement');
    const { answerRows } = await shared('../../export-clinical-packet/src/screening-block.ts');
    const packet = answerRows({ glp1: rec }).map((r: string[]) => r.join(': ')).join('\n');
    for (const s of ['eye disease: Yes', 'peptide that raises it: No', 'Has had cancer in the past: Yes', 'may be worn: Yes', 'Has a suitable skin area: Yes', 'An allergy to tesamorelin or mannitol: No']) expect(packet).toContain(s);
  });
  it('super: the physician email says what is in the boxes, the extra answers and what approving means', async () => {
    const { mail } = await order(body(SUPER, { autoShip: true }));
    expect(mail.subject).toContain(STACK_NAMES[SUPER]);
    for (const part of [mail.text, mail.html]) {
      for (const s of ['In every box (4 weeks): GLP-3 · Reta and tesamorelin', 'Metabolic Push Patch set: in boxes 1 and 2 of every 3', 'eye disease: Yes', 'peptide that raises it: No', 'Has had cancer in the past: Yes', 'may be worn: Yes', 'Has a suitable skin area: Yes',
        'Patient denied: pancreatitis; mtc-men2; pregnancy; type1-diabetes; under-18; gastroparesis; eating-disorder; cancer now, or still being treated for it; ever a pituitary problem, a pituitary tumor or surgery, radiation to the head, or a serious head injury; an allergy to tesamorelin or mannitol; epilepsy or a history of seizures; a pacemaker or any other implanted electronic device',
        'Approving covers the whole stack', 'decline this order, nothing is charged, and tell Dr. TJ', 'Decline (nothing is charged)', 'Auto-ship (every 4 weeks): yes']) expect(part).toContain(s);
      expect(part).not.toMatch(/full refund|retatrutide|genesis/i);
    }
  });
  it('tesa: no patch lines in the email or the record', async () => {
    const o = await order(body(TESA));
    expect(o.mail.text).toContain('In every box (4 weeks): GLP-1 · Sema (semaglutide) and tesamorelin');
    expect(o.mail.text).not.toMatch(/Push Patch|may be worn|skin area|seizures|pacemaker/); // the decision link itself says push-patch
    expect(JSON.stringify(o.at('glp1'))).not.toMatch(/suitableArea|woundOrScar|worn|skin area/);
  });
  it('the extra answers never reach Stripe, the logs or the order alert', async () => {
    for (const sku of [TESA, SUPER]) {
      create.mockClear(); lambdaSendMock.mockClear(); ddbSendMock.mockReset(); ddbSendMock.mockResolvedValue({});
      const o = await order(body(sku));
      const out = [JSON.stringify(o.stripeParams), o.logged, JSON.stringify(o.alert)];
      for (const s of out) expect(s).not.toMatch(/sugarOrRetinopathy|ghUse|pastCancer|cancer in the past|woundOrScar|eye disease|growth hormone|may be worn|"health"|heightFt|1980-05-02/i);
      expect(o.alert.product).toBe(STACK_NAMES[sku]);
    }
  });
  it('a plain GLP email and record have none of the stack parts', async () => {
    const o = await order(PLAIN);
    expect(o.mail.text).not.toMatch(/tesamorelin|stack|In every box/i);
    expect(o.mail.text).toContain('Decline (full refund)');
    expect(o.at('glp1')).not.toHaveProperty('extraAnswers');
    expect(o.mail.text).toContain('Patient denied: pancreatitis, mtc-men2, pregnancy, type1-diabetes, under-18, gastroparesis, eating-disorder\n');
    expect(o.consentKeys).toEqual(['consent-telehealth-glp1-v4']); // stored as before
    expect(o.at('consent-telehealth-glp1-v4')).toEqual({ version: 'consent-telehealth-glp1-v4', agreed: true, name: 'Jane Q Doe', at: '2026-12-20T18:00:00.000Z' });
  });
});

describe('plain GLP after the tesamorelin add-on was ruled out (health.addOnDeclined)', () => {
  const plain = (addOnDeclined?: unknown) => ({ ...PLAIN, health: { ...HEALTH, ...(addOnDeclined === undefined ? {} : { addOnDeclined }) } });
  const ALL = ['cancer', 'pituitary', 'tesa-allergy'];
  it.each([['an unknown value', ['cancer', 'asthma']], ['text', 'cancer'], ['a non-string', [true]], ['null', null], ['an object', {}]])('400: %s', async (_n, v) => {
    expect((await call(plain(v))).statusCode).toBe(400);
    nothingHappened();
  });
  it('repeats are dropped; an empty list is the same as none', async () => {
    expect((await call(plain(['cancer', 'tesa-allergy', 'cancer', 'pituitary', 'cancer']))).statusCode).toBe(200);
    expect(pendingItem().glp1.health.addOnDeclined).toEqual(['cancer', 'tesa-allergy', 'pituitary']);
    ddbSendMock.mockClear();
    expect((await call(plain([]))).statusCode).toBe(200);
    expect(pendingItem().glp1.health).not.toHaveProperty('addOnDeclined');
  });
  it('the physician sees it first in the email, in plain words, and in the packet; only the questions answered Yes', async () => {
    const o = await order(plain(['cancer', 'tesa-allergy']));
    const line = 'Answered YES when asked about: cancer now, or still being treated for it; an allergy to tesamorelin or mannitol.';
    expect(o.mail.text.startsWith(line)).toBe(true);
    expect(o.mail.html.indexOf(line)).toBeGreaterThan(0);
    expect(o.mail.html.indexOf(line)).toBeLessThan(o.mail.html.indexOf('Product:'));
    expect(o.mail.text).toContain('continued with the GLP alone');
    expect(o.mail.text).not.toContain('pituitary');
    expect(o.at('glp1').health.addOnDeclined).toEqual(['cancer', 'tesa-allergy']);
    const { answerRows } = await shared('../../export-clinical-packet/src/screening-block.ts');
    expect(answerRows({ glp1: o.at('glp1') }).map((r: string[]) => r.join(': ')).join('\n')).toContain(line);
  });
  it('never reaches Stripe, the logs or the order alert', async () => {
    const o = await order(plain(ALL));
    for (const s of [JSON.stringify(o.stripeParams), o.logged, JSON.stringify(o.alert)]) expect(s).not.toMatch(/addOnDeclined|Answered YES|pituitary|tesa|mannitol|cancer/i);
  });
  it('without the field, the email and record carry nothing about it', async () => {
    const o = await order(plain());
    expect(o.mail.text.startsWith('Product: ')).toBe(true);
    expect(JSON.stringify([o.mail, o.at('glp1')])).not.toMatch(/Answered YES|addOnDeclined|extraAnswers/);
  });
});

describe('a patient who already has a GLP', () => {
  const OLD = { sk: 'encounter#g1-cs_test_old', lane: 'glp1', sku: 'glp1-tirzep', state: 'script-written', paymentFlow: 'charge-on-approval', chargeStatus: 'paid', stripeMode: 'test', createdAt: '2026-11-02T18:00:00.000Z',
    refillAuth: { status: 'active', mode: 'auto', refillsUsed: 1, refillsAuthorized: 8, expiresAt: '2027-11-02T18:00:00.000Z', authorizedAt: '2026-11-02T18:00:00.000Z', product: 'glp1-tirzep' } };
  const LINE = 'ALREADY HAS AN ACTIVE GLP: GLP-2 · Tirzep (tirzepatide), auto-ship on, since Nov 2, 2026. Approving this adds a second GLP unless the first is stopped.';
  const FAILED = 'WARNING: could not check for an existing GLP order';
  it.each([['plain', PLAIN], ['tesa', body(TESA)], ['super', body(SUPER)]])('%s: the order goes through; red and first in the email, in the alert, on the encounter', async (_n, b) => {
    const o = await order(b, [OLD]);
    expect(o.mail.text.startsWith(`${LINE}\n\nProduct: `)).toBe(true);
    expect(o.mail.html).toMatch(/^<div[^>]*><p style="color:#b00020"><strong>ALREADY HAS AN ACTIVE GLP: /);
    expect(o.alert.product).toContain(LINE);
    expect(o.encounter.activeOrderWarnings).toEqual([LINE]);
    const { alertContent } = await shared('../../order-referral-notify/src/compose.ts'); // the alert lambda as it is deployed today
    expect(alertContent(o.alert, 'x').text).toContain(LINE);
    expect(JSON.stringify(o.stripeParams) + o.logged).not.toContain('ALREADY HAS');
  });
  it('it comes before the declined add-on line', async () => {
    const { mail } = await order({ ...PLAIN, health: { ...HEALTH, addOnDeclined: ['cancer'] } }, [OLD]);
    expect(mail.text.startsWith(`${LINE}\n\nAnswered YES when asked about:`)).toBe(true);
  });
  it('a failed check never stops the order, and says so everywhere', async () => {
    const o = await order(PLAIN, new Error('down'));
    expect(o.mail.text.startsWith(FAILED)).toBe(true);
    expect(o.alert.product).toContain(FAILED);
    expect(o.encounter.activeOrderWarnings[0]).toContain(FAILED);
  });
  it('nothing found: email, alert and encounter carry nothing about it', async () => {
    const o = await order(PLAIN);
    expect(o.mail.text.startsWith('Product: ')).toBe(true);
    expect(o.alert.product).toBe('GLP-1 · Sema (semaglutide)');
    expect(o.encounter).not.toHaveProperty('activeOrderWarnings');
  });
});
