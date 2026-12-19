#!/usr/bin/env node
// Push Patch refills admin. Dry run by default; --apply writes. --mode test|live (default test) picks the Stripe account.
//   node infra/scripts/push-patch-refill.mjs find  --email E
//   node infra/scripts/push-patch-refill.mjs grant --contact ID --encounter ENC --refills 8 --authorized-by "Name" [--provider-id X] [--mode live] [--apply]
//   node infra/scripts/push-patch-refill.mjs grant --contact ID --encounter ENC --refills 2 --product gut-brain-rx --authorized-by "Name" [--expires YYYY-MM-DD] [--mode live] [--apply]
//     (--product = manual-pharmacy Rx refills: fulfillment 'manual', interval from the catalog; eligible: non-push-patch encounter, state fulfilled or script-written, not refunded)
//     GLPs: --product glp1-sema|glp1-tirzep|glp1-reta on the patient's approved GLP encounter (same medicine only) authorizes more refills without a new order.
//     GLP stacks: the same, with --product glp1-{sema,tirzep,reta}-tesa (with tesamorelin) or glp1-{sema,tirzep,reta}-super (with tesamorelin and patch sets).
//       The box count goes on from the old authorization, so a super stack keeps its patch sets in two boxes of three. A new order through the form starts at box 1.
//   An existing authorization is replaced: new count, dates and signer. Kept unless overridden: special refill price, partner, auto-ship, shipping address.
//     overrides: --drop special-price,partner,auto-ship,ship-to (any of them)   --partner-ref CODE
//   node infra/scripts/push-patch-refill.mjs link  --contact ID --encounter ENC [--days 14]      (prints a signed URL; sends nothing)
// grant: eligibility = push-patch lane, state script-written, no refundStatus (same as grantRefills); writes refillAuth with a condition on state.
// With no partner on file, grant reads the approved quote, then the original Checkout session (account picked from its cs_live_/cs_test_ prefix).
// Keys: Secrets Manager `all-stripe-keys` and SSM /my4mlife/push-patch/refill-hmac-key (us-east-2); never printed.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs, buildLinkUrl, encId } from './push-patch-refill-lib.mjs';
import { runGrant } from './push-patch-refill-grant.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const REGION = 'us-east-2';
const TABLE = 'PatientRecords';
const KEY_PARAM = '/my4mlife/push-patch/refill-hmac-key';
const die = (m) => { console.error(m); process.exit(2); };

let o;
try { o = parseArgs(process.argv.slice(2)); } catch (e) { die(e.message); }

const req = createRequire(path.join(root, 'lambdas/push-patch-refill/') + 'package.json');
const { DynamoDBClient } = req('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand } = req('@aws-sdk/lib-dynamodb');
const { SSMClient, GetParameterCommand } = req('@aws-sdk/client-ssm');
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));

async function stripeClient(mode) {
  const sreq = createRequire(path.join(root, 'lambdas/_shared/stripe-client/') + 'package.json');
  const Stripe = sreq('stripe');
  const { SecretsManagerClient, GetSecretValueCommand } = sreq('@aws-sdk/client-secrets-manager');
  const s = await new SecretsManagerClient({ region: REGION }).send(new GetSecretValueCommand({ SecretId: 'all-stripe-keys' }));
  return new Stripe(JSON.parse(s.SecretString)[`stripe-${mode}-secret`], { apiVersion: '2025-02-24.acacia' });
}

if (o.cmd === 'find') {
  // Same derivation as @my4mlife/contact-id deriveContactId (uuid v5 over the lowercased email).
  const uuid = createRequire(path.join(root, 'lambdas/_shared/contact-id/') + 'package.json')('uuid');
  const contactId = uuid.v5(o.flags.email.trim().toLowerCase(), 'f0e1d2c3-b4a5-4968-87a6-95c4d3e2f1a0');
  const r = await ddb.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'contactId = :c AND begins_with(sk, :p)', ExpressionAttributeValues: { ':c': contactId, ':p': 'encounter#' } }));
  console.log(`contactId: ${contactId}`);
  for (const e of (r.Items ?? []).filter((x) => !x.refillOf && (x.lane === 'push-patch' || x.lane === 'glp1' || x.refillAuth))) {
    const a = e.refillAuth;
    console.log(`  ${e.sk.slice(10)}  state=${e.state}  sku=${e.sku}  created=${e.createdAt ?? '-'}  refill=${a ? `${a.status} ${a.refillsUsed}/${a.refillsAuthorized} exp ${a.expiresAt.slice(0, 10)} mode=${a.mode}` : 'none'}`);
  }
} else if (o.cmd === 'grant') {
  await runGrant({ ddb, getStripe: stripeClient, o, die });
} else if (o.cmd === 'link') {
  const key = (await new SSMClient({ region: REGION }).send(new GetParameterCommand({ Name: KEY_PARAM, WithDecryption: true }))).Parameter.Value;
  const { url, exp } = buildLinkUrl({ contactId: o.flags.contact, encounterId: encId(o.flags.encounter), days: Number(o.flags.days ?? 14), key });
  console.log(url);
  console.error(`Expires ${new Date(exp * 1000).toISOString()}. Nothing was sent.`);
}
