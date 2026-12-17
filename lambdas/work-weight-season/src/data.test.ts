import { describe, it, expect, vi } from 'vitest';
const m = vi.hoisted(() => ({ metricRows: vi.fn(async () => []) }));
vi.mock('../../work-challenge-board/src/data', () => ({ getUser: vi.fn(), usersInPeo: vi.fn(), metricRows: m.metricRows }));
import { weighRows } from './data';

describe('weighRows', () => {
  it('queries count-weight rows for exactly the given window', async () => {
    await weighRows(['u1', 'u2'], '2027-01-01', '2027-02-10');
    expect(m.metricRows).toHaveBeenCalledWith(['u1', 'u2'], { start: '2027-01-01', end: '2027-02-10' }, 'count-weight');
  });
});
