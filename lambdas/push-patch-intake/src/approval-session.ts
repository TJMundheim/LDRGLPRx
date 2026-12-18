// Charge-on-approval branch shared by pre-intake.ts and pre-intake-glp1.ts: resolve the flow, validate the
// quote against Stripe, apply the partner ref / promo / first-order offer, and build the setup-mode Checkout params. Nothing here writes to the database.
import { buildApprovalSessionParams, resolveFlow, isWalkthroughToken, type QuoteLane } from '@my4mlife/push-patch-checkout';
import { quoteOrder } from './approval-quote';

export const WALKTHROUGH_EXPIRED = 'This walkthrough link has expired. Ask Dr. TJ for a new one.';

/** A request carrying `w` that does not validate FAILS CLOSED (`rejected`): it must never fall back to the live flow. */
export const resolveRequestFlow = async (raw: unknown, lane: QuoteLane) => {
  const w = (raw as { w?: unknown } | null)?.w;
  const hasW = typeof w === 'string' && w !== '';
  const valid = hasW ? await isWalkthroughToken(w) : false;
  return {
    ...resolveFlow({
      lane, envLanes: process.env['CHARGE_ON_APPROVAL_LANES'],
      walkthroughValid: valid, liveMode: process.env['STRIPE_MODE'] === 'live' ? 'live' : 'test',
    }),
    rejected: hasW && !valid,
    token: valid ? (w as string) : undefined,
  };
};

export interface ApprovalArgs {
  lane: QuoteLane; skuId: string; autoShip?: boolean; mode: 'test' | 'live'; walkthrough: boolean; walkthroughToken?: string; raw: unknown;
  contactId: string; intakeId: string; screenMeta: Record<string, string>; email: string; firstName: string; phone: string;
}
type Prepared = { ok: true; params: unknown; stripe: { checkout: { sessions: { create: (p: never) => Promise<{ url?: string | null }> } } } } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Prepared => ({ ok: false, status, error });

export async function prepareApproval(a: ApprovalArgs): Promise<Prepared> {
  const r = (a.raw ?? {}) as { marketingConsent?: unknown };
  if (a.phone.replace(/\D/g, '').length < 10) return fail(400, 'Please enter a mobile phone number with at least 10 digits.');
  const q = await quoteOrder({ lane: a.lane, skuId: a.skuId, autoShip: a.autoShip, mode: a.mode, contactId: a.contactId, raw: a.raw });
  if (!q.ok) return fail(q.status, q.error);
  const { stripe, quote, partnerRef } = q;
  const params = buildApprovalSessionParams(quote, {
    contactId: a.contactId, intakeId: a.intakeId, screenMeta: a.screenMeta, email: a.email, firstName: a.firstName, phone: a.phone,
    partnerRef, marketingConsent: r.marketingConsent === true, walkthrough: a.walkthrough, walkthroughToken: a.walkthroughToken,
  });
  return params ? { ok: true, params, stripe } : fail(503, 'product not yet available');
}
