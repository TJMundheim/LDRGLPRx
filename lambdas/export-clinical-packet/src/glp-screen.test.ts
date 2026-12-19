import { describe, it, expect } from 'vitest';
import { assemblePacket, renderSummary } from './handler';

// What push-patch-intake stored for every plain GLP order up to 2026-12-18: patch-lane answers nobody gave.
const stored = {
  version: 'glp1-screen-v1', at: '2026-12-13T15:00:00.000Z', denied: ['pancreatitis', 'pregnancy'],
  placement: { woundOrScar: false }, suitableArea: false,
  answers: { seizures: true, pacemaker: true, pregnant: true, woundOrScar: false, suitableArea: false },
  health: { priorGlp1: 'never', allergies: 'none' },
};
const html = (glp1: unknown) => renderSummary(assemblePacket({ contactId: 'c', encounterId: 'g1-x', exportedAt: 'now', record: { screeningAnswers: { glp1 } }, encounter: {} }));

describe('GLP packet shows only what the patient was asked', () => {
  it('drops the patch-lane answers and keeps the real ones', () => {
    const out = html(stored);
    for (const bad of ['seizures', 'pacemaker', 'pregnant:', 'woundOrScar', 'suitableArea']) expect(out).not.toContain(bad);
    for (const good of ['pancreatitis, pregnancy', 'priorGlp1: never', 'allergies: none', 'glp1-screen-v1']) expect(out).toContain(good);
  });
  it('keeps the suitable-area answer of a super stack, which really asks it', () => {
    const out = html({ version: 'glp1-super-screen-v1', denied: ['seizures', 'pacemaker'], suitableArea: true, health: {} });
    expect(out).toContain('suitableArea: true');
    expect(out).toContain('denied: seizures, pacemaker');
  });
  it('a missing GLP screening does not throw', () => { expect(() => html(undefined)).not.toThrow(); });
});
