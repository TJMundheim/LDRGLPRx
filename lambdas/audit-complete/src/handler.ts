import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { CognitoIdentityProviderClient, AdminCreateUserCommand, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { v5 as uuidv5 } from 'uuid';
import { buildStackCard } from './stackCard';
import { recordAssessmentContact, cleanSource } from './contact';
import { buildEventBlock } from './eventBlock';
import { resolveOrg } from './orgs';

const REGION = process.env.AWS_REGION ?? 'us-east-2';
const CONTACT_TABLE = process.env.CONTACT_TABLE ?? 'Contact';
const USER_PROFILE_TABLE = process.env.USER_PROFILE_TABLE ?? 'Users';
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID ?? '';
const EMAIL_SENDER_FN = process.env.EMAIL_SENDER_FN ?? 'my4mlife-email-sender';
const COORDINATOR_BRIEF_FN = process.env.COORDINATOR_BRIEF_FN ?? 'my4mlife-coordinator-brief';
const DIGITAL_BUCKET = process.env.DIGITAL_FULFILLMENT_BUCKET ?? 'my4mlife-digital-fulfillment';
const BOOK_S3_KEY = process.env.PROTEGE_BOOK_S3_KEY ?? 'begin-with-the-end-in-mind.pdf';
const WORKBOOK_S3_KEY = process.env.PROTEGE_WORKBOOK_S3_KEY ?? 'the-logbook-month1.pdf';
const BUCKET_REGION = process.env.BUCKET_REGION ?? 'us-east-2';
// INTERIM COORDINATOR MODE (TJ punch list item 3): the welcome email CTA
// routes to the care-coordinator call, not directly into an /rx questionnaire,
// while the coordinator is the only path into treatment. Flip to 'false' to
// restore the old direct-to-consult CTA behavior.
const COORDINATOR_MODE = (process.env.COORDINATOR_MODE ?? 'true') === 'true';
const PATIENT_RECORDS_TABLE = process.env.PATIENT_RECORDS_TABLE ?? 'PatientRecords';
export const NAMESPACE = 'f0e1d2c3-b4a5-4968-87a6-95c4d3e2f1a0';

const cognito = new CognitoIdentityProviderClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
const sqs = new SQSClient({ region: REGION });
const lambda = new LambdaClient({ region: REGION });

function randomPassword(len = 20): string {
  const pools = [
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    'abcdefghijklmnopqrstuvwxyz',
    '0123456789',
    '!@#$%^&*',
  ];
  const all = pools.join('');
  // Guarantee one char from every class — the pool's password policy requires
  // upper + lower + digit + symbol, and a purely random draw can miss one.
  const out = pools.map((p) => p[Math.floor(Math.random() * p.length)]);
  for (let i = out.length; i < len; i++) out.push(all[Math.floor(Math.random() * all.length)]);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('');
}

async function ensureCognitoUser(email: string, firstName: string): Promise<string | null> {
  try {
    const got = await cognito.send(new AdminGetUserCommand({ UserPoolId: USER_POOL_ID, Username: email }));
    return got.UserAttributes?.find((a) => a.Name === 'sub')?.Value ?? null;
  } catch (e: any) {
    if (e?.name !== 'UserNotFoundException') throw e;
  }
  const created = await cognito.send(new AdminCreateUserCommand({
    UserPoolId: USER_POOL_ID,
    Username: email,
    MessageAction: 'SUPPRESS',
    TemporaryPassword: randomPassword(),
    UserAttributes: [
      { Name: 'email', Value: email },
      { Name: 'email_verified', Value: 'true' },
      { Name: 'given_name', Value: firstName },
    ],
  }));
  return created.User?.Attributes?.find((a) => a.Name === 'sub')?.Value ?? null;
}

async function seedUserProfile(args: {
  sub: string; email: string; firstName: string; phone: string;
  auditTop3: unknown; auditCompletedAt: string; intakeAnswers: unknown;
  consent?: unknown; consentedAt?: string | null; sex?: string;
  org?: { orgCode: string; peoId: string } | null;
  mindspanScore?: number | null; mindspanBand?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  // Audit fields OVERWRITE on retake so the app always reflects the latest assessment.
  const sets: string[] = [
    '#owner = if_not_exists(#owner, :owner)',
    '#primaryEmail = if_not_exists(#primaryEmail, :primaryEmail)',
    '#firstName = if_not_exists(#firstName, :firstName)',
    '#phone = if_not_exists(#phone, :phone)',
    '#createdAt = if_not_exists(#createdAt, :createdAt)',
    '#updatedAt = :updatedAt',
    '#auditTop3 = :auditTop3',
    '#auditCompletedAt = :auditCompletedAt',
    '#intakeAnswers = :intakeAnswers',
    ...(args.consent ? ['#consent = :consent', '#consentedAt = :consentedAt'] : []),
    ...(args.sex ? ['#sex = :sex'] : []),
    // Plain SET: changing employers re-tags. Tag only, never an access gate.
    ...(args.org ? ['#orgCode = :orgCode', '#peoId = :peoId'] : []),
    // Profile fact (overwrites on retake); never written to Contact.
    ...(args.mindspanScore != null ? ['#mindspanScore = :mindspanScore'] : []),
    ...(args.mindspanBand ? ['#mindspanBand = :mindspanBand'] : []),
  ];
  await ddb.send(new UpdateCommand({
    TableName: USER_PROFILE_TABLE,
    Key: { id: args.sub },
    UpdateExpression: 'SET ' + sets.join(', '),
    ExpressionAttributeNames: {
      '#owner': 'owner', '#primaryEmail': 'primaryEmail', '#firstName': 'firstName',
      '#phone': 'phone', '#createdAt': 'createdAt', '#updatedAt': 'updatedAt',
      '#auditTop3': 'auditTop3', '#auditCompletedAt': 'auditCompletedAt', '#intakeAnswers': 'intakeAnswers',
      ...(args.consent ? { '#consent': 'consent', '#consentedAt': 'consentedAt' } : {}),
      ...(args.sex ? { '#sex': 'sex' } : {}),
      ...(args.org ? { '#orgCode': 'orgCode', '#peoId': 'peoId' } : {}),
      ...(args.mindspanScore != null ? { '#mindspanScore': 'mindspanScore' } : {}),
      ...(args.mindspanBand ? { '#mindspanBand': 'mindspanBand' } : {}),
    },
    ExpressionAttributeValues: {
      ':owner': args.sub, ':primaryEmail': args.email, ':firstName': args.firstName,
      ':phone': args.phone, ':createdAt': now, ':updatedAt': now,
      ':auditTop3': JSON.stringify(args.auditTop3 ?? []),
      ':auditCompletedAt': args.auditCompletedAt,
      ':intakeAnswers': JSON.stringify(args.intakeAnswers ?? {}),
      ...(args.consent ? { ':consent': JSON.stringify(args.consent), ':consentedAt': args.consentedAt ?? now } : {}),
      ...(args.sex ? { ':sex': args.sex } : {}),
      ...(args.org ? { ':orgCode': args.org.orgCode, ':peoId': args.org.peoId } : {}),
      ...(args.mindspanScore != null ? { ':mindspanScore': args.mindspanScore } : {}),
      ...(args.mindspanBand ? { ':mindspanBand': args.mindspanBand } : {}),
    },
  }));
}

// COORDINATOR_MODE: has this contact already given us a care-coordinator
// intake? Mirrors coordinator-brief's lookup.ts — latest 'encounter#' item
// for the contact whose category is 'care-coordinator'. Best-effort only:
// any failure (table missing, throttled, malformed item) is treated as "no
// intake on file" so the welcome email always sends.
async function findCoordinatorIntake(contactId: string): Promise<{ bestTime?: string } | null> {
  try {
    const res = await ddb.send(new QueryCommand({
      TableName: PATIENT_RECORDS_TABLE,
      KeyConditionExpression: 'contactId = :c AND begins_with(sk, :prefix)',
      ExpressionAttributeValues: { ':c': contactId, ':prefix': 'encounter#' },
    }));
    const items = (res.Items ?? []) as Array<Record<string, unknown>>;
    const coordinatorEncounters = items.filter((i) => i['category'] === 'care-coordinator');
    if (coordinatorEncounters.length === 0) return null;
    coordinatorEncounters.sort((a, b) => String(b['createdAt'] ?? '').localeCompare(String(a['createdAt'] ?? '')));

    let bestTime: string | undefined;
    try {
      const recordRes = await ddb.send(new GetCommand({ TableName: PATIENT_RECORDS_TABLE, Key: { contactId, sk: 'record' } }));
      const screening = (recordRes.Item?.['screeningAnswers'] as Record<string, unknown>) ?? {};
      if (typeof screening['bestTime'] === 'string') bestTime = screening['bestTime'] as string;
    } catch (e) {
      console.warn('coordinator intake record lookup failed', e);
    }

    return { bestTime };
  } catch (e) {
    console.warn('coordinator intake lookup failed', e);
    return null;
  }
}

// Direct public S3 URLs — bucket policy grants public read on these 2 specific keys.
// No presigning, no expiration, no version info in the URL.
function getBookDownloadUrl(): string {
  return `https://${DIGITAL_BUCKET}.s3.${BUCKET_REGION}.amazonaws.com/${encodeURIComponent(BOOK_S3_KEY)}`;
}

function getWorkbookDownloadUrl(): string {
  return `https://${DIGITAL_BUCKET}.s3.${BUCKET_REGION}.amazonaws.com/${encodeURIComponent(WORKBOOK_S3_KEY)}`;
}

const ALLOWED_ORIGINS = new Set([
  'https://my4mlife.com',
  'https://www.my4mlife.com',
  'https://app.my4mlife.com',
  'http://localhost:4321',
  'http://localhost:5173',
]);

function corsHeaders(origin: string | undefined): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://my4mlife.com';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Vary': 'Origin',
    'Content-Type': 'application/json',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reply(s: number, b: unknown, origin?: string): APIGatewayProxyResultV2 {
  return { statusCode: s, headers: corsHeaders(origin), body: JSON.stringify(b) };
}

type RxRec = { label: string; url: string; eyebrow: string; cta: string; note?: string };

const RX_MAP: Record<string, RxRec> = {
  'hormone-balance':       { label: 'Low Testosterone / ED Consult', url: 'https://my4mlife.com/rx/testosterone-ed',       eyebrow: 'Based on Your Hormone Score', cta: 'Schedule a Testosterone Consult →' },
  'erectile-dysfunction':  { label: 'Low Testosterone / ED Consult', url: 'https://my4mlife.com/rx/testosterone-ed',       eyebrow: 'Based on Your ED Score',      cta: 'Schedule a Testosterone / ED Consult →' },
  'weight-body-fat':       { label: 'GLP-1 Weight Loss Consult',     url: 'https://my4mlife.com/rx/weight-loss',           eyebrow: 'Based on Your Weight Score',  cta: 'Schedule a GLP-1 Consult →' },
  'gut-microbiome':        { label: 'Leaky Gut Repair Consult',      url: 'https://my4mlife.com/rx/leaky-gut',             eyebrow: 'Based on Your Gut Score',     cta: 'Schedule a Gut-Repair Consult →' },
  'already-diagnosed':     { label: 'Regenerative Medicine Consult', url: 'https://my4mlife.com/rx/regenerative-medicine', eyebrow: 'Based on Your MindSpan Score',    cta: 'Schedule a Regenerative Consult →' },
};

// Weight and gut tied (both non-zero) → one consult covers both protocols.
const COMBINED_REC: RxRec = {
  label: 'Weight + Gut Repair Consult',
  url: 'https://my4mlife.com/consult',
  eyebrow: 'Based on Your Weight + Gut Scores',
  cta: 'Schedule Your Consult →',
  note: "Your weight and your gut scored neck-and-neck — and they're tightly linked. You don't have to choose: a single telemedicine visit can cover both the GLP-1 weight protocol and the leaky-gut repair protocol together. Book one consult and we'll handle both.",
};

// Pick the single consult recommended in the welcome email.
// Priority (locked 2026-06-21):
//   1. Neurocognitive (already-diagnosed) > 0  → Regenerative, every time.
//   2. Weight or gut > 0                       → the higher of the two; if tied, the combined consult.
//   3. Otherwise (weight, gut, regen all zero) → the other categories ranked evenly by raw score;
//      recommend the highest one that maps to a consult (e.g. testosterone/ED).
// Rationale: weight + gut are our nationwide-fulfillable priorities; testosterone has no nationwide
// telemedicine yet, so it only surfaces when nothing else does.
export function getRecommendedRx(scores: any, top3: any[]): RxRec | null {
  const scoreOf = (id: string): number => {
    if (scores && typeof scores === 'object' && scores[id] != null) return Number(scores[id]) || 0;
    if (Array.isArray(top3)) {
      const t = top3.find((x: any) => String(x?.id ?? '') === id);
      if (t) return Number(t.score ?? 0) || 0;
    }
    return 0;
  };

  // 1. Neurocognitive symptoms jump to #1 unless zero.
  if (scoreOf('already-diagnosed') > 0) return RX_MAP['already-diagnosed'];

  // 2. Weight / gut — the higher of the two, unless both are zero.
  const weight = scoreOf('weight-body-fat');
  const gut = scoreOf('gut-microbiome');
  if (weight > 0 || gut > 0) {
    if (weight > 0 && gut > 0 && weight === gut) return COMBINED_REC;
    return weight >= gut ? RX_MAP['weight-body-fat'] : RX_MAP['gut-microbiome'];
  }

  // 3. All three priorities are zero: fall back to the other seven, compared evenly by raw score.
  if (!Array.isArray(top3)) return null;
  const handled = new Set(['weight-body-fat', 'gut-microbiome', 'already-diagnosed']);
  const candidates = top3
    .map((t: any) => ({ id: String(t?.id ?? ''), score: Number(t?.score ?? 0) }))
    .filter((t) => t.score > 0 && RX_MAP[t.id] && !handled.has(t.id))
    .sort((a, b) => b.score - a.score);
  if (candidates.length === 0) return null;
  return RX_MAP[candidates[0].id];
}

type BreakdownItem = { id: string; label: string; pillar: string; score: number };

const PILLAR_NAMES: Record<string, string> = {
  mind: 'Mind — the destination',
  muscle: 'Muscle — the engine',
  mitigate: 'Mitigate — remove the harm',
  motivate: 'Motivate — make it stick',
};

/** Pillar-grouped table of all 20 item scores (0-5 each, /100 total). */
function buildBreakdownCard(breakdown: BreakdownItem[], totalScore: number | null, band: string): string {
  if (!Array.isArray(breakdown) || breakdown.length === 0) return '';
  const safe = (s: string) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));
  const scoreColor = (n: number) => (n <= 1 ? '#276749' : n <= 3 ? '#a37a14' : '#c0451c');
  const sections = ['mind', 'muscle', 'mitigate', 'motivate'].map((p) => {
    const items = breakdown.filter((b) => b && b.pillar === p);
    if (items.length === 0) return '';
    const rows = items.map((b) => {
      const n = Math.max(0, Math.min(5, Number(b.score) || 0));
      return `<tr><td style="padding:5px 8px;font-size:13px;color:#222;border-bottom:1px solid #eef1f5">${safe(b.label)}</td><td style="padding:5px 8px;font-size:13px;font-weight:700;text-align:right;color:${scoreColor(n)};border-bottom:1px solid #eef1f5;white-space:nowrap">${n} / 5</td></tr>`;
    }).join('');
    return `<tr><td colspan="2" style="padding:12px 8px 4px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#1a3656">${safe(PILLAR_NAMES[p] || p)}</td></tr>${rows}`;
  }).join('');
  // "Prefer not to say" items are omitted from the breakdown (20 scored items in all).
  const skippedCount = Math.max(0, 20 - breakdown.length);
  const totalRow = totalScore != null
    ? `<p style="margin:14px 0 0;font-size:14px;color:#0a1628;text-align:right"><strong>Total: ${Math.max(0, Math.min(100, Number(totalScore) || 0))} / 100</strong>${band ? ` &middot; ${safe(band)}` : ''} <span style="color:#777;font-size:12px">(lower is better)</span></p>`
    : '';
  return `<div style="margin:20px 0;padding:22px;border:1px solid #d7dee8;border-radius:10px;background:#fff">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">Your Full Results</p>
<h2 style="font-family:Georgia,serif;font-size:20px;color:#0a1628;margin:0 0 6px;line-height:1.2">${skippedCount > 0 ? 'Your Answers, By Pillar' : 'All 20 Questions, By Pillar'}</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 8px">This is your complete baseline — the number you'll retest against at the end of the 12-week program.${skippedCount > 0 ? ` You chose &ldquo;Prefer not to say&rdquo; on ${skippedCount} ${skippedCount === 1 ? 'question' : 'questions'}; ${skippedCount === 1 ? 'it is' : 'they are'} left out, and your total is scaled to the 100-point range.` : ''}</p>
<table style="width:100%;border-collapse:collapse">${sections}</table>
${totalRow}
</div>`;
}

