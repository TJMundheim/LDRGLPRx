// Fire-and-forget alert to Dr. TJ about a completed order. NON-PHI only: first name, last initial,
// buyer email, product name, and where they came from. Never throws; logs only the error name.
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { GLP1_PRODUCT_NAMES } from '@my4mlife/push-patch-checkout';
import type { PaidSession } from './record';
import type { PendingIntake as Pending } from './pending';

const lambda = new LambdaClient({ region: process.env.AWS_REGION ?? 'us-east-2' });
const NOTIFY_FN = process.env.ORDER_NOTIFY_FN ?? 'my4mlife-order-referral-notify';

const pick = (m: Record<string, string>, keys: Record<string, string>) =>
  Object.fromEntries(Object.entries(keys).filter(([, k]) => m[k]).map(([out, k]) => [out, m[k]]));
const productName = (sku: string) => GLP1_PRODUCT_NAMES[sku] ?? `Push Patch (${sku.replace(/^push-patch-/, '')})`;

export async function notifyOrder(session: PaidSession, pending: Pending, sku: string, lane: 'glp1' | 'push-patch', warnings: string[] = []): Promise<void> {
  try {
    const m = session.metadata ?? {};
    const payload = {
      // A warning travels in the product line, which the alert lambda already prints first.
      sessionId: session.id, lane, product: [productName(sku), ...warnings].join('. '),
      buyerFirst: pending.firstName, buyerLastInitial: (pending.lastName ?? '').trim().charAt(0).toUpperCase(),
      buyerEmail: pending.email,
      heard: pick(m, { how: 'heard_how', who: 'referred_by', email: 'referrer_email' }),
      src: pick(m, { ref: 'src_ref', landing: 'src_landing', utm: 'src_utm', click: 'src_click', at: 'src_at' }),
      at: new Date().toISOString(),
    };
    await lambda.send(new InvokeCommand({ FunctionName: NOTIFY_FN, InvocationType: 'Event', Payload: Buffer.from(JSON.stringify(payload)) }));
  } catch (e) {
    console.error('order-notify failed', (e as Error).name);
  }
}
