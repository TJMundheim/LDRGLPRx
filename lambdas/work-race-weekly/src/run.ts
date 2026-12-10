// Weekly Texas race email. Orchestration over injected deps; no AWS here. Logs counts only, never an address or name.
import { buildTeamBoard, type Member, type TeamDef } from '../../work-team-board/src/teams';
import type { Row, Window } from '../../work-challenge-board/src/board';
import { buildRaceEmail } from './compose';

export interface Contact { email?: string; familyTag?: string; emailOptOut?: boolean }
export interface Deps {
  sendEnabled: boolean; metric: string; window: Window;
  orgs(): Promise<string[]>;
  loadOrg(orgCode: string): Promise<{ teams: TeamDef[]; members: Member[] }>;
  rows(userIds: string[], win: Window): Promise<Row[]>;
  contact(userId: string): Promise<Contact>;
  send(to: string, subject: string, html: string): Promise<void>;
  log(line: string): void;
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function run(d: Deps): Promise<{ eligible: number; sent: number }> {
  const out = { eligible: 0, sent: 0 };
  const emailed = new Set<string>();
  if (d.metric !== 'texas') { d.log(JSON.stringify({ skipped: 'metric', ...out })); return out; }
  for (const org of await d.orgs()) {
    try {
      const { teams, members } = await d.loadOrg(org);
      if (!members.length) continue;
      const teamOf = new Map<string, string>(); // first row per user wins, same as buildTeamBoard
      for (const m of members) if (!teamOf.has(m.userId)) teamOf.set(m.userId, m.teamId);
      const rows = await d.rows(members.map(m => m.userId), d.window);
      for (const t of teams) {
        const first = members.find(m => m.teamId === t.teamId);
        if (!first) continue;
        const board = buildTeamBoard(rows, members, teams, d.window, 'texas', first.userId);
        if (board.mine?.status !== 'ranked') continue;
        const ranked = board.teams.filter(x => x.status === 'ranked');
        const { subject, html } = buildRaceEmail({
          team: board.mine.name, miles: board.mine.avg!, rank: board.mine.rank, ofRanked: ranked.length,
          top3: ranked.slice(0, 3).map(x => ({ name: x.name, miles: x.avg! })),
        });
        for (const m of [...teamOf].filter(([, tid]) => tid === t.teamId).map(([userId]) => ({ userId }))) {
          try {
            const c = await d.contact(m.userId);
            if (c.familyTag || c.emailOptOut || !c.email || !EMAIL.test(c.email)) continue;
            const addr = c.email.toLowerCase();
            if (emailed.has(addr)) continue; // one email per address per run
            emailed.add(addr);
            out.eligible++;
            if (d.sendEnabled) { await d.send(c.email, subject, html); out.sent++; }
          } catch { d.log('send error'); } // never log the address or user id
        }
      }
    } catch { d.log('org error'); }
  }
  d.log(JSON.stringify({ sendEnabled: d.sendEnabled, ...out }));
  return out;
}
