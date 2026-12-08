import { describe, it, expect, vi } from 'vitest';
import { handle } from './handler';

const ev = (code?: string) => ({ queryStringParameters: code === undefined ? undefined : { code } }) as any;

describe('handle', () => {
  it('200 has cache header and json', async () => {
    const r: any = await handle(ev('acme'), async () => ({ status: 200 as const, body: { company: 'A' } }));
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toBe('application/json');
    expect(r.headers['cache-control']).toBe('public, max-age=300');
    expect(JSON.parse(r.body)).toEqual({ company: 'A' });
  });
  it('404 cached briefly, 400/503 not', async () => {
    const f = (status: 400 | 404 | 503) => handle(ev("a"), async () => ({ status, body: {} })) as any;
    expect((await f(404)).headers['cache-control']).toBe('public, max-age=60');
    expect((await f(400)).headers['cache-control']).toBeUndefined();
    expect((await f(503)).headers['cache-control']).toBeUndefined();
  });
  it('missing code passes empty string', async () => {
    const run = vi.fn(async () => ({ status: 400 as const, body: {} }));
    await handle(ev(), run);
    expect(run).toHaveBeenCalledWith('');
  });
});
