// /api/push-patch-decision — physician Approve / Decline, two-step.
// GET ?t=<token>  → confirm page only (NO side effects). Email link scanners (Outlook Safe Links,
//                   Gmail previews, corporate gateways) prefetch GET links; a GET must never act.
// POST t=<token>  → the confirm page's form submit performs the decision.
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { verifyToken } from './sign';
import { decide, rxProduct } from '@my4mlife/push-patch-decision-core';
import { loadRoster } from '@my4mlife/provider-roster';
import { pages } from './pages';
import { dosePicker, doseFromForm, isGlp1Encounter, lookupSku } from './glp1';

type Res = { statusCode: number; headers: Record<string, string>; body: string };
type Evt = {
  queryStringParameters?: Record<string, string | undefined> | null;
  requestContext?: { http?: { method?: string } };
  body?: string | null;
  isBase64Encoded?: boolean;
};
const html = (statusCode: number, body: string): Res => ({
  statusCode,
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  body,
});

const ssm = new SSMClient({ region: process.env.AWS_REGION ?? 'us-east-2' });
let secret: string | undefined;
async function hmacKey(): Promise<string> {
  if (!secret) {
    const r = await ssm.send(new GetParameterCommand({ Name: 'push-patch-decision-hmac-key', WithDecryption: true }));
    secret = r.Parameter?.Value;
  }
  if (!secret) throw new Error('hmac key missing');
  return secret;
}

function formParams(e: Evt): URLSearchParams {
  if (!e.body) return new URLSearchParams();
  return new URLSearchParams(e.isBase64Encoded ? Buffer.from(e.body, 'base64').toString('utf8') : e.body);
}

// A roster outage must never block a decision: callers treat undefined as "no roster, use the default".
const rosterOrUndefined = async () => {
  try {
    return await loadRoster();
  } catch (e) {
    console.error('provider roster unavailable', (e as Error).name);
    return undefined;
  }
};

export const handler = async (event: Evt): Promise<Res> => {
  try {
    const isPost = event.requestContext?.http?.method === 'POST';
    const form = isPost ? formParams(event) : undefined;
    const token = form ? (form.get('t') ?? undefined) : event.queryStringParameters?.['t'];
    if (!token) return html(403, pages.invalid());
    const key = await hmacKey();
    let claim;
    try {
      claim = verifyToken(token, key);
    } catch {
      return html(403, pages.invalid());
    }
    const approve = claim.action === 'approve';
    if (!form) {
      const g1 = approve && isGlp1Encounter(claim.encounterId);
      const sku = g1 ? await lookupSku(claim.contactId, claim.encounterId) : undefined;
      const days = g1 ? (rxProduct(sku)?.intervalDays ?? rxProduct('glp1-sema')?.intervalDays) : undefined;
      return html(200, pages.confirm(claim.action, token, approve ? ((await rosterOrUndefined()) ?? []) : [], g1 ? dosePicker(sku) : '', days));
    }
    let providerId: string | undefined;
    let refills: number | undefined;
    if (approve) {
      providerId = form.get('provider') || undefined; // absent → decide() falls back to the default provider
      if (providerId) {
        const roster = await rosterOrUndefined();
        if (!roster) providerId = undefined;
        else if (!roster.some((p) => p.id === providerId)) return html(400, pages.badProvider());
      }
    }
    const raw = approve ? form.get('refills') : null; // absent (old page) → decide() default of 8
    if (raw !== null) {
      if (!/^[0-8]$/.test(raw)) return html(400, pages.badRefills());
      refills = Number(raw);
    }
    const dose = approve ? doseFromForm(form) : '';
    const out = await decide({ ...claim, decidedBy: 'physician-link', ...(providerId ? { providerId } : {}), ...(refills !== undefined ? { refills } : {}), ...(dose ? { dose } : {}) });
    if (out.kind === 'dose-required') return html(400, pages.doseRequired());
    if (out.kind === 'not-found') return html(403, pages.invalid());
    if (out.kind === 'already-decided') return html(200, pages.decided(out.state));
    if (out.kind === 'approved' && out.charge === 'failed') return html(200, out.mailOk ? pages.approvedCardFailed() : pages.approvedCardFailedMailFailed());
    if (out.kind === 'approved') return html(200, out.charge === 'overquote' ? pages.approvedOverquote() : out.mailOk ? pages.approved() : pages.approvedMailFailed());
    return html(200, out.mailOk ? pages.declined() : pages.declinedMailFailed());
  } catch (e) {
    console.error('push-patch-decision failed', (e as Error).name); // no PHI: error class only
    return html(500, pages.error());
  }
};
