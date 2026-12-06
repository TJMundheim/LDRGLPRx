import { util } from '@aws-appsync/utils';

export function request(ctx) {
  const sub = ctx.identity.sub;
  const email = ctx.identity.claims?.email ?? '';
  const now = util.time.nowISO8601();
  const input = ctx.args.input ?? {};
  // Entitlement/billing fields are backend-only — a signed-in user must never
  // self-escalate these via this self-service mutation (audit 2026-07-07).
  const PRIVILEGED = { tier: true, hasActiveSubscription: true, stripeCustomerId: true };
  const setExpr = ['#owner = :owner', '#updatedAt = :updatedAt'];
  const names = { '#owner': 'owner', '#updatedAt': 'updatedAt' };
  const values = { ':owner': sub, ':updatedAt': now };
  let remove = '';
  for (const [k, v] of Object.entries(input)) {
    if (PRIVILEGED[k] || v === undefined || v === null) continue;
    if (k === 'prefs') {
      // MERGE: one SET per incoming prefs key so unrelated prefs (units, timezone...) survive.
      // The prefs map is guaranteed to exist by the previous pipeline function.
      names['#prefs'] = 'prefs';
      for (const [pk, pv] of Object.entries(v)) {
        if (pk === 'smsOptInAt' || pv === undefined || pv === null) continue;
        setExpr.push(`#prefs.#p_${pk} = :p_${pk}`);
        names[`#p_${pk}`] = pk;
        values[`:p_${pk}`] = pv;
      }
      // smsOptInAt is server time: stamped only when smsOptIn flips to true, removed on false.
      if (v.smsOptIn === true && ctx.stash.prevSmsOptIn !== true) {
        setExpr.push('#prefs.#smsOptInAt = :smsOptInAt');
        names['#smsOptInAt'] = 'smsOptInAt';
        values[':smsOptInAt'] = util.time.nowISO8601();
      } else if (v.smsOptIn === false) {
        remove = ' REMOVE #prefs.#smsOptInAt';
        names['#smsOptInAt'] = 'smsOptInAt';
      }
      continue;
    }
    setExpr.push(`#${k} = :${k}`);
    names[`#${k}`] = k;
    values[`:${k}`] = v;
  }
  return {
    operation: 'UpdateItem',
    key: util.dynamodb.toMapValues({ id: sub }),
    update: {
      expression: `SET ${setExpr.join(', ')}, #primaryEmail = if_not_exists(#primaryEmail, :primaryEmail), #createdAt = if_not_exists(#createdAt, :createdAt)${remove}`,
      expressionNames: { ...names, '#primaryEmail': 'primaryEmail', '#createdAt': 'createdAt' },
      expressionValues: util.dynamodb.toMapValues({ ...values, ':primaryEmail': email, ':createdAt': now }),
    },
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
