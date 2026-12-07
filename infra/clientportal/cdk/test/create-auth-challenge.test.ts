import { describe, it, expect, vi } from 'vitest';

const sent: any[] = [];
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { send = async (c: any) => { sent.push(c.input); return {}; }; },
  InvokeCommand: class { constructor(public input: any) {} },
}));

import { handler } from '../lambdas/auth/create-auth-challenge';

describe('create-auth-challenge email', () => {
  it('signs as the team and carries the identity line in html and text', async () => {
    await (handler as any)({
      request: { challengeName: 'CUSTOM_CHALLENGE', session: [], userAttributes: { email: 'a@b.co' } },
      response: {},
    });
    const p = JSON.parse(Buffer.from(sent[0].Payload).toString());
    const id = "Don't lose your identity and your dignity while you still have a choice.";
    expect(p.html).toContain('The My4MLife team');
    expect(p.html).not.toMatch(/concierge/i);
    expect(p.html).toContain('Begin with the end in mind.');
    expect(p.html).toContain(id);
    expect(p.text).toContain(id);
  });
});
