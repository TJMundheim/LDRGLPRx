// Thin wrapper around the shared email-sender Lambda (kind 'info', sent as Dr. TJ).
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { esc } from './agreement';
import type { Kind } from './documents';

const lambda = new LambdaClient({ region: process.env.AWS_REGION ?? 'us-east-2' });
export const NOTIFY_TO = process.env.NOTIFY_TO ?? 'drtj@my4mlife.com';

export async function sendMail(to: string, subject: string, html: string, text: string): Promise<void> {
  await lambda.send(new InvokeCommand({
    FunctionName: process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender',
    InvocationType: 'RequestResponse',
    Payload: Buffer.from(JSON.stringify({ kind: 'info', from: 'drtj', to, subject, html, text })),
  }));
}

/** Subject, HTML and text of the internal "someone signed" notice. */
export function signedNotice(kind: Kind, s: { legalName: string; title: string; business: string; email: string; code: string; at: string }): [string, string, string] {
  if (kind === 'ambassador') return [`[Ambassador agreement signed] ${s.legalName} (${s.code})`,
    `<p>${esc(s.legalName)} (${esc(s.email)}) signed the ambassador agreement, code ${esc(s.code)}, on ${s.at}.</p>`,
    `${s.legalName} (${s.email}) signed the ambassador agreement, code ${s.code}, on ${s.at}.`];
  return [`[Partner agreement signed] ${s.business} (${s.code})`,
    `<p>${esc(s.legalName)}, ${esc(s.title)} (${esc(s.email)}) signed for ${esc(s.business)}, code ${esc(s.code)}, on ${s.at}.</p>`,
    `${s.legalName} (${s.email}) signed for ${s.business}, code ${s.code}, on ${s.at}.`];
}
