import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { getOrCreateCode, type Kind } from './store';

const HEADERS = { 'content-type': 'application/json', 'cache-control': 'private, no-store' };
const reply = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode, headers: HEADERS, body: JSON.stringify(body),
});

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> {
  // The API Gateway Cognito JWT authorizer has already verified the token; identity comes ONLY from its claims.
  const sub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (typeof sub !== 'string' || !sub) return reply(401, { error: 'unauthorized' });
  const kind = event.queryStringParameters?.kind;
  if (kind !== 'spouse' && kind !== 'parent') return reply(400, { error: 'bad_kind' });
  try {
    const code = await getOrCreateCode(sub, kind as Kind);
    if (!code) return reply(409, { error: 'too_many_codes' });
    return reply(200, { url: `https://www.my4mlife.com/work/join?fam=${code}` });
  } catch (err) {
    console.error('family-link failed', (err as Error).name);
    return reply(500, { error: 'server_error' });
  }
}
