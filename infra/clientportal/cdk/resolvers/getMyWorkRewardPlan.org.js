import { util } from '@aws-appsync/utils';

// Pipeline function 2: the org's reward plan only. Employer-funded and the same for
// every member; no per-member data and no delivery details.
export function request(ctx) {
  return { operation: 'GetItem', key: util.dynamodb.toMapValues({ orgCode: ctx.stash.orgCode }) };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  const r = ctx.result && ctx.result.reward;
  if (!r) return null;
  return {
    active: r.active === true,
    milestones: (r.milestones ?? []).map((m) => ({ key: m.key, kind: m.kind, threshold: m.threshold, rewardLabel: m.rewardLabel })),
    perMemberCap: r.perMemberCap ?? null,
    startsAt: r.startsAt ?? null,
    endsAt: r.endsAt ?? null,
  };
}
