import { describe, it, expect } from 'vitest';
import { composeDaily, composeQuarterly, SMS_COPY_VERSION, APP_LINK } from './compose';

const BANNED = ['score', 'mindspan', 'risk', 'sleep', 'steps', 'water', 'drinks', 'alcohol', 'weight', 'lab', 'glp', 'rx', 'company', 'work', 'reward', 'name'];

describe('reminder templates', () => {
  const msgs = [composeDaily(), composeQuarterly()];
  it.each(msgs.map((m) => [m]))('fixed shape: %s', (m) => {
    expect(m.length).toBeLessThanOrEqual(160);
    expect(m.startsWith('My4MLife:')).toBe(true);
    expect(m.endsWith('Reply STOP to opt out.')).toBe(true);
    expect(m).toContain(APP_LINK);
  });
  it('carries no health or program words', () => {
    for (const m of msgs) {
      const lower = m.toLowerCase();
      for (const w of BANNED) expect(lower, w).not.toContain(w);
    }
  });
  it('has no digits beyond the brand and link', () => {
    for (const m of msgs) expect(m.replace('My4MLife', '').replace(APP_LINK, '')).not.toMatch(/\d/);
  });
  it('takes no variables and is stable', () => {
    expect(composeDaily()).toBe(composeDaily());
    expect(composeDaily).toHaveLength(0);
    expect(SMS_COPY_VERSION).toMatch(/^sms-/);
  });
});
