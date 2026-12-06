/** Pure helpers for the member's points card. Participation only; nothing here reads a health value. */
export interface PlanMilestone { key: string; kind: 'points' | 'weeks'; threshold: number; rewardLabel: string }

/** The next points milestone not yet reached, with how many points remain. */
export function nextPointsMilestone(total: number, plan: PlanMilestone[] = []): { remaining: number; rewardLabel: string } | null {
  const next = plan.filter((m) => m.kind === 'points' && m.threshold > total).sort((a, b) => a.threshold - b.threshold)[0];
  return next ? { remaining: next.threshold - total, rewardLabel: next.rewardLabel } : null;
}
