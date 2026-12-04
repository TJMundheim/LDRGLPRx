/**
 * Company step-challenge card data. The org tag is display-only: nothing else
 * in the app depends on orgCode (TJ rule: the tag is never an access gate).
 * Any failure resolves to null so the card simply does not render.
 */
import { pickNextStep, type NextStepCard } from '@my4mlife/next-step';

export interface ChallengeCompany { company: string; rank: number | null; avgSteps: number | null; status: 'ranked' | 'warming-up' }
export interface ChallengeBoard {
  peoId: string;
  window: { start: string; end: string };
  mine: { orgCode: string; company: string; rank: number | null; status: 'ranked' | 'warming-up' };
  companies: ChallengeCompany[];
  updatedAt: string;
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
  | { kind: 'ranked'; text: string }
  | { kind: 'finished'; card: NextStepCard };

export function challengeView(
  board: ChallengeBoard | null,
  now: Date,
  ctx: { sex?: 'male' | 'female' | null; top3?: string[] } = {},
): ChallengeView {
  if (!board) return { kind: 'none' };
  const end = new Date(`${board.window.end}T23:59:59`);
  if (now.getTime() > end.getTime()) {
    return {
      kind: 'finished',
      card: pickNextStep({ surface: 'challenge', sex: ctx.sex ?? undefined, top3: ctx.top3, flags: { challengeFinished: true } }),
    };
  }
  if (board.mine.status === 'warming-up' || board.mine.rank === null) {
    return { kind: 'warming-up', text: "Your company's team is warming up — fewer than 5 people so far." };
  }
  const n = board.companies.filter(c => c.status === 'ranked').length;
  return { kind: 'ranked', text: `Your company: #${board.mine.rank} of ${n} in the step challenge` };
}
