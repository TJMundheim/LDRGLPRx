// POST /api/push-patch-intake { quote: true, ... } — read-only price preview for the order form (Push Patch lane only).
// Same code path as the real order (approval-quote.ts); writes nothing, sends nothing, creates no Stripe object, logs no code or ref.
import type { APIGatewayProxyResultV2 } from 'aws-lambda';
import { reply } from './http';
import { resolveRequestFlow, WALKTHROUGH_EXPIRED } from './approval-session';
import { quoteOrder } from './approval-quote';

export async function quoteRequest(raw: unknown, origin?: string): Promise<APIGatewayProxyResultV2> {
  const r = (raw ?? {}) as { skuId?: unknown; promoCode?: unknown; autoShip?: unknown };
  const skuId = typeof r.skuId === 'string' ? r.skuId : '';
  if (!skuId.startsWith('push-patch-')) return reply(400, { error: 'unknown product' }, origin);
  const flow = await resolveRequestFlow(raw, 'push-patch');
  if (flow.rejected) return reply(410, { error: WALKTHROUGH_EXPIRED }, origin);
  if (flow.flow !== 'charge-on-approval') return reply(503, { error: 'product not yet available' }, origin);
  const q = await quoteOrder({ lane: 'push-patch', skuId, autoShip: r.autoShip === true, mode: flow.mode, contactId: '', raw });
  if (!q.ok) return reply(q.status, { error: q.error }, origin);
  const { listCents, amountCents, promoCode, renewalCents } = q.quote;
  const typed = typeof r.promoCode === 'string' && r.promoCode.trim() !== '';
  return reply(200, { skuId, listCents, amountCents, discountCents: listCents - amountCents, ...(renewalCents !== undefined ? { renewalCents } : {}), ...(typed && promoCode ? { code: promoCode } : {}) }, origin);
}
