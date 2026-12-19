import { it, expect } from 'vitest';
import { STACK_NAMES } from '../../_shared/push-patch-checkout/src/stacks';
import { alertSubject, alertContent, type OrderPayload } from './compose';

const p = (product: string, lane: 'glp1' | 'push-patch' = 'glp1'): OrderPayload => ({ sessionId: 'cs_live_1', lane, product, buyerFirst: 'Jane', buyerLastInitial: 'D', buyerEmail: 'j@example.com', heard: {}, src: {}, at: '2026-12-18T18:00:00.000Z' });
it.each(Object.values(STACK_NAMES))('order alert calls %s a GLP stack and lists it', (name) => {
  expect(alertSubject(p(name))).toBe('New GLP stack order: Jane D. — source unknown'); expect(alertContent(p(name), 'n/a').text).toContain(`Product: ${name}`);
});
it('plain GLP and patch alerts are unchanged', () => {
  expect(alertSubject(p('GLP-1 · Sema (semaglutide)'))).toBe('New GLP-1 order: Jane D. — source unknown'); expect(alertSubject(p('Push Patch (wolverine)', 'push-patch'))).toBe('New Push Patch order: Jane D. — source unknown');
});
