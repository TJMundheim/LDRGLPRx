import { describe, it, expect, vi } from 'vitest';
import { handle } from './handler';

const ev = (body: any, method = 'POST') => ({ requestContext: { http: { method } }, headers: { origin: 'https://www.my4mlife.com' }, body: typeof body === 'string' ? body : JSON.stringify(body) }) as any;
const good = { kind: 'employer', company: 'Acme', name: 'Jane Doe', email: 'j@acme.com', consent: true, hp: '', t: 9000 };

describe('handler', () => {
  it('OPTIONS 204', async () => { expect((await handle(ev('', 'OPTIONS'), vi.fn() as any) as any).statusCode).toBe(204); });
  it('bad JSON 400', async () => { expect((await handle(ev('{'), vi.fn() as any) as any).statusCode).toBe(400); });
  it('honeypot returns 200 and does nothing', async () => {
    const run = vi.fn();
    const r: any = await handle(ev({ ...good, hp: 'bot' }), run as any);
    expect(r.statusCode).toBe(200); expect(run).not.toHaveBeenCalled();
  });
  it('invalid 400, success 200 with links', async () => {
    const run = vi.fn(async () => ({ orgCode: 'acme', joinLink: 'j', kitLink: 'k' }));
    expect((await handle(ev({ ...good, email: 'x' }), run as any) as any).statusCode).toBe(400);
    const r: any = await handle(ev(good), run as any);
    expect(r.statusCode).toBe(200); expect(JSON.parse(r.body).orgCode).toBe('acme');
  });
  it('store failure 500', async () => {
    const r: any = await handle(ev(good), vi.fn(async () => { throw new Error('x'); }) as any);
    expect(r.statusCode).toBe(500);
  });
});
