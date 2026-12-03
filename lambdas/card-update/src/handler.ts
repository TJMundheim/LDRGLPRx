// Charge on approval: update-card link. GET ?t=<signed token> -> Stripe setup-mode Checkout -> 302.
// The order-handler charges the approved order once the new card is saved.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { getStripeClient } from '@my4mlife/stripe-client';
import { verifyCardUpdateToken } from '@my4mlife/push-patch-decision-core';

type Res = { statusCode: number; headers: Record<string, string>; body: string };
type Evt = { queryStringParameters?: Record<string, string | undefined> | null };
const SITE = 'https://www.my4mlife.com';
const H = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (statusCode: number, title: string, text: string): Res => ({ statusCode, headers: H,
  body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>` +
    `<body style="font-family:system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px;color:#0a1628;line-height:1.5"><h1 style="font-size:22px">${esc(title)}</h1><p>${esc(text)}</p></body>` });
const tokenExp = (t?: string): number => { try { return Number(JSON.parse(Buffer.from(String(t).split('.')[0], 'base64url').toString()).exp) || Infinity; } catch { return Infinity; } }; // token already verified
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

export const handler = async (event: Evt): Promise<Res> => {
  try {
    const link = await verifyCardUpdateToken(event.queryStringParameters?.t ?? '');
    if (!link) return page(403, 'Link expired', 'This link is invalid or has expired. Reply to your last email and we will send a new one.');
    const { Item: enc } = await ddb.send(new GetCommand({ TableName: process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords',
      Key: { contactId: link.contactId, sk: `encounter#${link.encounterId}` } }));
    if (!enc || enc.paymentFlow !== 'charge-on-approval') return page(404, 'Order not found', 'We could not find this order. Reply to your last email and we will help.');
    if (enc.chargeStatus === 'paid') return page(200, 'Thank you', 'Your order is already paid.');
    if (enc.chargeStatus === 'closed') return page(200, 'Order closed', 'This order has closed. Reply to your last email to restart.');
    if (enc.chargeStatus === 'needs-review') return page(200, 'We are reviewing your order', "We're reviewing your order; we'll be in touch.");
    if (enc.chargeStatus !== 'failed') return page(200, 'Nothing to update', 'There is nothing to update on this order right now.');
    const stripe = await getStripeClient({ modeOverride: enc.stripeMode });
    const thanks = `${SITE}${enc.walkthrough ? '/walkthrough' : ''}/go/${enc.lane === 'glp1' ? 'glp-1' : 'push-patch'}/thank-you`;
    const amount = `$${(Number(enc.quote?.amountCents ?? 0) / 100).toFixed(2)}`;
    const session = await stripe.checkout.sessions.create({
      mode: 'setup', currency: 'usd', payment_method_types: ['card'], customer: enc.stripeCustomerId,
      metadata: { kind: 'card-update', contactId: link.contactId, encounterId: link.encounterId },
      custom_text: { submit: { message: `We'll charge ${amount} for your approved order as soon as your card is saved.` } },
      expires_at: Math.max(Math.floor(Date.now() / 1000) + 1800, Math.min(Math.floor(Date.now() / 1000) + 3600, tokenExp(event.queryStringParameters?.t))), // Stripe minimum is 30 min
      success_url: `${thanks}?card=updated`, cancel_url: `${thanks}?card=cancelled`,
    });
    if (!session.url) throw new Error('no session url');
    return { statusCode: 302, headers: { location: session.url, 'cache-control': 'no-store' }, body: '' };
  } catch (e) {
    console.error('card-update failed', (e as Error).name); // class only, no PHI
    return page(500, 'Something went wrong', 'Nothing was charged. Please try your link again, or reply to your last email.');
  }
};
