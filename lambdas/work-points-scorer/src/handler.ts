/** Nightly participation scorer. Writes WorkPoints and WorkRewards for orgs with an active reward only.
 * Never reads a measured value (rules ignore `value`); never logs names, emails or ids. */
import { pointEvents, milestonesReached, weeksCompleted, type Milestone } from '@my4mlife/work-points';
import { listActiveOrgs, listMemberRewardKeys, listOrgMembers, loadActivity, loadLedger, putPoint, putReward } from './data';

interface Reward { active?: boolean; startsAt?: string; endsAt?: string; perMemberCap?: number; milestones?: (Milestone & { rewardLabel: string })[] }

export const handler = async (_event?: unknown, now: Date = new Date()) => {
  const today = now.toISOString().slice(0, 10);
  const stats = { orgs: 0, members: 0, pointsWritten: 0, rewardsWritten: 0, rewardErrors: 0 };
  for (const org of (await listActiveOrgs()) as { orgCode: string; reward: Reward }[]) {
    stats.orgs++;
    const r = org.reward;
    const open = (!r.startsAt || today >= r.startsAt) && (!r.endsAt || today <= r.endsAt);
    for (const m of await listOrgMembers(org.orgCode)) {
      if (m.orgCode !== org.orgCode || m.familyTag) continue; // spouses and family are never in the ledger
      stats.members++;
      const { entries, assessments } = await loadActivity(m.id);
      const counts = entries.filter(e => e.dateActionId.includes('#count-'));
      const lessons = entries.filter(e => /#lesson-\d+$/.test(e.dateActionId)).map(e => e.dateActionId.split('#lesson-')[1]);
      const events = pointEvents({ entries: counts, today, assessments, lessonsRead: lessons, challenges: [] });
      for (const ev of events) {
        if (await putPoint({ userId: m.id, ...ev, earnedAt: now.toISOString(), orgCode: org.orgCode })) stats.pointsWritten++;
      }
      if (!open || !r.milestones?.length) continue;
      // Only points earned on or after the reward start count; the ledger carries when each was earned.
      const from = r.startsAt ?? '';
      const total = (await loadLedger(m.id)).filter(p => (p.earnedAt ?? '').slice(0, 10) >= from).reduce((s, p) => s + (p.points || 0), 0);
      const weeks = weeksCompleted(counts.filter(e => e.dateActionId.slice(0, 10) >= from), today);
      const already = await listMemberRewardKeys(m.id, org.orgCode);
      const keys = milestonesReached({ points: total, weeks }, r.milestones, r.perMemberCap, already);
      for (const key of keys) {
        const ms = r.milestones.find(x => x.key === key)!;
        try {
          if (await putReward({
            rewardId: `${org.orgCode}#${m.id}#${key}`, userId: m.id, orgCode: org.orgCode, milestoneKey: key,
            rewardLabel: ms.rewardLabel, status: 'earned', earnedAt: now.toISOString(),
            deliverTo: m.primaryEmail, firstName: m.firstName,
          })) stats.rewardsWritten++;
        } catch { stats.rewardErrors++; } // points stay; the next run retries
      }
    }
  }
  return stats;
};
