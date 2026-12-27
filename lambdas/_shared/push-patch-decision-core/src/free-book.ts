// Free "Count Yourself Skinny" e-book for a first GLP order (TJ 2026-12-27). Eligibility was decided at order time (quote.freeBook);
// this sends the PDF once after a successful charge. Nothing here may block or fail the approval: every failure is logged and swallowed.
// The email carries no health information, medicine name, order detail or price: it may go to an address others can read.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { esc } from './blends';
import { send } from './mailer';
import { alertTj } from './emails';

const TAGLINE = "Don't lose your identity and your dignity while you still have a choice.";
const LOG_URL = 'my4mlife.com/go/count-yourself-skinny';
const TABLE = () => process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';

export function freeBookEmail(firstName: string): { subject: string; text: string; html: string } {
  const name = firstName.trim();
  const paras = [
    `Hi ${name || 'there'},`,
    "As promised, here's your free copy of Count Yourself Skinny. It's attached to this email as a PDF.",
    'The book is the habit plan: six easy things to count instead of calories. Start with the first one tonight: put your fork down between bites and chew each bite 32 times.',
    `Your free Count Log, to track the counts week by week, is at ${LOG_URL}.`,
    `Dr. TJ\n${TAGLINE}`,
  ];
  const html = paras.map((p, i) => i === 3
    ? `<p>Your free Count Log, to track the counts week by week, is at <a href="https://${LOG_URL}">${LOG_URL}</a>.</p>`
    : `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  return { subject: 'Your free book: Count Yourself Skinny', text: paras.join('\n\n'), html };
}

export interface BookDeps { s3?: { send: (c: any) => Promise<any> }; ddb?: { send: (c: any) => Promise<any> }; mail?: typeof send; alert?: typeof alertTj }
const isCcf = (e: unknown) => (e as { name?: string })?.name === 'ConditionalCheckFailedException';

async function fetchPdf(s3: NonNullable<BookDeps['s3']>): Promise<string> {
  const r = await s3.send(new GetObjectCommand({ Bucket: process.env.DIGITAL_FULFILLMENT_BUCKET ?? 'my4mlife-digital-fulfillment', Key: process.env.CYS_BOOK_KEY ?? 'count-yourself-skinny.pdf' }));
  const bytes = await r.Body?.transformToByteArray?.();
  if (!bytes?.length) throw new Error('empty book');
  return Buffer.from(bytes).toString('base64');
}

/** Sends the book once for a paid encounter flagged freeBook. Claims `freeBookSentAt` first (conditional), so two passes can never both send; a failed send releases the claim for the next pass. Never throws. */
export async function sendFreeBookOnce(a: { contactId: string; encounterId: string; enc: { quote?: { freeBook?: boolean }; freeBookSentAt?: string; stripeMode?: string }; email?: string; firstName?: string }, d: BookDeps = {}): Promise<'sent' | 'skipped' | 'failed'> {
  if (a.enc.quote?.freeBook !== true || a.enc.freeBookSentAt || !a.email) return 'skipped';
  const ddb = d.ddb ?? DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));
  const Key = { contactId: a.contactId, sk: `encounter#${a.encounterId}` };
  const now = new Date().toISOString();
  try {
    await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, UpdateExpression: 'SET freeBookSentAt = :n, updatedAt = :n', ConditionExpression: 'attribute_not_exists(freeBookSentAt)', ExpressionAttributeValues: { ':n': now } }));
  } catch (e) {
    if (!isCcf(e)) console.warn('[free-book] claim failed; book not sent', { encounterId: a.encounterId });
    return 'skipped';
  }
  try {
    const pdf = await fetchPdf(d.s3 ?? new S3Client({ region: process.env.AWS_REGION ?? 'us-east-2' }));
    const m = freeBookEmail(a.firstName ?? '');
    await (d.mail ?? send)({ to: a.email, ...m, from: 'drtj', attachments: [{ filename: 'Count-Yourself-Skinny.pdf', contentBase64: pdf, contentType: 'application/pdf' }] });
    return 'sent';
  } catch (e) {
    console.warn('[free-book] send failed; the order is unaffected', { encounterId: a.encounterId, error: (e as { name?: string })?.name ?? 'Error' });
    try { await ddb.send(new UpdateCommand({ TableName: TABLE(), Key, UpdateExpression: 'REMOVE freeBookSentAt' })); } catch { console.warn('[free-book] could not release the claim', { encounterId: a.encounterId }); }
    try { await (d.alert ?? alertTj)('[Heads up] Free book not sent', `The free Count Yourself Skinny e-book could not be emailed for a charged order. It will retry if the order is settled again; otherwise send it by hand.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}`, a.enc.stripeMode === 'test'); } catch { /* logged above */ }
    return 'failed';
  }
}
