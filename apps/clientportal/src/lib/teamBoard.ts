/**
 * Team challenge client (inside one company). Bearer token, fails alone: any
 * error resolves to null so the card simply shows nothing. No person is ever named.
 */
import { CHALLENGE_API_BASE } from './workChallenge.js';
import { raceSentence, type RoutePoint, type RaceEntry } from './texasRace.js';

export interface TeamStanding { name: string; status: 'ranked' | 'warming-up'; rank: number | null; avg: number | null }
export interface TeamBoard {
  metric?: string; unit?: string; route?: RoutePoint[]; window?: { start: string; end: string };
  teams: (TeamStanding & { mine: boolean })[];
  mine: (TeamStanding & { joinCode: string }) | null;
}
export const TEAM_API_BASE = CHALLENGE_API_BASE;

async function call(o: { apiBase?: string; getToken: () => string | null; fetchImpl?: typeof fetch }, path: string, init: RequestInit = {}) {
  const token = o.getToken();
  if (!o.apiBase || !token) return null;
  try {
    const res = await (o.fetchImpl ?? fetch)(`${o.apiBase.replace(/\/+$/, '')}${path}`, {
      ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { 'content-type': 'application/json' } : {}) },
    });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
type Opts = { apiBase?: string; getToken: () => string | null; fetchImpl?: typeof fetch };

export async function fetchTeamBoard(o: Opts & { orgCode?: string | null }): Promise<TeamBoard | null> {
  if (!o.orgCode) return null;
  return (await call(o, '/api/work/team-board')) as TeamBoard | null;
}

export async function teamAction(o: Opts, body: { action: 'create'; name: string } | { action: 'join'; code: string } | { action: 'leave' }): Promise<boolean> {
  return (await call(o, '/api/work/team', { method: 'POST', body: JSON.stringify(body) })) !== null;
}

export type TeamView =
  | { kind: 'none'; text: string }
  | { kind: 'warming-up'; name: string; text: string; joinCode: string }
  | { kind: 'ranked'; name: string; text: string; joinCode: string; route?: RoutePoint[]; miles?: number; standings?: RaceEntry[]; windowStart?: string };

export function teamView(b: TeamBoard | null): TeamView | null {
  if (!b) return null;
  if (!b.mine) return { kind: 'none', text: 'Start a team or join one with a code' };
  const m = b.mine;
  if (m.status !== 'ranked' || m.avg === null) return { kind: 'warming-up', name: m.name, joinCode: m.joinCode, text: 'Your team is warming up' };
  const n = b.teams.filter(t => t.status === 'ranked').length;
  if (b.metric === 'texas') {
    const head = m.rank ? `Your team: #${m.rank} of ${n} in the Texas map race` : 'Your team is in the Texas map race';
    const sent = raceSentence(b.route, m.avg);
    const base = { kind: 'ranked' as const, name: m.name, joinCode: m.joinCode };
    if (!sent) return { ...base, text: head };
    return { ...base, text: `${head}. ${sent}`, route: b.route, miles: m.avg, windowStart: b.window?.start,
      standings: b.teams.filter(t => t.status === 'ranked' && typeof t.avg === 'number').map(t => ({ name: t.name, miles: t.avg as number, mine: t.mine })) };
  }
  const avg = `${m.avg.toLocaleString('en-US')} ${b.unit ?? 'steps/day'} average`;
  return { kind: 'ranked', name: m.name, joinCode: m.joinCode, text: m.rank ? `Your team: #${m.rank} of ${n}, ${avg}` : `Your team: ${avg}` };
}
