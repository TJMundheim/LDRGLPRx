/**
 * Company step-challenge card data. The org tag is display-only: nothing else
 * in the app depends on orgCode (TJ rule: the tag is never an access gate).
 * Any failure resolves to null so the card simply does not render.
 */
import { raceSentence, type RoutePoint, type RaceEntry } from './texasRace.js';
import { pickNextStep, type NextStepCard } from '@my4mlife/next-step';

export interface ChallengeCompany { company: string; rank: number | null; avgSteps: number | null; status: 'ranked' | 'warming-up' }
export type ChallengeMetric = 'steps' | 'sleep' | 'water' | 'texas';
export interface ChallengeBoard {
  /** Absent on older deployments: treated as 'steps'. */
  metric?: ChallengeMetric;
  unit?: string;
  /** Texas map race only. */
  route?: RoutePoint[];
  peoId: string;
  window: { start: string; end: string };
  mine: { orgCode: string; company: string; rank: number | null; status: 'ranked' | 'warming-up'; miles?: number | null };
  companies: ChallengeCompany[];
  updatedAt: string;
  /** Opted-in names only; absent on older deployments and null until the company is ranked. */
  recognition?: {
    leaders: { name: string; value: number }[];
    awards: {
      top: { name: string; value: number } | null;
      improved: { name: string; pct: number } | null;
      consistent: { name: string; days: number } | null;
    };
  } | null;
}

export const CHALLENGE_PATH = '/api/work/challenge-board';

/** Same HTTP API + env var as logParse.ts and ManageSubscriptionButton (customer-portal-session). */
export const CHALLENGE_API_BASE =
  (import.meta.env.VITE_LEAD_CAPTURE_API_URL as string | undefined) ??
  'https://v9svm8ds74.execute-api.us-east-2.amazonaws.com';

export async function fetchChallengeBoard(o: {
  orgCode?: string | null;
  apiBase?: string;
  getToken: () => string | null;
  fetchImpl?: typeof fetch;
}): Promise<ChallengeBoard | null> {
  if (!o.orgCode || !o.apiBase) return null;
  const token = o.getToken();
  if (!token) return null;
  try {
    const f = o.fetchImpl ?? fetch;
    const res = await f(`${o.apiBase.replace(/\/+$/, '')}${CHALLENGE_PATH}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    return (await res.json()) as ChallengeBoard;
  } catch {
    return null;
  }
}

export type ChallengeView =
  | { kind: 'none' }
  | { kind: 'warming-up'; text: string }
  | { kind: 'ranked'; text: string; route?: RoutePoint[]; miles?: number; standings?: RaceEntry[]; windowStart?: string;
      leaders: { name: string; display: string }[]; awards: string[] }
  | { kind: 'finished'; card: NextStepCard };

const LABEL: Record<ChallengeMetric, { name: string; team: string }> = {
  steps: { name: 'the step challenge', team: 'team' },
  sleep: { name: 'the sleep week', team: 'team' },
  water: { name: 'the hydration challenge', team: 'team' },
  texas: { name: 'the Texas map race', team: 'team' },
};

function recognitionParts(metric: ChallengeMetric, r: ChallengeBoard['recognition']): { leaders: { name: string; display: string }[]; awards: string[] } {
  if (!r) return { leaders: [], awards: [] };
  const fmt = (v: number) => metric === 'texas' ? `${Math.round(v)} mi`
    : metric === 'sleep' ? `${(Math.round(v * 10) / 10).toLocaleString('en-US')} hours/night`
    : metric === 'water' ? `${Math.round(v)} glasses/day`
    : `${Math.round(v).toLocaleString('en-US')} steps/day`;
  const a = r.awards ?? { top: null, improved: null, consistent: null };
  const awards: string[] = [];
  if (a.top) awards.push(`Top: ${a.top.name} · ${fmt(a.top.value)}`);
  if (a.improved) awards.push(`Most improved: ${a.improved.name} · +${a.improved.pct}%`);
  if (a.consistent) awards.push(`Most consistent: ${a.consistent.name} · ${a.consistent.days} ${a.consistent.days === 1 ? 'day' : 'days'}`);
  return { leaders: (r.leaders ?? []).map(l => ({ name: l.name, display: fmt(l.value) })), awards };
}

export function challengeView(
  board: ChallengeBoard | null,
  now: Date,
  ctx: { sex?: 'male' | 'female' | null; top3?: string[]; sleepAvgH?: number | null } = {},
): ChallengeView {
  if (!board) return { kind: 'none' };
  const metric: ChallengeMetric = board.metric && board.metric in LABEL ? board.metric : 'steps';
  const end = new Date(`${board.window.end}T23:59:59`);
  if (now.getTime() > end.getTime()) {
    return {
      kind: 'finished',
      card: pickNextStep({ surface: 'challenge', sex: ctx.sex ?? undefined, top3: ctx.top3, flags: { challengeFinished: true },
        ...(metric === 'sleep' && typeof ctx.sleepAvgH === 'number' ? { vitals: { sleepAvgH: ctx.sleepAvgH } } : {}) }),
    };
  }
  if (board.mine.status === 'warming-up' || board.mine.rank === null) {
    return { kind: 'warming-up', text: metric === 'steps'
      ? "Your company's team is warming up — fewer than 5 people so far."
      : `Your company's team is warming up in ${LABEL[metric].name} — fewer than 5 people so far.` };
  }
  const n = board.companies.filter(c => c.status === 'ranked').length;
  const head = `Your company: #${board.mine.rank} of ${n} in ${LABEL[metric].name}`;
  const sent = metric === 'texas' ? raceSentence(board.route, board.mine.miles) : '';
  const rec = recognitionParts(metric, board.recognition);
  if (!sent) return { kind: 'ranked', text: head, ...rec };
  const standings: RaceEntry[] = board.companies
    .filter(c => c.status === 'ranked' && typeof c.avgSteps === 'number')
    .map(c => ({ name: c.company, miles: c.avgSteps as number, mine: c.company === board.mine.company }));
  if (!standings.some(e => e.mine)) standings.push({ name: board.mine.company, miles: board.mine.miles as number, mine: true });
  return { kind: 'ranked', text: `${head}. ${sent}`, route: board.route, miles: board.mine.miles as number, standings, windowStart: board.window.start, ...rec };
}
