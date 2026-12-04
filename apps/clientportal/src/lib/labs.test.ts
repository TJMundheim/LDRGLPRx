import { describe, it, expect } from 'vitest';
import { LAB_FIELDS, labActionId, parseLab, latestLab } from './labs.js';

describe('labs', () => {
  it('stores A1C and LDL as measure-<id>-<phase> keys', () => {
    expect(labActionId('a1c', 'baseline')).toBe('measure-a1c-baseline');
    expect(labActionId('ldl', 'week12')).toBe('measure-ldl-week12');
    expect(LAB_FIELDS.map(f => f.id)).toEqual(['a1c', 'ldl']);
  });
  it('validates A1C 3-15 and LDL 20-400', () => {
    expect(parseLab('a1c', '5.4')).toEqual({ ok: true, value: 5.4 });
    expect(parseLab('a1c', '2.9').ok).toBe(false);
    expect(parseLab('a1c', '15.1').ok).toBe(false);
    expect(parseLab('ldl', '19').ok).toBe(false);
    expect(parseLab('ldl', '401').ok).toBe(false);
    expect(parseLab('ldl', '130')).toEqual({ ok: true, value: 130 });
    expect(parseLab('ldl', 'abc').ok).toBe(false);
    expect(parseLab('ldl', '')).toEqual({ ok: true, value: null });
  });
  it('latestLab returns the most recent row for a phase', () => {
    const rows = [
      { dateActionId: '2026-10-01#measure-a1c-baseline', value: 6.1 },
      { dateActionId: '2026-10-05#measure-a1c-baseline', value: 5.9 },
      { dateActionId: '2026-12-01#measure-a1c-week12', value: 5.5 },
    ];
    expect(latestLab(rows, 'a1c', 'baseline')).toBe(5.9);
    expect(latestLab(rows, 'a1c', 'week12')).toBe(5.5);
    expect(latestLab(rows, 'ldl', 'baseline')).toBeNull();
  });
});
