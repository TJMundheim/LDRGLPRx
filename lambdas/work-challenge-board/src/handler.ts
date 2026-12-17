import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { buildRecognition } from './awards';
import { buildBoard, countingWindow, currentMonthWindow, METRICS, parseMetric, prevMonthWindow, STEPS_ACTION, type Window } from './board';
import { getUser, metricRows, usersInPeo, type PeoUser } from './data';

const HEADERS = { 'content-type': 'application/json', 'cache-control': 'private, max-age=60' };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const reply = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode, headers: HEADERS, body: JSON.stringify(body),
});

export function challengeWindow(env = process.env, now = new Date()): Window {
  const { CHALLENGE_START: s, CHALLENGE_END: e } = env;
  return s && e && ISO.test(s) && ISO.test(e) && s <= e ? { start: s, end: e } : currentMonthWindow(now);
}

/** Opted-in, non-family members of the caller's own company, with a display name. Nobody else. */
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
export const optedIn = (users: PeoUser[], orgCode: string) => users.flatMap(u => {
  const name = str(u.prefs?.boardName) || str(u.firstName);
  return u.orgCode === orgCode && !u.familyTag && u.prefs?.showOnBoard === true && name ? [{ id: u.id, name }] : [];
});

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
    const win = challengeWindow(), cwin = countingWindow(win); // cwin: dates up to today only
    const users = await usersInPeo(reg.peoId);
    const metric = parseMetric(process.env.CHALLENGE_METRIC);
    const rows = await metricRows(users.filter(u => u.orgCode && ORGS[u.orgCode]).map(u => u.id), cwin, METRICS[metric].actionId);
    const board = buildBoard(rows, users, ORGS, cwin, orgCode, new Date().toISOString(), metric)!;
    board.window = win; // the app shows the full month
    let recognition = null;
    // Names go to coworkers only: family accounts (who also see the board) get none.
    if (board.mine.status === 'ranked' && !me.familyTag) {
      const people = optedIn(users, orgCode), ids = people.map(p => p.id);
      const steps = METRICS[metric].actionId === STEPS_ACTION ? [] : await metricRows(ids, cwin, STEPS_ACTION);
      const prevRows = await metricRows(ids, prevMonthWindow(win), STEPS_ACTION);
      recognition = buildRecognition({ people, rows: [...rows, ...steps], prevRows, win: cwin, metric });
    }
    return reply(200, { ...board, recognition });
  } catch (err) {
    console.error('challenge-board failed', (err as Error).name);
    return reply(500, { error: 'server_error' });
  }
}
