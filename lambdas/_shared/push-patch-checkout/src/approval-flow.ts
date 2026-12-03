// Per-lane charge-on-approval switch + expiring walkthrough token (forces Stripe TEST mode).
// ANY failure (bad/expired/missing token, SSM error) -> not a walkthrough. Never log the token.
import { timingSafeEqual } from 'node:crypto';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

export type Flow = 'pay-first' | 'charge-on-approval';

const PARAM = '/my4mlife/charge-on-approval/walkthrough-token';
const TTL_MS = 60_000;
const ssm = new SSMClient({ region: 'us-east-2' });

export function lanesFromEnv(v: string | undefined): Set<string> {
  return new Set((v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
}

export function resolveFlow(i: {
  lane: 'push-patch' | 'glp1';
  envLanes: string | undefined;
  walkthroughValid: boolean;
  liveMode: 'test' | 'live';
}): { flow: Flow; mode: 'test' | 'live'; walkthrough: boolean } {
  if (i.walkthroughValid) return { flow: 'charge-on-approval', mode: 'test', walkthrough: true };
  const on = lanesFromEnv(i.envLanes).has(i.lane);
  return { flow: on ? 'charge-on-approval' : 'pay-first', mode: i.liveMode, walkthrough: false };
}

let cache: { token: string; expiresAt: number; loadedAt: number } | null = null;
export const resetWalkthroughCache = (): void => { cache = null; };

async function load(): Promise<{ token: string; expiresAt: number } | null> {
  if (cache && Date.now() - cache.loadedAt < TTL_MS) return cache;
  try {
    const r = await ssm.send(new GetParameterCommand({ Name: PARAM, WithDecryption: true }));
    const p = JSON.parse(r.Parameter?.Value ?? '');
    const expiresAt = Date.parse(p?.expiresAt);
    if (typeof p?.token !== 'string' || !p.token || Number.isNaN(expiresAt)) return null;
    cache = { token: p.token, expiresAt, loadedAt: Date.now() };
    return cache;
  } catch {
    return null;
  }
}

const safeEqual = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function isWalkthroughToken(token: string | null | undefined): Promise<boolean> {
  if (typeof token !== 'string' || !token) return false;
  const stored = await load();
  return !!stored && safeEqual(token, stored.token) && Date.now() < stored.expiresAt;
}
