import { getStripeClient } from '@my4mlife/stripe-client';
import { resolveContactId, deriveContactId } from '@my4mlife/contact-id';
import { upsertContact } from '@my4mlife/contact-upsert';
import { marketingConsentFrom } from './consent.js';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { handlePushPatchOrder } from './push-patch-order.js';
import { resolvePromo, sessionCredit } from './promo.js';
import { handleApprovalSetup } from './approval-setup.js';
import { handleCardUpdate, CARD_UPDATE_KIND } from './card-update.js';
import { handleRefillInvoice, handleRefillSession, REFILL_KIND } from './push-patch-refill.js';

const REGION = 'us-east-2';
const DIGITAL_BUCKET = process.env['DIGITAL_FULFILLMENT_BUCKET'] ?? 'my4mlife-digital-fulfillment';
const EMAIL_SENDER_FN = process.env['EMAIL_SENDER_FN'] ?? 'my4mlife-email-sender';
const PROTEGE_SIGNUP_FN = process.env['PROTEGE_SIGNUP_FN'] ?? 'my4mlife-protege-signup';
const DIGITAL_URL_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

// SKUs that grant Protégé membership on purchase. The buyer is signed up
// as a Protégé via the standard protege-signup flow using the customer
// info Stripe collected at checkout (name, email, phone). When set, the
// welcome email omits the book card so the buyer of the app-only SKU
// doesn't think the book was included in their $69.99 purchase.
const PROTEGE_MEMBERSHIP_SKUS: Record<string, { welcomeVariant: 'standard' | 'app-only' }> = {
  'app-access': { welcomeVariant: 'app-only' },
};

// SKU → digital asset map. Adding a new digital product is one entry:
// upload PDF to S3 under `s3Key`, add a row here, create Stripe price.
type DigitalAsset = { name: string; s3Key: string; subjectLine: string; bodyIntro: string };
const DIGITAL_PRODUCTS: Record<string, DigitalAsset> = {
  'cohort-workbook': {
    name: 'The Logbook',
    s3Key: 'cohort-workbook-v1.pdf',
    subjectLine: 'Your My4MLife Logbook is ready to download',
    bodyIntro: 'Thanks for purchasing the My4MLife Logbook. Your download link is below — valid for 7 days. If you need a fresh link after that, just reply to this email and we will send one.',
  },
  'begin-with-the-end-in-mind': {
    name: 'Begin with the End in Mind',
    s3Key: 'begin-with-the-end-in-mind-v1.pdf',
    subjectLine: 'Your copy of Begin with the End in Mind is ready to download',
    bodyIntro: 'Thanks for purchasing Begin with the End in Mind. Your download link is below — valid for 7 days. The book has 17 chapters plus an Action Guide (Part V) you can print or screenshot as a daily scorecard. If you need a fresh link after the 7 days, just reply to this email and we will send one.',
  },
};

// Free Fast Start Gut Repair Guide — emailed with EVERY Biome NS purchase
// (TJ 2026-07-08). Not a purchasable SKU; delivered as a bonus asset.
const GUT_REPAIR_GUIDE: DigitalAsset = {
  name: 'The Fast Start Guide to Gut Repair',
  s3Key: 'fast-start-gut-repair.pdf',
  subjectLine: 'Your free Fast Start Guide to Gut Repair (download inside)',
  bodyIntro: 'Thank you for your Biome NS order — here is your free Fast Start Guide to Gut Repair. It has the exact dosing, what to expect week by week, and a 7-day fast start to follow while your Biome NS ships and after it arrives. Your download link is below, valid for 7 days.',
};

function makeDdb() {
  return DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
}

const s3 = new S3Client({ region: REGION });
const lambda = new LambdaClient({ region: REGION });

