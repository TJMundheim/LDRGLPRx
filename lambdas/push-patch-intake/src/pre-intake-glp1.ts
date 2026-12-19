// GLP-1 lane of POST /api/push-patch-pre-intake: same flow as Push Patch. A partner ref is credit only; no promo codes.
// The first-order offer and the ref apply in the charge-on-approval flow (approval-session.ts), not in the pay-first fallback.
import { randomUUID } from 'node:crypto';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { deriveContactId } from '@my4mlife/contact-id';
import { getStripeClient } from '@my4mlife/stripe-client';
import { evaluateScreening, glp1ScreenVersion, resolveTestPrice, buildLaneSessionParams, stackConsentVersion, stackKind } from '@my4mlife/push-patch-checkout';
import { validateGlp1PreIntake } from './validate-glp1';
import { putPending } from './pending';
import { captureContact } from './contact';
import { reply } from './http';
import { parseAttribution, withAttribution } from './attribution';
import { parseHeard, withHeard } from './heard';
import { GLP1_CONSENT_KEY_V3, GLP1_CONSENT_KEY_V4 } from './record';

// Only a version the page actually showed is recorded; anything else (older cached pages, junk) falls back to the pay-first/v2 keys.
// The stack consent belongs to a stack sku only (validate-glp1.ts already refused a stack without it).
const pageVersion = (raw: unknown, skuId: string): string | undefined => {
  const kind = stackKind(skuId);
  if (kind) return stackConsentVersion(kind);
  const v = (raw as { consentVersion?: unknown } | null)?.consentVersion;
  return v === GLP1_CONSENT_KEY_V4 || v === GLP1_CONSENT_KEY_V3 ? v : undefined;
};
import { resolveRequestFlow, prepareApproval, WALKTHROUGH_EXPIRED } from './approval-session';

export async function preIntakeGlp1(event: APIGatewayProxyEventV2, raw: unknown, origin?: string): Promise<APIGatewayProxyResultV2> {
  const v = validateGlp1PreIntake(raw);
  if (!v.ok) return reply(v.error === 'not eligible' ? 403 : 400, { error: v.error }, origin);
  const { email, firstName, lastName, phone, skuId, autoShip, screening, health, consentName, testToken, followUpCall } = v.body;
  // A stack asks more questions than a plain GLP: each sku takes only its own screening version.
  if ((screening as { version?: unknown }).version !== glp1ScreenVersion(skuId)) return reply(400, { error: 'screening required' }, origin);
  const screened = evaluateScreening(screening, 'glp1');
  if (!screened.ok) return reply(screened.reason === 'not eligible' ? 403 : 400, { error: screened.reason }, origin);

  const contactId = deriveContactId(email);
  const intakeId = randomUUID();
  const flow = await resolveRequestFlow(raw, 'glp1');
  if (flow.rejected) return reply(410, { error: WALKTHROUGH_EXPIRED }, origin);
  if (stackKind(skuId) && flow.flow !== 'charge-on-approval') return reply(503, { error: 'product not yet available' }, origin); // a stack is only ever charged after approval
  let params: unknown;
  let approvalStripe: { checkout: { sessions: { create: (p: never) => Promise<{ url?: string | null }> } } } | undefined;
  if (flow.flow === 'charge-on-approval') {
    const a = await prepareApproval({
      lane: 'glp1', skuId, autoShip, mode: flow.mode, walkthrough: flow.walkthrough, walkthroughToken: flow.token, raw, contactId, intakeId,
      screenMeta: screened.metadata, email, firstName, phone,
    });
    if (!a.ok) return reply(a.status, { error: a.error }, origin);
    params = a.params; approvalStripe = a.stripe;
  } else {
    params = buildLaneSessionParams({
      lane: 'glp1', autoShip, skuId, mode: process.env['STRIPE_MODE'] === 'live' ? 'live' : 'test', contactId, intakeId,
      screenMeta: screened.metadata, email, firstName, phone, testPrice: await resolveTestPrice(skuId, testToken),
    });
  }
  if (!params) return reply(503, { error: 'product not yet available' }, origin);
  const src = parseAttribution((raw as { src?: unknown } | null)?.src);
  params = withAttribution(params, src);
  const heard = parseHeard((raw as { heard?: unknown } | null)?.heard);
  params = withHeard(params, heard);

  const signedAt = new Date().toISOString();
  const h = event.headers ?? {};
  try {
    await putPending({
      contactId, intakeId, email, firstName, lastName, skuId, lane: 'glp1', autoShip,
      dob: health.dob, sex: health.sex, phone, consentName, privacyAck: true, signedAt,
      ...(followUpCall ? { followUpCall: true } : {}),
      // Only when the page says so: a page cached before 2026-12-18 showed the v2 wording, and submit.ts then records v2.
      ...(flow.flow === 'charge-on-approval' && pageVersion(raw, skuId) ? { consentVersion: pageVersion(raw, skuId) } : {}),
      medications: [...health.interactingMeds, ...(health.otherMeds.toLowerCase() === 'none' ? [] : [health.otherMeds])],
      allergies: health.allergies.toLowerCase() === 'none' ? [] : [health.allergies], conditions: health.conditions,
      glp1: { health, screening: { version: screened.metadata['screen_v'] as string, at: screened.metadata['screen_at'] as string } },
      ip: event.requestContext?.http?.sourceIp, userAgent: h['user-agent'] ?? h['User-Agent'] ?? event.requestContext?.http?.userAgent,
    });
  } catch (e) {
    console.error('[push-patch-intake] glp1 pending write failed', { error: (e as { name?: string })?.name ?? 'Error' });
    return reply(500, { error: 'could not save your answers' }, origin);
  }
  await captureContact({ email, fullName: `${firstName} ${lastName}`, phone, pre: true, firstTouch: src, heardFrom: heard });
  try {
    const session = await (approvalStripe ?? (await getStripeClient())).checkout.sessions.create(params as never);
    return reply(200, { url: session.url }, origin);
  } catch (e) {
    console.error('[push-patch-intake] glp1 checkout session failed', { error: (e as { name?: string })?.name ?? 'Error' });
    return reply(500, { error: 'could not open checkout' }, origin);
  }
}