function buildResultsHtml(firstName: string, scores: any, top3: any[], bookUrl: string, workbookUrl: string, breakdown: BreakdownItem[] = [], totalScore: number | null = null, band = '', coordinatorIntake: { bestTime?: string } | null = null, src = ''): string {
  const safe = (s: string) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));
  const appUrl = 'https://app.my4mlife.com';
  const rxRec = getRecommendedRx(scores, top3);
  const breakdownCard = buildBreakdownCard(breakdown, totalScore, band);

  const top3Items = top3.map((t: any, i: number) => {
    const label = safe(t?.label || t?.id || 'Priority ' + (i + 1));
    return `<li style="margin:8px 0;font-size:15px"><strong>#${i + 1}.</strong> ${label}</li>`;
  }).join('');

  const top3Card = `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f4f6fa">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">Your Top 3 Priorities</p>
<h2 style="font-family:Georgia,serif;font-size:20px;color:#0a1628;margin:0 0 6px;line-height:1.2">From the MindSpan Assessment</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 12px">These are the areas where addressing the root cause will create the biggest ripple effect across your health.</p>
<ol style="padding-left:18px;margin:0;color:#0a1628">${top3Items}</ol>
</div>`;

  const bookFrontUrl = 'https://my4mlife.com/images/book/cover-front-email.png';
  const bookBackUrl = 'https://my4mlife.com/images/book/cover-back-email.png';
  const bookCard = bookUrl
    ? `<div style="margin:20px 0;padding:22px;border:2px solid #d4af5a;border-radius:10px;background:#fbf7ec">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#a37a14;text-transform:uppercase;margin:0 0 8px">Your Welcome Book</p>
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 6px;line-height:1.2">Begin with the End in Mind</h2>
<p style="font-style:italic;color:#666;font-size:14px;margin:0 0 14px;line-height:1.4">Don't lose your identity and your dignity while you still have a choice.</p>
<div style="text-align:center;margin:0 0 16px">
<img src="${bookFrontUrl}" width="150" alt="Begin with the End in Mind — front cover" style="width:150px;max-width:46%;height:auto;border-radius:4px;border:1px solid #e0d3a8;display:inline-block;vertical-align:top;margin:0 5px;box-shadow:0 4px 12px rgba(0,0,0,0.18)" />
<img src="${bookBackUrl}" width="150" alt="Begin with the End in Mind — back cover" style="width:150px;max-width:46%;height:auto;border-radius:4px;border:1px solid #e0d3a8;display:inline-block;vertical-align:top;margin:0 5px;box-shadow:0 4px 12px rgba(0,0,0,0.18)" />
</div>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Dr. TJ's field guide to brain healthspan, organized around the 4M framework. The why behind the system.</p>
<p style="margin:0"><a href="${bookUrl}" style="background:#d4af5a;color:#0a1628;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Download the Book (PDF) &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">Save the PDF — this download link is yours to keep and share.</p>
</div>`
    : '';

  const workbookCard = workbookUrl
    ? `<div style="margin:20px 0;padding:22px;border:2px solid #b87333;border-radius:10px;background:#fdf5ed">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#7a4c1f;text-transform:uppercase;margin:0 0 8px">Your Logbook</p>
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 6px;line-height:1.2">The Logbook — Month 1</h2>
<p style="font-style:italic;color:#666;font-size:14px;margin:0 0 12px;line-height:1.4">Print it. Mark it up. Run it daily.</p>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Daily check-ins, weekly reflections, tear-out scorecards, the stack reference, and the optional advanced layer. The how that pairs with the book's why.</p>
<p style="margin:0"><a href="${workbookUrl}" style="background:#b87333;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Download the Logbook (PDF) &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">Save the PDF — this download link is yours to keep and share.</p>
</div>`
    : '';

  const appCard = `<div style="margin:20px 0;padding:22px;border:2px solid #00b894;border-radius:10px;background:#f0fbf6">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#007a5e;text-transform:uppercase;margin:0 0 8px">Your App Access</p>
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 6px;line-height:1.2">Open the My4MLife App</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Your dashboard, weekly Zooms with Dr. TJ, the cohort, and the daily action guide — all in one place. Sign in with this email address. We'll send a 6-digit code when you tap below — no password to remember.</p>
<p style="margin:0"><a href="${appUrl}" style="background:#00b894;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Open the My4MLife App &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">Save the app to your home screen for one-tap access.</p>
</div>`;

  const rxCard = rxRec
    ? `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f0f5fb">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">${safe(rxRec.eyebrow)}</p>
<h2 style="font-family:Georgia,serif;font-size:20px;color:#0a1628;margin:0 0 6px;line-height:1.2">${safe(rxRec.label)}</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">${safe(rxRec.note || 'Your MindSpan Score points directly at this. If you want to address it now rather than wait, schedule a telemedicine consult with a physician in our network. No labs required for most consults; medication is billed separately after the script is written.')}</p>
<p style="margin:0"><a href="${rxRec.url}" style="background:#1a3656;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">${safe(rxRec.cta)}</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">This is optional — your Protégé benefits above stand on their own. The consult is for when you want clinical intervention faster than diet and lifestyle alone.</p>
</div>`
    : '';

  const coordinatorCard = `<div style="margin:28px 0 12px;padding:18px;border-top:1px solid #e2e8f0;text-align:center">
<p style="color:#333;font-size:14px;line-height:1.55;margin:0 0 12px"><strong>Want to talk to a person?</strong> Schedule a call with one of our care coordinators — they'll listen to your situation and connect you with the appropriate medical provider in our network.</p>
<p style="margin:0"><a href="https://my4mlife.com/consult" style="color:#1a3656;font-weight:600;font-size:14px;text-decoration:underline">Schedule with a Care Coordinator &rarr;</a></p>
</div>`;

  // INTERIM COORDINATOR MODE (TJ punch list item 3): while the care
  // coordinator is the only path into treatment, the welcome email carries
  // exactly one CTA — never a direct link into an /rx solution or Rx
  // questionnaire. If the contact already completed a care-coordinator
  // intake, there's no button at all: just confirmation Dr. TJ has it. If
  // not, the one button is the free coordinator call.
  const coordinatorCtaCard = coordinatorIntake
    ? `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f0f5fb;text-align:center">
<p style="color:#222;font-size:14px;line-height:1.6;margin:0 0 12px">Your intake is in. Dr. TJ has it alongside these results and will call you ${safe(coordinatorIntake.bestTime || 'at the time you chose')}.</p>
<p style="margin:0"><a href="https://www.my4mlife.com/consult" style="color:#1a3656;font-weight:600;font-size:13px;text-decoration:underline">Add a note before the call &rarr;</a></p>
</div>`
    : `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f0f5fb;text-align:center">
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Your MindSpan Score points directly at where to start. A care coordinator will walk you through it and get you to the right next step.</p>
<p style="margin:0"><a href="https://www.my4mlife.com/consult" style="background:#1a3656;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px">Book your free care coordinator call &rarr;</a></p>
<p style="color:#777;font-size:11px;margin:12px 0 0">No card, no decisions — Dr. TJ will walk you through exactly what you need.</p>
</div>`;

  const ctaSection = COORDINATOR_MODE ? coordinatorCtaCard : `${rxCard}${coordinatorCard}`;

  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
