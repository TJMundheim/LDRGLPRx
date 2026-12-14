// Async-invoked by push-patch-intake finalize after an order completes. (1) Always emails Dr. TJ an order alert.
// (2) If the buyer gave the referrer's email, sends that referrer one thank-you (de-duped in the Referrals table).
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { alertSubject, alertContent, thanksContent, type OrderPayload } from './compose';
import { recordReferral, markThanked } from './referrals';

const lambda = new LambdaClient({ region: process.env.AWS_REGION ?? 'us-east-2' });

async function send(mail: Record<string, string>): Promise<void> {
  const res = await lambda.send(new InvokeCommand({
    FunctionName: process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender', InvocationType: 'RequestResponse',
    Payload: Buffer.from(JSON.stringify({ kind: 'info', ...mail })),
  }));
  if (res.FunctionError) throw new Error('email-sender failed');
}

/** Returns a plain-language status for the alert. Never throws. */
async function thank(p: OrderPayload): Promise<string> {
  if (!p.heard.email) return 'not applicable (no referrer email)';
  if (p.heard.email.toLowerCase() === p.buyerEmail.toLowerCase()) return 'skipped (referrer email is the buyer\'s own)';
  if (p.sessionId.startsWith('cs_test_')) return 'skipped (test order)';
  const on = process.env.THANKS_ENABLED === 'true';
  try {
    if ((await recordReferral(p, on)) === 'duplicate') return 'skipped (already thanked this referrer for this buyer)';
    if (!on) return 'Thank-you not sent: switched off (referral saved)';
    const t = thanksContent(p);
    await send({ from: 'drtj', to: p.heard.email, subject: t.subject, html: t.html, text: t.text });
    await markThanked(p).catch((e) => console.error('markThanked failed', (e as Error).name));
    return 'sent to the referrer';
  } catch (e) {
    console.error('referral thank-you failed', (e as Error).name);
    return 'failed to send (check logs)';
  }
}

export async function handler(p: OrderPayload): Promise<void> {
  const status = await thank(p);
  const body = alertContent(p, status);
  await send({ to: process.env.ALERT_TO ?? 'drtj@my4mlife.com', subject: alertSubject(p), ...body });
}
