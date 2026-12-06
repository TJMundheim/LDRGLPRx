import { util } from '@aws-appsync/utils';

// Employee-owned: keyed on the caller's sub only (no userId argument).
export function request(ctx) {
  return {
    operation: 'Query',
    query: {
      expression: '#pk = :pk',
      expressionNames: { '#pk': 'userId' },
      expressionValues: util.dynamodb.toMapValues({ ':pk': ctx.identity.sub }),
    },
    scanIndexForward: true,
    limit: ctx.args.limit ?? 100,
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result.items ?? [];
}
