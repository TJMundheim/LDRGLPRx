import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { lookup, type Result } from './lookup';
import { realGet } from './store';

/** My4MLife at Work public org lookup: GET /api/work/org?code=<code>. Logs a short tag only, never the code. */
export async function handle(event: APIGatewayProxyEventV2, run: (code: string) => Promise<Result>): Promise<APIGatewayProxyResultV2> {
  const r = await run(event.queryStringParameters?.code ?? '');
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  // 404 stays short so a brand-new company's link is not stuck generic.
  if (r.status === 200) headers['cache-control'] = 'public, max-age=300';
  else if (r.status === 404) headers['cache-control'] = 'public, max-age=60';
  return { statusCode: r.status, headers, body: JSON.stringify(r.body) };
}

export const handler = (event: APIGatewayProxyEventV2) => handle(event, (code) => lookup(code, realGet));
