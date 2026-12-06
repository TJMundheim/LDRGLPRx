import { util } from '@aws-appsync/utils';

function isAdmin(ctx) {
  const g1 = ctx.identity.groups;
  const g2 = ctx.identity.claims ? ctx.identity.claims['cognito:groups'] : null;
  const groups = g1 ? g1 : (g2 ? g2 : []);
  return Array.isArray(groups) && groups.includes('Admins');
}

// Marks one earned reward delivered. Conditional: only an "earned" row moves.
export function request(ctx) {
  if (!isAdmin(ctx)) util.unauthorized();
  const now = util.time.nowISO8601();
  const note = ctx.args.note ? String(ctx.args.note).slice(0, 500) : '';
  return {
    operation: 'UpdateItem',
    key: util.dynamodb.toMapValues({ rewardId: ctx.args.rewardId }),
    update: {
      expression: 'SET #status = :done, #fulfilledAt = :now, #fulfilledBy = :by, #note = :note',
      expressionNames: { '#status': 'status', '#fulfilledAt': 'fulfilledAt', '#fulfilledBy': 'fulfilledBy', '#note': 'note' },
      expressionValues: util.dynamodb.toMapValues({ ':done': 'fulfilled', ':now': now, ':by': ctx.identity.sub, ':note': note }),
    },
    condition: {
      expression: 'attribute_exists(#rid) AND #status = :earned',
      expressionNames: { '#rid': 'rewardId', '#status': 'status' },
      expressionValues: util.dynamodb.toMapValues({ ':earned': 'earned' }),
    },
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