<h1 style="font-size:24px;color:#0a1628;margin:0 0 10px">Welcome, ${safe(firstName)}.</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55">You're officially a My4MLife Protégé. Four things are yours right now — your MindSpan Score, the book, the logbook, and the app. Take them in any order; they're designed to work together.</p>
${buildEventBlock(src, process.env.ZOOM_TIME)}
${top3Card}
${breakdownCard}
${ctaSection}
${bookCard}
${workbookCard}
${appCard}
${buildStackCard()}
<p style="color:#666;font-size:13px;font-style:italic;margin:24px 0 0;text-align:center">Begin with the end in mind. — Dr. TJ &amp; the My4MLife team</p>
</div>`;
}

async function sendResultsEmail(email: string, firstName: string, scores: any, top3: any[], breakdown: BreakdownItem[] = [], totalScore: number | null = null, band = '', contactId?: string, src = ''): Promise<void> {
  let bookUrl = '';
  let workbookUrl = '';
  try { bookUrl = getBookDownloadUrl(); } catch (e) { console.warn('book URL build failed', e); }
  try { workbookUrl = getWorkbookDownloadUrl(); } catch (e) { console.warn('workbook URL build failed', e); }

  let coordinatorIntake: { bestTime?: string } | null = null;
  if (COORDINATOR_MODE && contactId) {
    coordinatorIntake = await findCoordinatorIntake(contactId);
  }

  const subject = `Welcome to My4MLife — your results, book, logbook, and app are ready`;
  const html = buildResultsHtml(firstName, scores, top3, bookUrl, workbookUrl, breakdown, totalScore, band, coordinatorIntake, src);
  const payload = { kind: 'info', to: email, subject, html };
  await lambda.send(new InvokeCommand({
    FunctionName: EMAIL_SENDER_FN,
    InvocationType: 'Event',
    Payload: Buffer.from(JSON.stringify(payload)),
  }));
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const origin = (event.headers?.['origin'] ?? event.headers?.['Origin']) as string | undefined;
  if (event.requestContext?.http?.method === 'OPTIONS') return reply(204, {}, origin);
  if (!event.body) return reply(400, { error: 'missing body' }, origin);

  let parsed: any;
  try { parsed = JSON.parse(event.body); } catch { return reply(400, { error: 'invalid json' }, origin); }

  const { scores, top3 } = parsed;
  const rawEmail: string | undefined = parsed.email;
  const firstName: string = (parsed.firstName && typeof parsed.firstName === 'string') ? parsed.firstName.trim() : '';
  const phone: string = (parsed.phone && typeof parsed.phone === 'string') ? parsed.phone.trim() : '';
  // Biological sex, captured once so app/email/brief copy can branch. Only
  // 'female' | 'male' are accepted; anything else is dropped (never logged).
  const sex: string = (parsed.sex === 'female' || parsed.sex === 'male') ? parsed.sex : '';

  // Consent record: the exact agreements (text + version + timestamp) the user accepted.
  const consent = (parsed.consent && typeof parsed.consent === 'object') ? parsed.consent : null;
  const aiCommsConsent: boolean = !!(consent && consent.aiComms && consent.aiComms.agreed);
  const protegeTermsConsent: boolean = !!(consent && consent.protegeTerms && consent.protegeTerms.agreed);

  // contactId is ALWAYS derived server-side from the email (audit #14). A
  // client-supplied contactId is ignored — otherwise an attacker could target
  // any existing Contact row and forge consent against it.
  let email = '';
  let contactId: string | undefined;
  if (rawEmail && typeof rawEmail === 'string' && EMAIL_RE.test(rawEmail.trim().toLowerCase())) {
    email = rawEmail.trim().toLowerCase();
    contactId = uuidv5(email, NAMESPACE);
  }
  if (!contactId) return reply(400, { error: 'valid email required' }, origin);

  // Consent timestamp is stamped by the server, never trusted from the client.
  // Optional company tag; unknown/invalid is ignored silently (raw value never logged).
  const org = resolveOrg(parsed.org);

  const ts = new Date().toISOString();
  const consentAtServer = ts;

  await recordAssessmentContact({
    ddb, table: CONTACT_TABLE, contactId, email, firstName, phone, top3,
    src: parsed.src ?? event.queryStringParameters?.src,
    consent, aiComms: aiCommsConsent, protege: protegeTermsConsent, now: consentAtServer, org,
  });

  // Fire-and-forget: let coordinator-brief regenerate any pre-call brief for
  // this contact now that fresh MindSpan scores are on file. Never let a
  // failure here affect the HTTP response, and never log the payload — only
  // the error message (contactId is not PHI, but keep the log surface small).
  try {
    await lambda.send(new InvokeCommand({
      FunctionName: COORDINATOR_BRIEF_FN,
      InvocationType: 'Event',
      Payload: Buffer.from(JSON.stringify({ kind: 'assessment-complete', contactId })),
    }));
  } catch (e: any) {
    console.warn('coordinator-brief invoke failed', e?.message);
  }

  if (email) {
    const rawScore = parsed.totalScore;
    const mindspanScore = (typeof rawScore === 'number' || (typeof rawScore === 'string' && rawScore.trim() !== '')) && Number.isFinite(Number(rawScore))
      ? Math.max(0, Math.min(100, Number(rawScore))) : null;
    const mindspanBand = typeof parsed.band === 'string' ? parsed.band.slice(0, 40) : '';
    try {
      const sub = await ensureCognitoUser(email, firstName || 'Friend');
      if (sub) {
        await seedUserProfile({
          sub, email, firstName: firstName || 'Friend', phone,
          auditTop3: Array.isArray(top3) ? top3 : [],
          auditCompletedAt: ts,
          intakeAnswers: (scores && typeof scores === 'object') ? scores : {},
          consent, consentedAt: consentAtServer, sex, org, mindspanScore, mindspanBand,
        });
      }
    } catch (e) {
      console.warn('cognito/userprofile seed failed', e);
    }

    try {
      const breakdown: BreakdownItem[] = Array.isArray(parsed.breakdown) ? parsed.breakdown.slice(0, 24) : [];
      const totalScore: number | null = Number.isFinite(Number(parsed.totalScore)) ? Number(parsed.totalScore) : null;
      const band: string = typeof parsed.band === 'string' ? parsed.band.slice(0, 40) : '';
      await sendResultsEmail(email, firstName, (scores && typeof scores === 'object') ? scores : {}, Array.isArray(top3) ? top3 : [], breakdown, totalScore, band, contactId, cleanSource(parsed.src ?? event.queryStringParameters?.src));
    } catch (e) {
      console.warn('results email invoke failed', e);
    }
  }

  const queueUrl = process.env.NURTURE_QUEUE_URL;
  if (queueUrl) {
    try {
      await sqs.send(new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify({ contactId, stage: 1 }),
        DelaySeconds: 900,
      }));
    } catch (e) {
      console.warn('nurture enqueue failed', e);
    }
  }

  return reply(200, { ok: true, contactId }, origin);
};
