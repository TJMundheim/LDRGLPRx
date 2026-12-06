import { util, runtime } from '@aws-appsync/utils';

// Pipeline function 1: read the caller's own Users row for orgCode. Family members
// (familyTag) and people without an org get null — they never see an org plan.
export function request(ctx) {
  return { operation: 'GetItem', key: util.dynamodb.toMapValues({ id: ctx.identity.sub }) };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  const u = ctx.result;
  if (!u || !u.orgCode || u.familyTag) runtime.earlyReturn(null);
  ctx.stash.orgCode = u.orgCode;
  return u;
}
