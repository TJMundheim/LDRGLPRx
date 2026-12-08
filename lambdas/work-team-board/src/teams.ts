/** Pure team board. No I/O. Output never carries a user id, name or email, and never another team's join code. */
import { ROUTE } from '../../work-challenge-board/src/texas';
import { METRICS, personValue, type Metric, type Row, type Window } from '../../work-challenge-board/src/board';

export const MIN_TEAM = 5;
export interface TeamDef { teamId: string; name: string; joinCode: string }
export interface Member { userId: string; teamId: string }
export interface TeamRow { name: string; status: 'ranked' | 'warming-up'; rank: number | null; avg: number | null; mine: boolean }
export interface MyTeam { name: string; status: 'ranked' | 'warming-up'; rank: number | null; avg: number | null; joinCode: string }

export function buildTeamBoard(rows: Row[], members: Member[], teams: TeamDef[], win: Window, metric: Metric, me: string) {
  const { actionId, decimals, unit } = METRICS[metric];
  const f = 10 ** decimals;
  const teamOf = new Map<string, string>();
  for (const m of members) if (!teamOf.has(m.userId)) teamOf.set(m.userId, m.teamId); // one team per member
  const per = new Map<string, { sum: number; days: number }>();
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || !teamOf.has(r.userId)) continue;
    const date = r.dateActionId.slice(0, i);
    if (r.dateActionId.slice(i + 1) !== actionId || date < win.start || date > win.end) continue;
    if (typeof r.value !== 'number' || !(r.value > 0)) continue;
    const a = per.get(r.userId) ?? { sum: 0, days: 0 };
    a.sum += r.value; a.days += 1; per.set(r.userId, a);
  }
  const size = new Map<string, number>();
  for (const t of teamOf.values()) size.set(t, (size.get(t) ?? 0) + 1);
  const avgs = new Map<string, number[]>();
  for (const [u, a] of per) { const t = teamOf.get(u)!; avgs.set(t, [...(avgs.get(t) ?? []), personValue(metric, a.sum, a.days)]); }
  const scored = teams.map(t => {
    const p = avgs.get(t.teamId) ?? [];
    const ok = (size.get(t.teamId) ?? 0) >= MIN_TEAM && p.length >= MIN_TEAM;
    return { t, avg: ok ? Math.round((p.reduce((s, x) => s + x, 0) / p.length) * f) / f : null };
  });
  const ranked = scored.filter(s => s.avg !== null).sort((x, y) => y.avg! - x.avg! || x.t.name.localeCompare(y.t.name));
  const canRank = ranked.length >= 2;
  const rankOf = new Map<string, number>();
  ranked.forEach((s, i) => rankOf.set(s.t.teamId, canRank ? (i > 0 && ranked[i - 1].avg === s.avg ? rankOf.get(ranked[i - 1].t.teamId)! : i + 1) : 0));
  const myTeamId = teamOf.get(me);
  const view = (s: (typeof scored)[number]) => ({
    name: s.t.name, status: s.avg === null ? 'warming-up' as const : 'ranked' as const,
    rank: s.avg !== null && canRank ? rankOf.get(s.t.teamId)! : null, avg: s.avg,
  });
  const order = [...ranked, ...scored.filter(s => s.avg === null).sort((x, y) => x.t.name.localeCompare(y.t.name))];
  const mineS = scored.find(s => s.t.teamId === myTeamId);
  return {
    metric, unit, window: win, ...(metric === 'texas' ? { route: ROUTE } : {}),
    teams: order.map(s => ({ ...view(s), mine: s.t.teamId === myTeamId })) as TeamRow[],
    mine: mineS ? ({ ...view(mineS), joinCode: mineS.t.joinCode } as MyTeam) : null,
  };
}
