import { util } from '@aws-appsync/utils';

// APPSYNC_JS: no regex lookbehind etc., so sanitize boardName with a char loop.
// Keeps letters, space, . ' - ; collapses spaces; trims; max 24; '' means unset.
function cleanBoardName(raw) {
  if (typeof raw !== 'string') return '';
  let out = '';
  for (const c of raw.split('')) {
    const isLetter = c.toLowerCase() !== c.toUpperCase();
    const isSpace = c === ' ' || c === '\t' || c === '\n' || c === '\r';
    const ok = isLetter || c === '.' || c === "'" || c === '-';
    if (ok) out += c;
    if (isSpace && out.length > 0 && out[out.length - 1] !== ' ') out += ' ';
  }
  out = out.substring(0, 24);
  return out.endsWith(' ') ? out.substring(0, out.length - 1) : out;
}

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
  // APPSYNC_JS has no `continue`: every skip below is an if-block.
  for (const [k, v] of Object.entries(input)) {
    if (!PRIVILEGED[k] && v !== undefined && v !== null && k !== 'prefs') {
      setExpr.push(`#${k} = :${k}`);
      names[`#${k}`] = k;
      values[`:${k}`] = v;
    }
    if (k === 'prefs' && v !== undefined && v !== null) {
      // MERGE: one SET per incoming prefs key so unrelated prefs (units, timezone...) survive.
      // The prefs map is guaranteed to exist by the previous pipeline function.
      // '#prefs' is only declared when a prefs path is used: DynamoDB rejects unused names.
      for (const [pk, pv0] of Object.entries(v)) {
        // Board prefs: showOnBoard must be a boolean; boardName is sanitized (empty = not written).
        let pv = pv0;
        if (pk === 'showOnBoard' && typeof pv0 !== 'boolean') pv = null;
        if (pk === 'boardName') {
          const cleaned = cleanBoardName(pv0);
          pv = cleaned === '' ? null : cleaned;
        }
        if (pk !== 'smsOptInAt' && pv !== undefined && pv !== null) {
          setExpr.push(`#prefs.#p_${pk} = :p_${pk}`);
          names['#prefs'] = 'prefs';
          names[`#p_${pk}`] = pk;
          values[`:p_${pk}`] = pv;
        }
      }
      // smsOptInAt is server time: stamped only when smsOptIn flips to true, removed on false.
      if (v.smsOptIn === true && ctx.stash.prevSmsOptIn !== true) {
        setExpr.push('#prefs.#smsOptInAt = :smsOptInAt');
        names['#prefs'] = 'prefs';
        names['#smsOptInAt'] = 'smsOptInAt';
        values[':smsOptInAt'] = util.time.nowISO8601();
      } else if (v.smsOptIn === false) {
        remove = ' REMOVE #prefs.#smsOptInAt';
        names['#prefs'] = 'prefs';
        names['#smsOptInAt'] = 'smsOptInAt';
      }
    }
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
