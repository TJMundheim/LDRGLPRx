import { describe, it, expect } from 'vitest';
import { dailyPct } from './daily';

const r = (userId: string, date: string, a = 'count-steps', value = 1) => ({ userId, dateActionId: `${date}#${a}`, value });
const days = (userId: string, n: number, a = 'count-steps') => Array.from({ length: n }, (_, i) => r(userId, `2027-01-${String(i + 1).padStart(2, '0')}`, a));

describe('dailyPct', () => {
  it('share of members with 10+ counted days', () => {
    expect(dailyPct([...days('a', 10), ...days('b', 9)], ['a', 'b'])).toBe(50);
    expect(dailyPct([], [])).toBeNull();
  });
  it('a weekly weigh-in (count-weight) never counts as a daily count day', () => {
    const rows = [...days('a', 9), ...days('a', 12, 'count-weight').slice(9)];
    expect(dailyPct(rows, ['a'])).toBe(0);
  });
});
