import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { loadOrgRegistry } from '../../audit-complete/src/orgLookup';
import { MIN_PARTICIPANTS } from '../../work-challenge-board/src/board';
import { optedIn } from '../../work-challenge-board/src/handler';
import { buildAwards } from './awards';
import { getUser, usersInPeo, weighRows } from './data';
import { seasonAt, seasonFor } from './season';
import { companyStats, inSeason, personPct, series } from './weigh';

const HEADERS = { 'content-type': 'application/json', 'cache-control': 'private, max-age=60' };
const reply = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({ statusCode, headers: HEADERS, body: JSON.stringify(body) });

export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> {
  // The API Gateway Cognito JWT authorizer has already verified the token; identity comes ONLY from its claims.
  const sub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (typeof sub !== 'string' || !sub) return reply(401, { error: 'unauthorized' });
  try {
    const today = new Date().toISOString().slice(0, 10), s = seasonFor(today);
    const season = { label: s.label, start: s.start, end: s.end, day: s.day };
    const empty = { season, company: null, participants: 0, me: { pct: null, weighIns: 0 }, leaders: [], awards: null };
    const me = await getUser(sub);
    const ORGS = await loadOrgRegistry();
    const orgCode = me?.orgCode ?? '';
    const reg = Object.prototype.hasOwnProperty.call(ORGS, orgCode) ? ORGS[orgCode] : undefined;
    if (!me || !reg) return reply(200, empty);
    const users = await usersInPeo(reg.peoId);
    const tagged = users.filter(u => u.orgCode && ORGS[u.orgCode]);
    const ids = [...new Set([sub, ...tagged.map(u => u.id)])];
    const all = series(await weighRows(ids, seasonAt(Math.max(s.index - 2, -1)).start, today), today);
    const result = (id: string) => personPct(inSeason(all.get(id), s));
    // Company totals: non-family members of the same PEO only, grouped by orgCode.
    const perCo = new Map<string, ReturnType<typeof result>[]>();
    for (const u of tagged) {
      if (u.familyTag || u.peoId !== reg.peoId || ORGS[u.orgCode as string].peoId !== reg.peoId) continue;
      perCo.set(u.orgCode as string, [...(perCo.get(u.orgCode as string) ?? []), result(u.id)]);
    }
    const stats = [...perCo].map(([code, r]) => ({ code, ...companyStats(r) }));
    const mine = stats.find(c => c.code === orgCode) ?? { participants: 0, lbsTogether: 0, avgPct: 0 };
    const ranked = stats.filter(c => c.participants >= MIN_PARTICIPANTS).sort((a, b) => b.avgPct - a.avgPct);
    const isRanked = mine.participants >= MIN_PARTICIPANTS;
    const rank = isRanked ? ranked.findIndex(c => c.avgPct === mine.avgPct) + 1 : null;
    const meRes = result(sub);
    let leaders: { name: string; pct: number }[] = [], awards = null;
    if (isRanked && !me.familyTag) ({ leaders, awards } = buildAwards(optedIn(users, orgCode), all, s));
    return reply(200, {
      season,
      company: isRanked ? { name: reg.company, lbsTogether: mine.lbsTogether, avgPct: mine.avgPct, participants: mine.participants, rank, of: ranked.length } : null,
      participants: mine.participants,
      me: { pct: meRes ? meRes.pct : null, weighIns: inSeason(all.get(sub), s).length },
      leaders, awards,
    });
  } catch (err) {
    console.error('weight-season failed', (err as Error).name);
    return reply(500, { error: 'server_error' });
  }
}
