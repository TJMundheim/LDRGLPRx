// `push-patch-refill.mjs grant`: authorize refills on an approved encounter. Dry run unless --apply. Prints no name or address.
import { ddbLib } from './push-patch-partner-orders.mjs';
import { buildAuth, partnerRefFromSession, grantProblem, encId } from './push-patch-refill-lib.mjs';
import { isStackSku } from '../../lambdas/_shared/push-patch-decision-core/src/partner-credit.ts';
import { nextBox, nextBoxBase } from '../../lambdas/_shared/push-patch-decision-core/src/box-number.ts';
import { carryOver, parseDrop } from './push-patch-refill-carry.mjs';

const TABLE = 'PatientRecords';

// The original session's prefix decides the Stripe account; an explicit --mode that disagrees is refused.
function sessionMode(enc, o, die) {
  const m = /^cs_(live|test)_/.exec(enc.sessionId ?? '')?.[1];
  if (m && o.flags.mode && o.flags.mode !== m) die(`Refusing: --mode ${o.flags.mode} but the original session is ${m} mode`);
  return m ?? o.mode;
}

export async function runGrant({ ddb, getStripe, o, die }) {
  const { GetCommand, UpdateCommand } = ddbLib(), f = o.flags, Key = { contactId: f.contact, sk: `encounter#${encId(f.encounter)}` };
  let drop;
  try { drop = parseDrop(f.drop, f['partner-ref']); } catch (e) { die(e.message); }
  const enc = (await ddb.send(new GetCommand({ TableName: TABLE, Key, ConsistentRead: true }))).Item;
  const bad = grantProblem(enc, f.product);
  if (bad) die(`Refusing: ${bad}`);
  const old = enc.refillAuth, patch = !f.product, glp1 = enc.lane === 'glp1' && !patch;
  if (patch && !enc.sessionId) die('Refusing: encounter has no sessionId to derive partner attribution from');
  const mode = sessionMode(enc, o, die);
  let stripe;
  const getS = async () => (stripe ??= await getStripe(mode));

  // Who earns on these refills: what the patient already has, else the approved quote, else the original Checkout session.
  let partnerRef;
  if (!old?.partnerRef && !f['partner-ref'] && !drop.has('partner') && (patch || glp1)) {
    partnerRef = enc.quote?.partnerRef;
    if (!partnerRef && enc.sessionId) { const s = await getS(); partnerRef = await partnerRefFromSession(await s.checkout.sessions.retrieve(enc.sessionId), s); }
  }
  const fresh = buildAuth({ refills: f.refills, sku: enc.sku, authorizedBy: f['authorized-by'], providerId: f['provider-id'], partnerRef, product: f.product, expires: f.expires });
  const { auth, kept, dropped } = carryOver(old, fresh, { drop, partnerRef: f['partner-ref'] });
  // A stack's monthly box count goes on across grants (the patch set comes in two boxes of three); refillsUsed restarts at 0.
  if (isStackSku(auth.sku) && nextBoxBase(old) > 0) auth.boxBase = nextBoxBase(old);
  if (auth.subscriptionId) {
    const sub = await (await getS()).subscriptions.retrieve(auth.subscriptionId);
    if (['canceled', 'incomplete_expired'].includes(sub.status)) die(`Refusing: auto-ship ${auth.subscriptionId} has ended in Stripe, so keeping it would leave the patient unable to start a new one. Run again with --drop auto-ship`);
    if (sub.cancel_at_period_end || sub.cancel_at) console.log(`NOTE: auto-ship ${auth.subscriptionId} is set to end in Stripe. More refills do not restart it: resume it in Stripe, or use --drop auto-ship and send a refill link.`);
  }
  if (old) console.log(`NOTE: replaces the current authorization (${old.status}, ${old.refillsUsed}/${old.refillsAuthorized} used) with ${f.refills} new refills.`);
  if (auth.boxBase) console.log(`NOTE: the box count goes on: the next box is ${nextBox(auth)}.`);
  if (kept.length) console.log(`KEPT from it: ${kept.join('; ')}`);
  if (dropped.length) console.log(`DROPPED from it: ${dropped.join('; ')}`);
  console.log(JSON.stringify({ ...auth, ...(auth.shipTo ? { shipTo: '(on file)' } : {}) }, null, 2));
  if (!o.apply) return console.log('DRY RUN: nothing written. Re-run with --apply to write.');
  try {
    await ddb.send(new UpdateCommand({ TableName: TABLE, Key, UpdateExpression: 'SET refillAuth = :a, updatedAt = :now',
      ConditionExpression: `${patch ? '#state = :sw' : '#state IN (:sw, :fu)'} AND attribute_not_exists(refundStatus) AND ${old ? 'refillAuth = :old' : 'attribute_not_exists(refillAuth)'}`,
      ExpressionAttributeNames: { '#state': 'state' },
      ExpressionAttributeValues: { ':a': auth, ':sw': 'script-written', ':now': new Date().toISOString(), ...(patch ? {} : { ':fu': 'fulfilled' }), ...(old ? { ':old': old } : {}) } }));
  } catch (e) { if (e.name === 'ConditionalCheckFailedException') return die('Refusing: the encounter changed while this ran; nothing was written. Run it again.'); throw e; }
  console.log('Written.');
}
