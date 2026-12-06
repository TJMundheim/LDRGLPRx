import { util } from '@aws-appsync/utils';

// Employee-owned: byUser GSI, keyed on the caller's sub only. The schema type
// WorkRewardMine drops deliverTo and every coordinator field.
export function request(ctx) {
  return {
    operation: 'Query',
    index: 'byUser',
    query: {
      expression: '#pk = :pk',
      expressionNames: { '#pk': 'userId' },
      expressionValues: util.dynamodb.toMapValues({ ':pk': ctx.identity.sub }),
    },
    limit: 100,
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result.items ?? [];
}
