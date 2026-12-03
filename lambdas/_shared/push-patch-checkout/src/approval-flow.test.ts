import { describe, it, expect, vi, beforeEach } from 'vitest';

const ssmSend = vi.hoisted(() => vi.fn());
vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: vi.fn().mockImplementation(() => ({ send: ssmSend })),
  GetParameterCommand: vi.fn().mockImplementation((input) => ({ input })),
}));

import { lanesFromEnv, resolveFlow, isWalkthroughToken, resetWalkthroughCache } from './approval-flow.js';

const TOKEN = 'abcDEF123_-xyz456GHIjkl78';
const future = () => new Date(Date.now() + 86_400_000).toISOString();
const param = (o: object) => ({ Parameter: { Value: JSON.stringify(o) } });

beforeEach(() => {
  vi.clearAllMocks();
  resetWalkthroughCache();
  ssmSend.mockResolvedValue(param({ token: TOKEN, expiresAt: future() }));
});

describe('lanesFromEnv', () => {
  it('parses, trims, lowercases', () => {
    expect([...lanesFromEnv(' Glp1 , PUSH-patch ')].sort()).toEqual(['glp1', 'push-patch']);
  });
  it('empty / undefined -> empty set', () => {
    expect(lanesFromEnv(undefined).size).toBe(0);
    expect(lanesFromEnv('').size).toBe(0);
    expect(lanesFromEnv(' , ').size).toBe(0);
  });
});

describe('resolveFlow', () => {
  it('walkthrough forces approval flow in test mode for either lane', () => {
    for (const lane of ['push-patch', 'glp1'] as const) {
      expect(resolveFlow({ lane, envLanes: undefined, walkthroughValid: true, liveMode: 'live' }))
        .toEqual({ flow: 'charge-on-approval', mode: 'test', walkthrough: true });
    }
  });
  it('lane in env -> approval flow, keeps liveMode', () => {
    expect(resolveFlow({ lane: 'glp1', envLanes: 'glp1', walkthroughValid: false, liveMode: 'live' }))
      .toEqual({ flow: 'charge-on-approval', mode: 'live', walkthrough: false });
  });
  it('lane not in env -> pay-first', () => {
    expect(resolveFlow({ lane: 'push-patch', envLanes: 'glp1', walkthroughValid: false, liveMode: 'test' }))
      .toEqual({ flow: 'pay-first', mode: 'test', walkthrough: false });
    expect(resolveFlow({ lane: 'glp1', envLanes: undefined, walkthroughValid: false, liveMode: 'live' }))
      .toEqual({ flow: 'pay-first', mode: 'live', walkthrough: false });
  });
});

describe('isWalkthroughToken', () => {
  it('valid token -> true', async () => {
    expect(await isWalkthroughToken(TOKEN)).toBe(true);
  });
  it('reads the right SecureString with decryption', async () => {
    await isWalkthroughToken(TOKEN);
    expect(ssmSend.mock.calls[0][0].input).toEqual({ Name: '/my4mlife/charge-on-approval/walkthrough-token', WithDecryption: true });
  });
  it('caches between calls', async () => {
    await isWalkthroughToken(TOKEN);
    await isWalkthroughToken(TOKEN);
    expect(ssmSend).toHaveBeenCalledTimes(1);
  });
  it('wrong token -> false', async () => {
    expect(await isWalkthroughToken('nope')).toBe(false);
  });
  it('same-length wrong token -> false', async () => {
    expect(await isWalkthroughToken('x'.repeat(TOKEN.length))).toBe(false);
  });
  it('expired -> false', async () => {
    ssmSend.mockResolvedValue(param({ token: TOKEN, expiresAt: new Date(Date.now() - 1000).toISOString() }));
    expect(await isWalkthroughToken(TOKEN)).toBe(false);
  });
  it('missing param / SSM throws -> false', async () => {
    ssmSend.mockRejectedValue(Object.assign(new Error('ParameterNotFound'), { name: 'ParameterNotFound' }));
    expect(await isWalkthroughToken(TOKEN)).toBe(false);
  });
  it('stored empty token -> false', async () => {
    ssmSend.mockResolvedValue(param({ token: '', expiresAt: future() }));
    expect(await isWalkthroughToken('')).toBe(false);
  });
  it('malformed JSON -> false', async () => {
    ssmSend.mockResolvedValue({ Parameter: { Value: 'not json' } });
    expect(await isWalkthroughToken(TOKEN)).toBe(false);
  });
  it('empty / undefined / null input -> false, SSM not read', async () => {
    expect(await isWalkthroughToken('')).toBe(false);
    expect(await isWalkthroughToken(undefined)).toBe(false);
    expect(await isWalkthroughToken(null)).toBe(false);
    expect(ssmSend).not.toHaveBeenCalled();
  });
  it('never logs the token', async () => {
    const spies = (['log', 'warn', 'error', 'info'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    ssmSend.mockRejectedValue(new Error('boom'));
    await isWalkthroughToken(TOKEN);
    for (const s of spies) expect(JSON.stringify(s.mock.calls)).not.toContain(TOKEN);
    spies.forEach((s) => s.mockRestore());
  });
});
