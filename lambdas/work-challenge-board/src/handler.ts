import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { buildBoard, currentMonthWindow, METRICS, parseMetric, type Window } from './board';
import { getUser, metricRows, usersInPeo } from './data';

const HEADERS = { 'content-type': 'application/json', 'cache-control': 'private, max-age=60' };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const reply = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode, headers: HEADERS, body: JSON.stringify(body),
});

export function challengeWindow(env = process.env, now = new Date()): Window {
  const { CHALLENGE_START: s, CHALLENGE_END: e } = env;
  return s && e && ISO.test(s) && ISO.test(e) && s <= e ? { start: s, end: e } : currentMonthWindow(now);
}

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> {
  // The API Gateway Cognito JWT authorizer has already verified the token; identity comes ONLY from its claims.
  const sub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (typeof sub !== 'string' || !sub) return reply(401, { error: 'unauthorized' });
  try {
    const me = await getUser(sub);
    const ORGS = await loadOrgRegistry(); // WorkOrg (active) over the ORGS fallback; cached 5 min
    const orgCode = me?.orgCode ?? '';
    const reg = Object.prototype.hasOwnProperty.call(ORGS, orgCode) ? ORGS[orgCode] : undefined;
    if (!me || !reg) return reply(200, { mine: null });
    const win = challengeWindow();
    const users = await usersInPeo(reg.peoId);
    const metric = parseMetric(process.env.CHALLENGE_METRIC);
    const rows = await metricRows(users.filter(u => u.orgCode && ORGS[u.orgCode]).map(u => u.id), win, METRICS[metric].actionId);
    return reply(200, buildBoard(rows, users, ORGS, win, orgCode, new Date().toISOString(), metric));
  } catch (err) {
    console.error('challenge-board failed', (err as Error).name);
    return reply(500, { error: 'server_error' });
  }
}
