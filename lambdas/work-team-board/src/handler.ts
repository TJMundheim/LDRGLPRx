import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { randomBytes } from 'node:crypto';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { countingWindow, METRICS, parseMetric } from '../../work-challenge-board/src/board';
import { getUser, metricRows } from '../../work-challenge-board/src/data';
import { challengeWindow } from '../../work-challenge-board/src/handler';
import { delMember, loadOrg, putMember, putTeam } from './store';
import { buildTeamBoard } from './teams';

const H = { 'content-type': 'application/json', 'cache-control': 'private, max-age=60' };
const reply = (statusCode: number, body: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }): APIGatewayProxyResultV2 =>
  ({ statusCode, headers, body: JSON.stringify(body) });
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from(randomBytes(6), b => ALPHA[b % ALPHA.length]).join('');
const clean = (s: unknown) => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} '&-]/gu, '').trim().slice(0, 40) : '');

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> {
  const sub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (typeof sub !== 'string' || !sub) return reply(401, { error: 'unauthorized' });
  try {
    const me = await getUser(sub);
    const orgCode = me?.orgCode ?? '';
    const ORGS = await loadOrgRegistry(); // WorkOrg (active) over the ORGS fallback; cached 5 min
    const isOrg = !!me && !me.familyTag && Object.prototype.hasOwnProperty.call(ORGS, orgCode);
    const get = event.requestContext?.http?.method === 'GET';
    if (!isOrg) return get ? reply(200, { teams: [], mine: null }, H) : reply(403, { error: 'forbidden' });
    const { teams, members } = await loadOrg(orgCode);
    const mine = members.find(m => m.userId === sub);
    if (get) {
      const metric = parseMetric(process.env.CHALLENGE_METRIC);
      const win = challengeWindow(), cwin = countingWindow(win); // cwin: dates up to today only
      const rows = members.length ? await metricRows(members.map(m => m.userId), cwin, METRICS[metric].actionId) : [];
      return reply(200, { ...buildTeamBoard(rows, members, teams, cwin, metric, sub), window: win }, H);
    }
    let b: { action?: string; name?: string; code?: string } = {};
    try { b = JSON.parse(event.body ?? '{}'); } catch { return reply(400, { error: 'bad_request' }); }
    if (b.action === 'leave') {
      if (mine) await delMember(orgCode, mine.teamId, sub);
      return reply(200, { ok: true });
    }
    if (mine) return reply(409, { error: 'already_on_a_team' });
    if (b.action === 'create') {
      const name = clean(b.name);
      if (!name) return reply(400, { error: 'name_required' });
      const t = { name, joinCode: code() }, teamId = randomBytes(6).toString('hex');
      await putTeam(orgCode, teamId, t, sub);
      return reply(200, { teamId, joinCode: t.joinCode });
    }
    if (b.action === 'join') {
      const t = teams.find(x => x.joinCode === String(b.code ?? '').trim().toUpperCase());
      if (!t) return reply(404, { error: 'unknown_code' });
      await putMember(orgCode, t.teamId, sub);
      return reply(200, { ok: true });
    }
    return reply(400, { error: 'bad_action' });
  } catch (err) {
    console.error('team-board failed', (err as Error).name);
    return reply(500, { error: 'server_error' });
  }
}
