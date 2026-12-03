import { describe, it, expect, beforeEach } from 'vitest';
import { buildCardUpdateUrl, verifyCardUpdateToken } from './card-update-link';

const KEY = 'test-key';
const NOW = 1_800_000_000_000;
const tok = (u: string) => new URL(u).searchParams.get('t') as string;

beforeEach(() => { process.env.CARD_UPDATE_BASE_URL = 'https://card.example.com/'; });

describe('card update link', () => {
  it('round-trips and uses the env base url', async () => {
    const u = await buildCardUpdateUrl('c1', 'e1', NOW, KEY);
    expect(u.startsWith('https://card.example.com/?t=')).toBe(true);
    expect(await verifyCardUpdateToken(tok(u), NOW + 86400_000, KEY)).toEqual({ contactId: 'c1', encounterId: 'e1' });
  });
  it('valid at 7 days, expired after 8 days', async () => {
    const t = tok(await buildCardUpdateUrl('c1', 'e1', NOW, KEY));
    expect(await verifyCardUpdateToken(t, NOW + 7 * 86400_000, KEY)).not.toBeNull();
    expect(await verifyCardUpdateToken(t, NOW + 8 * 86400_000 + 1000, KEY)).toBeNull();
  });
  it('tamper, wrong key and garbage return null', async () => {
    const t = tok(await buildCardUpdateUrl('c1', 'e1', NOW, KEY));
    const [p, s] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ c: 'c2', e: 'e1', exp: Math.floor(NOW / 1000) + 99999 })).toString('base64url');
    expect(await verifyCardUpdateToken(`${forged}.${s}`, NOW, KEY)).toBeNull();
    expect(await verifyCardUpdateToken(`${p}.${s.replace(/.$/, s.endsWith('0') ? '1' : '0')}`, NOW, KEY)).toBeNull();
    expect(await verifyCardUpdateToken(t, NOW, 'other')).toBeNull();
    expect(await verifyCardUpdateToken('nonsense', NOW, KEY)).toBeNull();
    expect(await verifyCardUpdateToken('', NOW, KEY)).toBeNull();
  });
});
