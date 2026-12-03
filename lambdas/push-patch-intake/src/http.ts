import type { APIGatewayProxyResultV2 } from 'aws-lambda';
import { getStripeClient } from '@my4mlife/stripe-client';
import { isGlp1Sku, fromQuoteMetadata, type OrderQuote } from '@my4mlife/push-patch-checkout';
import type { PaidSession } from './record';
import type { StripeShipping } from './ship';

const ORIGINS = new Set([
  'https://my4mlife.com', 'https://www.my4mlife.com', 'https://app.my4mlife.com',
  'http://localhost:4321', 'http://localhost:5173',
]);

export function reply(status: number, body: unknown, origin?: string): APIGatewayProxyResultV2 {
  return {
    statusCode: status,
    headers: {
      'Access-Control-Allow-Origin': origin && ORIGINS.has(origin) ? origin : 'https://my4mlife.com',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      Vary: 'Origin',
      'Content-Type': 'application/json',
    },
    body: status === 204 ? '' : JSON.stringify(body),
  };
}

const skuOf = (s: { metadata?: Record<string, string> | null }): string => (s.metadata?.['skuIds'] ?? '').split(',')[0]?.trim() ?? '';

function toPaid(session: PaidSession): { session: PaidSession; sku: string } | null {
  const sku = skuOf(session);
  const skuOk = session.metadata?.['lane'] === 'glp1' ? isGlp1Sku(sku) : sku.startsWith('push-patch-');
  return session.payment_status === 'paid' && skuOk && session.customer_details?.email ? { session, sku } : null;
}

/** The Stripe session if it is paid, for a push-patch-* SKU (or a GLP-1 SKU on a glp1-lane session), and has a buyer email; otherwise null. */
export async function paidSession(sessionId: string, mode?: 'test' | 'live'): Promise<{ session: PaidSession; sku: string } | null> {
  try {
    const stripe = await getStripeClient(mode ? { modeOverride: mode } : undefined);
    return toPaid((await stripe.checkout.sessions.retrieve(sessionId)) as unknown as PaidSession);
  } catch {
    return null;
  }
}

export interface SavedCardSession extends PaidSession {
  mode?: string; status?: string; customer?: string | { id: string } | null;
  setup_intent?: { status?: string; payment_method?: string | { id: string } | null } | string | null;
  collected_information?: { shipping_details?: StripeShipping | null } | null;
}
const idOf = (v: string | { id: string } | null | undefined): string => (typeof v === 'string' ? v : (v?.id ?? ''));

type Saved = { session: SavedCardSession; sku: string; quote: OrderQuote; customerId: string; paymentMethodId: string };

function toSaved(session: SavedCardSession): Saved | null {
  const si = session.setup_intent;
  const paymentMethodId = typeof si === 'object' && si ? idOf(si.payment_method) : '';
  const quote = fromQuoteMetadata(session.metadata);
  const sku = skuOf(session);
  const ok = session.mode === 'setup' && session.status === 'complete' && session.metadata?.['kind'] === 'approval-order'
    && typeof si === 'object' && si?.status === 'succeeded' && !!paymentMethodId && !!quote && !!sku && !!session.customer_details?.email;
  return ok && quote ? { session, sku, quote, customerId: idOf(session.customer), paymentMethodId } : null;
}

/** A completed setup-mode (charge-on-approval) session with a saved card and a valid quote; otherwise null. */
export async function savedCardSession(sessionId: string, mode?: 'test' | 'live'): Promise<Saved | null> {
  try {
    const stripe = await getStripeClient(mode ? { modeOverride: mode } : undefined);
    return toSaved((await stripe.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent'] })) as unknown as SavedCardSession);
  } catch {
    return null;
  }
}

/** GET status: ONE Stripe retrieve, branched on session.mode (setup -> saved card, otherwise paid). */
export async function sessionStatusSource(sessionId: string, mode?: 'test' | 'live'):
  Promise<{ kind: 'saved'; saved: Saved } | { kind: 'paid'; paid: { session: PaidSession; sku: string } } | null> {
  try {
    const stripe = await getStripeClient(mode ? { modeOverride: mode } : undefined);
    const session = (await stripe.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent'] })) as unknown as SavedCardSession;
    if (session.mode === 'setup') { const saved = toSaved(session); return saved ? { kind: 'saved', saved } : null; }
    const paid = toPaid(session);
    return paid ? { kind: 'paid', paid } : null;
  } catch {
    return null;
  }
}
