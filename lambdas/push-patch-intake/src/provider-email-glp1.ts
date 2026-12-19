// Physician review email for the GLP-1 lane. PHI-light like Push Patch: first initial + last name in the
// body, the full clinical detail the physician needs to decide (BMI, answers) behind the packet link too.
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { GLP1_PRODUCT_NAMES } from '@my4mlife/push-patch-checkout';
import { signToken } from './sign';
import { param, esc, button, BASE_URL, TEST_EMAIL_PARAM, TEST_PREFIX } from './provider-email';
import { bmi, type Glp1Health } from './validate-glp1';
import { addOnDeclinedLine, deniedText, stackAnswers, stackBoxLines, STACK_APPROVE_NOTE } from './stack-review';

const lambda = new LambdaClient({ region: process.env.AWS_REGION ?? 'us-east-2' });
const EMAIL_SENDER_FN = process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender';
const PROVIDER_EMAIL_PARAM = process.env.PROVIDER_EMAIL_PARAM ?? '/my4mlife/provider/email';
const HMAC_PARAM = process.env.HMAC_PARAM ?? 'push-patch-decision-hmac-key';

const join = (a: string[]) => (a.length ? a.join(', ') : 'none');

export async function sendGlp1Review(a: {
  contactId: string; encounterId: string; patientName: string; sku: string; autoShip: boolean; health: Glp1Health;
  denied: string[]; packetUrl: string; consentLine: string; suitableArea?: boolean; warnings?: string[]; testOrder?: boolean; testMode?: boolean;
}): Promise<void> {
  const [to, secret] = await Promise.all([param(a.testMode ? TEST_EMAIL_PARAM : PROVIDER_EMAIL_PARAM), param(HMAC_PARAM)]);
  const product = (GLP1_PRODUCT_NAMES as Record<string, string>)[a.sku] ?? a.sku;
  const h = a.health;
  const subject = `${a.testMode ? TEST_PREFIX : ''}${a.testOrder ? '[TEST ORDER $2] ' : ''}GLP-1 review: ${a.patientName.trim()} · ${product}`;
  const link = (action: 'approve' | 'decline') => `${BASE_URL}/api/push-patch-decision?t=${signToken(a.contactId, a.encounterId, action, secret)}`;
  const boxes = stackBoxLines(a.sku), stack = boxes.length > 0; // GLP stack: box contents, extra answers, approved or declined whole
  const flags = [...(a.warnings ?? []), addOnDeclinedLine(h)].filter(Boolean); // first thing in the email; none leaves a plain GLP email exactly as it was
  const lines = [
    `Product: ${product}`, ...boxes, `Auto-ship (every 4 weeks): ${a.autoShip ? 'yes' : 'no'}`,
    `Sex: ${h.sex}`, `Height ${h.heightFt}'${h.heightIn}", weight ${h.weightLb} lb${h.goalWeightLb ? `, goal ${h.goalWeightLb} lb` : ''}`,
    `BMI ${bmi(h.heightFt, h.heightIn, h.weightLb)}`,
    `Conditions: ${join(h.conditions)}`, `Safety history: ${join(h.safetyHistory)}`,
    `Prior GLP-1: ${h.priorGlp1}${h.priorGlp1Drug ? ` (${h.priorGlp1Drug}${h.priorGlp1Dose ? `, ${h.priorGlp1Dose}` : ''})` : ''}`,
    `Interacting meds: ${join(h.interactingMeds)}`, `Other meds: ${h.otherMeds}`, `Allergies: ${h.allergies}`,
    ...(stack ? stackAnswers(h, a.suitableArea) : []),
    `Patient denied: ${stack ? deniedText(a.denied) : join(a.denied.filter(Boolean))}`,
  ];
  const approve = link('approve'), decline = link('decline');
  const approveLabel = stack ? 'Approve (choose both doses)' : 'Approve (choose dose)', declineLabel = stack ? 'Decline (nothing is charged)' : 'Decline (full refund)';
  const html = `<div style="max-width:560px;font:16px Arial,sans-serif">${flags.map((f) => `<p style="color:#b00020"><strong>${esc(f)}</strong></p>`).join('')}<p>${lines.map(esc).join('<br>')}</p>${stack ? `<p><strong>${esc(STACK_APPROVE_NOTE)}</strong></p>` : ''}<p>${esc(a.consentLine)}</p>`
    + `<p><a href="${esc(a.packetUrl)}">Open the clinical packet</a> (link expires in 7 days).</p>`
    + button(approve, approveLabel, '#1b7f3b') + button(decline, declineLabel, '#b00020') + `<p>Reply-all for questions.</p></div>`;
  const text = `${flags.map((f) => `${f}\n\n`).join('')}${lines.join('\n')}\n\n${stack ? `${STACK_APPROVE_NOTE}\n\n` : ''}${a.consentLine}\n\nPacket: ${a.packetUrl}\nApprove: ${approve}\n${declineLabel}: ${decline}\n\nReply-all for questions.`;
  const res = await lambda.send(new InvokeCommand({ FunctionName: EMAIL_SENDER_FN, InvocationType: 'RequestResponse', Payload: Buffer.from(JSON.stringify({ kind: 'info', to, subject, html, text })) }));
  if (res.FunctionError) throw new Error('provider email could not be sent');
}
