import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { reply, botCheck } from './http';
import { validate } from './validate';
import { signup } from './signup';
import { realDeps } from './store';

type Run = typeof signup extends (s: infer S, d: any) => infer R ? (s: S) => R : never;

/**
 * My4MLife at Work self-serve signup: POST /api/work/org-signup
 * Body: { kind: 'employer'|'peo', company, name, email, headcount?, peoId?, logoUrl?, consent, hp, t }
 * Logs outcome codes only: never email, name or company.
 */
export async function handle(event: APIGatewayProxyEventV2, run: Run): Promise<APIGatewayProxyResultV2> {
  const origin = (event.headers?.['origin'] ?? event.headers?.['Origin']) as string | undefined;
  if (event.requestContext?.http?.method === 'OPTIONS') return reply(204, {}, origin);
  let body: any;
  try { body = event.body ? JSON.parse(event.body) : {}; } catch { return reply(400, { error: 'invalid JSON body' }, origin); }
  if (!body || typeof body !== 'object') return reply(400, { error: 'invalid JSON body' }, origin);
  const bot = botCheck(body);
  if (bot) { console.log(`[work-org-signup] bot-blocked ${bot}`); return reply(200, { ok: true }, origin); }
  const s = validate(body);
  if (typeof s === 'string') { console.log('[work-org-signup] invalid'); return reply(400, { error: s }, origin); }
  try {
    const r = await run(s);
    console.log(`[work-org-signup] ${r.existing ? 'existing' : 'created'} ${s.kind}`);
    return reply(200, { ok: true, ...r }, origin);
  } catch { console.error('[work-org-signup] failed'); return reply(500, { error: 'Something went wrong. Please try again.' }, origin); }
}

export const handler = (event: APIGatewayProxyEventV2) => handle(event, (s) => signup(s, realDeps()));
