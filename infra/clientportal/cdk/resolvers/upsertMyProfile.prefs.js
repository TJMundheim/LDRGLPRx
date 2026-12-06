import { util } from '@aws-appsync/utils';

// Pipeline function 1 of upsertMyProfile. When prefs are being saved, make sure the prefs map
// exists (so the next function can SET individual prefs.* paths) and stash the prior smsOptIn
// so the server only stamps smsOptInAt on a real opt-in flip. Otherwise a plain GetItem.
export function request(ctx) {
  const key = util.dynamodb.toMapValues({ id: ctx.identity.sub });
  if (!ctx.args.input || !ctx.args.input.prefs) return { operation: 'GetItem', key };
  return {
    operation: 'UpdateItem',
    key,
    update: {
      expression: 'SET #prefs = if_not_exists(#prefs, :empty)',
      expressionNames: { '#prefs': 'prefs' },
      expressionValues: util.dynamodb.toMapValues({ ':empty': {} }),
    },
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  ctx.stash.prevSmsOptIn = ctx.result && ctx.result.prefs ? ctx.result.prefs.smsOptIn === true : false;
  return ctx.result;
}
