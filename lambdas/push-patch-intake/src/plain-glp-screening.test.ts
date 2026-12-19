import { expect, it } from 'vitest';
import { parseScreening } from './screening';
import { plainGlpScreening } from './stack-review';

it('stores only the questions a plain GLP patient answered', () => {
  const parsed = parseScreening({ screen_v: 'glp1-screen-v1', screen_at: '2026-12-19T15:00:00.000Z', screen_denied: 'pancreatitis,pregnancy', screen_placement: '' });
  expect(plainGlpScreening(parsed, { otherMeds: 'none' } as never)).toEqual({
    version: 'glp1-screen-v1', at: '2026-12-19T15:00:00.000Z', denied: ['pancreatitis', 'pregnancy'], health: { otherMeds: 'none' },
  });
});
