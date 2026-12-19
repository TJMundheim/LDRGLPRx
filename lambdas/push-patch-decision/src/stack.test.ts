// Approving a GLP stack from the physician's email link: both doses, one approval for the whole stack.
import { describe, it, expect, beforeEach, vi } from 'vitest';
const h = vi.hoisted(() => ({ decide: vi.fn(), sku: 'glp1-sema-super' as string | undefined }));
vi.mock('@my4mlife/push-patch-decision-core', async () => ({ decide: h.decide, ...(await vi.importActual<object>('../node_modules/@my4mlife/push-patch-decision-core/src/rx-products')) }));
vi.mock('@my4mlife/provider-roster', () => ({ loadRoster: async () => [] }));
vi.mock('@aws-sdk/client-ssm', () => ({ SSMClient: class { send = async () => ({ Parameter: { Value: 'k' } }); }, GetParameterCommand: class {} }));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => ({ DynamoDBDocumentClient: { from: () => ({ send: async () => ({ Item: h.sku ? { sku: h.sku } : undefined }) }) }, GetCommand: class {} }));
vi.mock('./sign', () => ({ verifyToken: (t: string) => ({ contactId: 'c1', encounterId: 'g1-cs_1', action: t }) }));
import { handler } from './handler';
import { STACK_SKUS, stackDose, stackDoseOk } from '@my4mlife/push-patch-decision-core/stacks';
import { DOSES, dosePicker, doseFromForm } from './glp1';
import { TESA_MAX } from './stack-dose';

const get = (t = 'approve') => handler({ queryStringParameters: { t }, requestContext: { http: { method: 'GET' } } });
const post = (f: Record<string, string>) => handler({ requestContext: { http: { method: 'POST' } }, body: new URLSearchParams({ t: 'approve', ...f }).toString() });
const form = (f: Record<string, string>) => doseFromForm(new URLSearchParams(f));
beforeEach(() => { h.sku = 'glp1-sema-super'; h.decide.mockReset().mockResolvedValue({ kind: 'approved', mailOk: true, charge: 'paid' }); });

describe('approve page', () => {
  it.each([...STACK_SKUS])('%s: only its own GLP dose list, plus a required tesamorelin field with nothing filled in', (sku) => {
    const html = dosePicker(sku), base = sku.replace(/-(tesa|super)$/, '');
    expect([...html.matchAll(/<option value="([\d.]+) mg">/g)].map((m) => m[1])).toEqual(DOSES[base]);
    const field = /<input[^>]*name="dose_tesa"[^>]*>/.exec(html)![0];
    expect(field).toMatch(/ required/); expect(field).toContain(`maxlength="${TESA_MAX}"`); expect(field).not.toMatch(/value=|placeholder=/);
    expect(html).toContain('Tesamorelin dose and schedule');
  });
  it('super stack: says what is approved, that it is the whole stack, and how to approve only the GLP', async () => {
    const { body } = await get();
    for (const s of ['GLP-1 · Sema (semaglutide)', 'Tesamorelin', 'Metabolic Push Patch set in boxes 1 and 2 of every 3', 'whole stack', 'To approve only the GLP, decline this order (nothing is charged) and tell Dr. TJ']) expect(body).toContain(s);
    expect(body).not.toMatch(/genesis|retatrutide/i);
  });
  it('tesamorelin stack: no patch listed', async () => { h.sku = 'glp1-reta-tesa'; const { body } = await get(); expect(body).toContain('GLP-3 · Reta'); expect(body).not.toMatch(/Push Patch set/); });
  it('plain GLP: no stack text and no tesamorelin field', async () => { h.sku = 'glp1-sema'; expect((await get()).body).not.toMatch(/tesamorelin|stack/i); });
});

describe('dose from the form', () => {
  it('both doses in one string, the GLP one marked weekly, exactly as stackDose builds it', () => {
    expect(form({ dose: '0.5 mg', dose_tesa: ' 2 mg  nightly ' })).toBe('0.5 mg weekly + tesamorelin 2 mg nightly');
    expect(form({ dose: 'other', dose_other: '3 mg once a week', dose_tesa: '1 mg' })).toBe(stackDose('3 mg once a week', '1 mg'));
  });
  it('a missing half gives no dose, so the order cannot be approved', () => { for (const f of [{ dose: '0.5 mg', dose_tesa: ' ' }, { dose: '', dose_tesa: '2 mg' }, { dose: 'other', dose_other: '', dose_tesa: '2 mg' }]) expect(form(f)).toBe(''); });
  it('the longest allowed text is kept whole; anything longer is refused, never cut', () => {
    const tesa = 'x'.repeat(TESA_MAX), glp = 'y'.repeat(60), whole = form({ dose: 'other', dose_other: glp, dose_tesa: tesa });
    expect(whole).toBe(`${glp} weekly + tesamorelin ${tesa}`); expect(stackDoseOk('glp1-sema-tesa', whole)).toBe(true);
    expect(form({ dose: '0.5 mg', dose_tesa: `${tesa}x` })).toBe(''); expect(form({ dose: 'other', dose_other: `${glp}y`, dose_tesa: '1 mg' })).toBe('');
  });
  it('plain GLP strings are unchanged', () => { expect(form({ dose: '0.5 mg' })).toBe('0.5 mg'); expect(form({ dose: 'other', dose_other: ' 3 mg ' })).toBe('3 mg'); });
  it('POST passes the whole string to decide()', async () => {
    await post({ dose: '0.5 mg', dose_tesa: '2 mg nightly', refills: '8' });
    expect(h.decide).toHaveBeenCalledWith(expect.objectContaining({ dose: '0.5 mg weekly + tesamorelin 2 mg nightly', refills: 8 }));
  });
  it('a refused stack tells the physician both doses are needed', async () => {
    h.decide.mockResolvedValue({ kind: 'dose-required', message: 'A stack needs both doses to be approved: the weekly GLP dose and the tesamorelin dose and schedule.' });
    const r = await post({ dose: '0.5 mg', dose_tesa: '' }); expect(r.statusCode).toBe(400); expect(r.body).toContain('needs both doses');
  });
});
