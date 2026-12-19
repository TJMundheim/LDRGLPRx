// GLP stacks in the admin panel. The app keeps its own copy of the names and the dose string; this compares them with the lambda's.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { STACK_SKUS, STACK_NAMES, stackKind, stackDoseOk } from '../../../../../../lambdas/_shared/push-patch-checkout/src/stacks';
import * as lambda from '../../../../../../lambdas/push-patch-decision/src/stack-dose';

const decide = vi.fn();
vi.mock('../../api/operations.js', () => ({ decidePushPatchAdmin: (...a: unknown[]) => decide(...a), listPushPatchProviders: async () => ({ pushPatchProviders: [] }), refundEncounterAdmin: vi.fn() }));
import PushPatchPanel from './PushPatchPanel.svelte';
import { glp1Name } from './pushPatch.js';
import * as app from './pushPatchStack.js';

const mount = (skuId: string) => render(PushPatchPanel, { contactId: 'c1', name: 'Pat Lee', onchanged: vi.fn(), enc: { encounterId: 'g1-cs_1', lane: 'glp1', category: 'glp1', state: 'sent-to-provider', visitType: 'async', amountCents: 94900, createdAt: '', updatedAt: '', skuId } as any });
const approve = async () => { await fireEvent.click(screen.getByRole('button', { name: 'Approve' })); return (await screen.findByLabelText('Weekly dose')) as HTMLSelectElement; };
const confirm = () => screen.getByRole('button', { name: 'Confirm approve' }) as HTMLButtonElement;
beforeEach(() => { vi.clearAllMocks(); decide.mockResolvedValue({ decidePushPatchAdmin: { ok: true } }); });

describe('in step with the lambda', () => {
  it('same skus, kinds, names and limits', () => {
    expect([app.TESA_MAX, app.GLP_MAX]).toEqual([lambda.TESA_MAX, lambda.GLP_MAX]);
    for (const s of [...STACK_SKUS, 'glp1-sema', 'push-patch-glow', undefined]) expect(app.stackKind(s)).toBe(stackKind(s));
    for (const s of STACK_SKUS) expect(glp1Name(s)).toBe(STACK_NAMES[s]);
  });
  it('same dose string for the same input, which decide() accepts', () => {
    const long = 'x'.repeat(lambda.TESA_MAX);
    for (const [g, t] of [['0.5 mg', '2 mg nightly'], [' 3 mg once a week ', ' 1 mg  daily '], ['0.5 mg', long], ['0.5 mg', `${long}x`], ['y'.repeat(61), '1 mg'], ['', '1 mg'], ['0.5 mg', ' ']] as const) expect(app.composeStackDose(g, t)).toBe(lambda.composeStackDose(g, t));
    expect(stackDoseOk('glp1-sema-super', app.composeStackDose('0.5 mg', '2 mg nightly'))).toBe(true);
  });
});

describe('panel', () => {
  it('super stack: names it, lists everything being approved, only its GLP doses', async () => {
    mount('glp1-sema-super'); expect(screen.getByText('Super Stack with GLP-1 · Sema (semaglutide)')).toBeTruthy();
    const sel = await approve();
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['', '0.25 mg', '0.5 mg', '1 mg', '1.7 mg', '2.4 mg', 'other']);
    expect(screen.getByText(/Tesamorelin, and a Metabolic Push Patch set in boxes 1 and 2 of every 3/)).toBeTruthy();
    expect(screen.getByText(/To approve only the GLP, decline \(nothing is charged\) and tell Dr\. TJ/)).toBeTruthy();
  });
  it('Confirm needs both doses; nothing is filled in; the whole string is sent', async () => {
    mount('glp1-reta-tesa'); const sel = await approve(); const tesa = screen.getByLabelText('Tesamorelin dose and schedule') as HTMLInputElement;
    expect(tesa.value).toBe(''); expect(tesa.maxLength).toBe(app.TESA_MAX); expect(confirm().disabled).toBe(true);
    await fireEvent.change(sel, { target: { value: '4 mg' } }); expect(confirm().disabled).toBe(true);
    await fireEvent.input(tesa, { target: { value: ' 2 mg nightly ' } }); expect(confirm().disabled).toBe(false);
    await fireEvent.click(confirm()); await waitFor(() => expect(decide).toHaveBeenCalled());
    expect(decide.mock.calls[0]![0]).toMatchObject({ action: 'approve', dose: '4 mg weekly + tesamorelin 2 mg nightly' });
    expect(screen.queryByText(/Push Patch set/)).toBeNull();
  });
  it('decline says nothing is charged', async () => { mount('glp1-sema-tesa'); await fireEvent.click(screen.getByRole('button', { name: 'Decline' })); expect(screen.getByText('Decline the whole stack? Nothing is charged, and the patient is told so.')).toBeTruthy(); });
  it('plain GLP: no tesamorelin field or stack text', async () => { mount('glp1-sema'); await approve(); expect(screen.queryByLabelText('Tesamorelin dose and schedule')).toBeNull(); expect(screen.queryByText(/stack/i)).toBeNull(); });
});
