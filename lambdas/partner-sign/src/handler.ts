// Lambda Function URL (payload v2) handler for the hosted partner and ambassador agreement e-sign page.
// Security: the URL is public (auth NONE); the gate is the HMAC token in ?t=.
import { verifyToken } from './token';
import { parseVersion, fillAgreement, toHtml, sha256, longDate, esc } from './agreement';
import { agreementFor } from './documents';
import { getSigned, putSigned } from './store';
import { lookupPartner } from './partner';
import { parseForm, validateForm } from './validate';
import { sendMail, signedNotice, NOTIFY_TO } from './mail';
import { page, renderError, renderForm, renderSigned } from './render';

interface FnUrlEvent {
  queryStringParameters?: Record<string, string>;
  requestContext?: { http?: { method?: string; sourceIp?: string; userAgent?: string } };
  headers?: Record<string, string>;
  body?: string;
  isBase64Encoded?: boolean;
}
const html = (statusCode: number, body: string) => ({ statusCode, headers: { 'content-type': 'text/html; charset=utf-8' }, body });

const BLANK = '__________';

export const handler = async (event: FnUrlEvent) => {
  const t = event.queryStringParameters?.t ?? '';
  const claims = verifyToken(process.env.PARTNER_SIGN_SECRET ?? '', t);
  const partner = claims && await lookupPartner(claims.code, claims.email);
  if (!claims || !partner) return html(403, renderError('Not authorized', 'This link is invalid or has expired. Please ask Dr. TJ for a new one.'));

  const existing = await getSigned(claims.code);
  if (existing?.signedAt) return html(200, renderSigned('Already signed', longDate(existing.signedAt), partner.connectOnboardingUrl));

  const doc = agreementFor(partner);
  if (!doc) return html(409, renderError('Not ready yet', 'Your agreement is not ready to sign yet. Please ask Dr. TJ to finish setting up your code.'));
  const { kind } = doc;

  const method = (event.requestContext?.http?.method ?? 'GET').toUpperCase();
  const query = new URLSearchParams({ t }).toString();
  const at = new Date().toISOString();
  const preview = (name: string, title: string, business: string) =>
    toHtml(fillAgreement(doc.md, doc.vars({ name: name || BLANK, title: title || BLANK, business, at })));

  if (method !== 'POST') return html(200, renderForm({ kind, docHtml: preview('', '', partner.business), business: partner.business, query }));

  const f = parseForm(event.body, event.isBase64Encoded === true);
  // An ambassador signs as a person: no title or business is asked for, and none is taken from the form.
  if (kind === 'ambassador') Object.assign(f, { title: 'Ambassador', business: partner.business || f.legalName });
  const error = validateForm(f);
  if (error) return html(400, renderForm({ kind, docHtml: preview(f.legalName, f.title, f.business || partner.business), business: f.business, query, error, legalName: f.legalName, title: f.title }));

  const filled = fillAgreement(doc.md, doc.vars({ name: f.legalName, title: f.title, business: f.business, at }));
  const ok = await putSigned({
    code: claims.code, version: parseVersion(doc.md), docSha256: sha256(filled), legalName: f.legalName,
    title: f.title, business: f.business, email: partner.email, signedAt: at,
    ip: event.requestContext?.http?.sourceIp, userAgent: event.requestContext?.http?.userAgent ?? event.headers?.['user-agent'],
  });
  if (!ok) return html(200, renderSigned('Already signed', longDate((await getSigned(claims.code))?.signedAt ?? at), partner.connectOnboardingUrl));

  const copy = page(`Signed ${kind} agreement`, `<div class="card"><p>Signed by ${esc(f.legalName)}, ${esc(f.title)} on ${longDate(at)} (${at}).</p><div class="doc">${toHtml(filled)}</div></div>`);
  await Promise.allSettled([
    sendMail(partner.email, `Your signed My4MLife ${kind} agreement`, copy, `Signed by ${f.legalName} on ${at}. The full copy is in the HTML version of this email.`),
    sendMail(NOTIFY_TO, ...signedNotice(kind, { ...f, email: partner.email, code: claims.code, at })),
  ]);
  return html(200, renderSigned("You're signed", longDate(at), partner.connectOnboardingUrl));
};