async function deliverDigitalAsset(args: { skuId: string; asset: DigitalAsset; email: string; firstName: string | undefined; orderId: string }): Promise<void> {
  const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: DIGITAL_BUCKET, Key: args.asset.s3Key }), { expiresIn: DIGITAL_URL_TTL_SEC });
  const greeting = args.firstName ? `Hi ${esc(args.firstName)},` : 'Hi,';
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#0a1628;line-height:1.55">
<h1 style="font-size:22px;margin:0 0 12px">${greeting}</h1>
<p style="margin:8px 0 16px">${esc(args.asset.bodyIntro)}</p>
<p style="margin:24px 0"><a href="${url}" style="background:#00b894;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block">Download ${esc(args.asset.name)} (PDF) &rarr;</a></p>
<p style="color:#555;font-size:13px;margin:24px 0 0">If the button doesn't work, paste this link into your browser:<br/><a href="${url}" style="color:#00a381;word-break:break-all">${esc(url)}</a></p>
<p style="color:#666;font-size:13px;margin-top:24px">Order reference: ${esc(args.orderId)}</p>
<p style="color:#666;font-size:13px;margin-top:24px">Begin with the end in mind. — Dr. TJ &amp; the My4MLife team</p>
</div>`;
  const payload = { kind: 'info', to: args.email, subject: args.asset.subjectLine, html };
  await lambda.send(new InvokeCommand({
    FunctionName: EMAIL_SENDER_FN,
    InvocationType: 'Event',
    Payload: Buffer.from(JSON.stringify(payload)),
  }));
}

function esc(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export async function processEvent(e: { id: string; type: string; livemode: boolean }): Promise<void> {
  // Push Patch refills route FIRST. Invoice events are only ever refill-related here; non-refill invoices are ignored.
  if (e.type === 'invoice.paid' || e.type === 'invoice.payment_failed') {
    const stripe = await getStripeClient({ livemode: e.livemode });
    const evt = await stripe.events.retrieve(e.id);
    const invoiceId = (evt.data.object as { id?: string }).id;
    if (!invoiceId) throw new Error(`order-handler: event ${e.id} has no data.object.id`);
    const invoice = await stripe.invoices.retrieve(invoiceId);
    await handleRefillInvoice({ stripe, ddb: makeDdb(), lambda, emailFn: EMAIL_SENDER_FN, livemode: e.livemode }, e.type, invoice);
    return;
  }
  if (e.type.startsWith('invoice.')) {
    console.log(`order-handler: skipping ${e.type} event ${e.id}`);
    return;
  }

  // Only paid-session events are fulfillable. Other checkout.session.* types
  // (expired, async_payment_failed, ...) must not create orders or send email.
  if (
    e.type.startsWith('checkout.session.') &&
    e.type !== 'checkout.session.completed' &&
    e.type !== 'checkout.session.async_payment_succeeded'
  ) {
    console.log(`order-handler: skipping ${e.type} event ${e.id}`);
    return;
  }

  const stripe = await getStripeClient({ livemode: e.livemode });

  // e.id is the Stripe EVENT id (evt_...). Retrieve the event to get the
  // canonical object id (cs_... checkout session).
  const evt = await stripe.events.retrieve(e.id);
  const sessionId = (evt.data.object as { id?: string }).id;
  if (!sessionId) throw new Error(`order-handler: event ${e.id} has no data.object.id`);

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['line_items', 'customer'],
  });

  if ((session.metadata as Record<string, string> | null)?.['kind'] === REFILL_KIND) {
    await handleRefillSession({ stripe, ddb: makeDdb(), lambda, emailFn: EMAIL_SENDER_FN, livemode: e.livemode }, session);
    return;
  }

  // Charge on approval: a setup-mode session only means a card was saved. No sale is recorded;
  // upsert the Contact (not a customer yet) and finalize the intake.
  if (session.mode === 'setup') {
    const sm = (session.metadata as Record<string, string> | null) ?? {};
    if (sm['kind'] === CARD_UPDATE_KIND) {
      await handleCardUpdate({ ddb: makeDdb(), stripe, session });
      return;
    }
    if (sm['kind'] !== 'approval-order') {
      console.log(`order-handler: skipping setup-mode session ${session.id} (kind ${sm['kind'] ?? 'none'})`);
      return;
    }
    await handleApprovalSetup({ ddb: makeDdb(), lambda, session, livemode: e.livemode });
    return;
  }

  const ddb = makeDdb();
  const now = new Date().toISOString();
  const mode = e.livemode ? 'live' : 'test';

  const email =
    (typeof session.customer === 'object' && session.customer !== null
      ? (session.customer as { email?: string }).email
      : undefined) ??
    session.customer_details?.email ??
    '';

  const metadataContactId = (session.metadata as Record<string, string> | null)?.['contactId'] ?? null;
  const contactId = resolveContactId({ metadataContactId, email });
  if (!contactId) {
    // Anonymous purchase with no contact context — refuse rather than
    // collapse into a corrupt {email:''} Contact row. DLQ will surface
    // upstream data issues.
    throw new Error(`order-handler: cannot resolve contactId for session ${session.id} (no metadata.contactId, no email)`);
  }

  const amountUSD = (session.amount_total ?? 0) / 100;
  const promo = await resolvePromo(stripe, session, email);
  const credit = promo?.partnerCode ? {} : await sessionCredit(stripe, session, email); // ?ref= link with no partner discount
  const partnerCode = promo?.partnerCode ?? credit.partnerCode;

  // 1. Orders insert FIRST — keyed by session ID, idempotent via condition.
  // We use the success of this insert as the "this is a new order" signal so
  // that LTV is only incremented once even if the event is retried.
  let isNewOrder = true;
  try {
    await ddb.send(
      new PutCommand({
        TableName: 'Orders',
        Item: {
          orderId: session.id,
          contactId,
          email,
          amountUSD,
          currency: session.currency,
          paymentStatus: session.payment_status,
          ...(promo ?? {}),
          ...credit,
          mode,
          createdAt: now,
        },
        ConditionExpression: 'attribute_not_exists(orderId)',
      })
    );
  } catch (err: unknown) {
    if ((err as { name?: string }).name === 'ConditionalCheckFailedException') {
      isNewOrder = false;
    } else {
      throw err;
    }
  }

  // 2. Contact upsert via the shared helper (additive, identity if_not_exists,
  // promotes to `customer`). amountUSD only for a NEW order so a replay never
  // re-adds LTV. A failure throws so the event retries, as before.
  const meta = (session.metadata as Record<string, string> | null) ?? {};
  const purchasedSku = (meta['skuIds'] ?? '').trim();
  const fullName = (session.customer_details?.name ?? '').trim();
  const [nameFirst, ...nameRest] = fullName.split(/\s+/).filter(Boolean);
  const contactFirstName = nameFirst || (meta['firstName'] ?? '').trim() || undefined;
  const lastName = nameRest.join(' ') || undefined;
  const phone = (session.customer_details?.phone ?? meta['phone'] ?? '').trim() || undefined;
  const stripeCustomerId =
    typeof session.customer === 'string' ? session.customer : (session.customer as { id?: string } | null)?.id;
  // The helper keys Contact by the email-derived id. Orders/Touchpoints keep
  // the resolved id (metadata.contactId wins); with no email there is nothing
  // to upsert and the small update below falls back to the resolved id.
  const contactKey = email ? deriveContactId(email) : contactId;
  if (email) {
    const marketingConsent = marketingConsentFrom(session.consent);
    await upsertContact(ddb, {
      email,
      ...(contactFirstName ? { firstName: contactFirstName } : {}),
      ...(lastName ? { lastName } : {}),
      ...(phone ? { phone } : {}),
      source: purchasedSku ? `purchase:${purchasedSku}` : 'purchase',
      ...(purchasedSku ? { skus: [purchasedSku] } : {}),
      ...(isNewOrder ? { amountUSD } : {}),
      ...(stripeCustomerId ? { stripeCustomerId } : {}),
      ...(promo || partnerCode ? { tags: [...(promo ? [`promo:${promo.promoCode}`] : []), ...(partnerCode ? [`partner:${partnerCode}`] : [])] } : {}),
      ...(partnerCode ? { partnerCode } : {}),
      ...(marketingConsent ? { marketingConsent } : {}),
      stage: 'customer',
      event: { type: 'purchase' },
    });
  }
  await ddb.send(
    new UpdateCommand({
      TableName: 'Contact',
      Key: { contactId: contactKey },
      UpdateExpression: 'SET lastPurchaseAt = :now, updatedAt = :now, hasUsedFirstPurchaseDiscount = :true',
      ExpressionAttributeValues: { ':now': now, ':true': true },
    })
  );

  // 3. Touchpoints insert — composite PK contactId + sk. Idempotent via
  // attribute_not_exists(sk) so a retry of the same event is a no-op.
  // We use first-time touchpoint creation as the signal that this is the
  // initial run of this event (vs an EventBridge retry), gating any
  // side-effecting follow-ups like digital fulfillment emails.
  let firstRun = true;
  try {
    await ddb.send(
      new PutCommand({
        TableName: 'Touchpoints',
        Item: {
          contactId,
          sk: `stripe#${e.id}`,
          stripeEventId: e.id,
          eventType: e.type,
          sessionId: session.id,
          email,
          mode,
          ts: now,
        },
        ConditionExpression: 'attribute_not_exists(sk)',
      })
    );
  } catch (err: unknown) {
    if ((err as { name?: string }).name === 'ConditionalCheckFailedException') {
      firstRun = false;
    } else {
      throw err;
    }
  }

  const skuId = ((session.metadata as Record<string, string> | null)?.['skuIds'] ?? '').trim();

  // Run a side-effect at most once across EventBridge retries, but re-attempt
  // it if it (or a later step) failed. We claim a per-effect marker up front;
  // on failure we DELETE the marker so the retry runs the effect again. This
  // replaces the old firstRun gate that skipped fulfillment on any retry —
  // which left paying customers with no book/workbook/app (audit #11).
  async function deliverOnce(markerSk: string, fn: () => Promise<void>): Promise<void> {
    try {
      await ddb.send(new PutCommand({
        TableName: 'Touchpoints',
        Item: { contactId, sk: markerSk, kind: 'fulfillment-marker', stripeEventId: e.id, ts: now },
        ConditionExpression: 'attribute_not_exists(sk)',
      }));
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'ConditionalCheckFailedException') return; // already delivered
      throw err;
    }
    try {
      await fn();
    } catch (err) {
      try { await ddb.send(new DeleteCommand({ TableName: 'Touchpoints', Key: { contactId, sk: markerSk } })); } catch { /* best-effort rollback */ }
      throw err;
    }
  }

  const firstName = ((session.metadata as Record<string, string> | null)?.['firstName'] ?? '').trim() || undefined;

  // 4. Digital fulfillment — idempotent across retries via its own marker.
  {
    const asset = skuId ? DIGITAL_PRODUCTS[skuId] : undefined;
    if (asset && email) {
      try {
        await deliverOnce(`fulfill-digital#${e.id}`, () =>
          deliverDigitalAsset({ skuId, asset, email, firstName, orderId: session.id }));
      } catch (err) {
        console.error('[order-handler] digital fulfillment failed', { orderId: session.id, skuId, error: String(err) });
        throw err; // EB retries; marker rolled back so delivery re-attempts
      }
    }
  }

  if (firstRun) {
    // 4a. Free Fast Start Gut Repair Guide — emailed with EVERY Biome NS
    // purchase (TJ 2026-07-08). Best-effort bonus: a delivery failure must
    // never fail the order (same contract as the coordinator notification).
    if (skuId.startsWith('biome-ns-ultra') && email) {
      try {
        await deliverDigitalAsset({ skuId, asset: GUT_REPAIR_GUIDE, email, firstName, orderId: session.id });
      } catch (err) {
        console.error('[order-handler] gut-repair guide delivery failed', { orderId: session.id, error: String(err) });
      }
    }

    // 4b. Physical-product coordinator notification — Biome NS Ultra ships
    // manually (coordinator fulfills until the distribution partner is live).
    // Fire-and-forget: a notification failure must never fail the order.
    if (skuId.startsWith('biome-ns-ultra')) {
      try {
        const ship = (session as unknown as { shipping_details?: { name?: string; address?: Record<string, string | null> } }).shipping_details;
        const a = ship?.address ?? {};
        const addressHtml = [ship?.name, a.line1, a.line2, `${a.city ?? ''}, ${a.state ?? ''} ${a.postal_code ?? ''}`, a.country]
          .filter(Boolean).join('<br>');
        const billing = skuId.endsWith('-sub') ? 'Monthly subscription ($129/mo)' : 'One-time ($149)';
        await lambda.send(new InvokeCommand({
          FunctionName: process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender',
          InvocationType: 'Event',
          Payload: Buffer.from(JSON.stringify({
            kind: 'info',
            to: 'drtj@my4mlife.com',
            subject: `New Biome NS Ultra order — ${billing}`,
            html: `<p><strong>New Biome NS Ultra order</strong></p>
<p>Customer: ${email}<br>Billing: ${billing}<br>Amount: $${((session.amount_total ?? 0) / 100).toFixed(2)}<br>Order/session: ${session.id}</p>
<p><strong>Ship to:</strong><br>${addressHtml || '(no shipping address on session — check Stripe dashboard)'}</p>`,
          })),
        }));
      } catch (err) {
        console.error('[order-handler] coordinator order notification failed', { orderId: session.id, error: String(err) });
      }
    }
  }

  // 4c. Genesis Push Patch: finalize (pay-last flow) or legacy pending marker.
  // A finalize failure throws so the Stripe retry chain covers it. See push-patch-order.ts.
  if (skuId.startsWith('push-patch-') || skuId.startsWith('glp1-')) {
    await handlePushPatchOrder({ stripe, ddb, lambda, emailFn: EMAIL_SENDER_FN, session, contactId, skuId, email, firstName: contactFirstName, promoCode: promo?.promoCode, livemode: e.livemode });
  }

  // 5. Protégé membership grant — idempotent across retries via its own marker
  // (audit #11: previously skipped on any retry, so a customer who paid for
  // app-access could end up with no account).
  const membership = skuId ? PROTEGE_MEMBERSHIP_SKUS[skuId] : undefined;
  if (membership && email) {
    const customerName = session.customer_details?.name ?? (session.metadata as Record<string, string> | null)?.['firstName'] ?? '';
    const firstName = customerName.trim().split(/\s+/)[0] || 'Friend';
    // Real phone only: protege-signup must never receive a placeholder.
    try {
      await deliverOnce(`fulfill-protege#${e.id}`, async () => {
        await lambda.send(new InvokeCommand({
          FunctionName: PROTEGE_SIGNUP_FN,
          InvocationType: 'Event',
          Payload: Buffer.from(JSON.stringify({
            body: JSON.stringify({
              firstName,
              email,
              ...(phone ? { phone } : {}),
              consent: { ai: true, protege: true },
              welcomeEmailVariant: membership.welcomeVariant,
            }),
            requestContext: { http: { method: 'POST' } },
            headers: { 'content-type': 'application/json' },
          })),
        }));
      });
    } catch (err) {
      console.error('[order-handler] Protégé membership grant failed', { orderId: session.id, skuId, error: String(err) });
      throw err;
    }
  }
}
