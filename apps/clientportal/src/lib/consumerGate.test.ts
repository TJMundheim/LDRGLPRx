import { describe, it, expect } from 'vitest';
import { showConsumerPage } from './consumerGate';
describe('showConsumerPage', () => {
  it('hidden while myOrg pending', () => expect(showConsumerPage(undefined, 'standard')).toBe(false));
  it('hidden for work', () => expect(showConsumerPage({ programTrack: 'work' }, 'work')).toBe(false));
  it('shown for standard once resolved', () => {
    expect(showConsumerPage({ programTrack: null }, 'standard')).toBe(true);
    expect(showConsumerPage(null, 'standard')).toBe(true);
  });
});
