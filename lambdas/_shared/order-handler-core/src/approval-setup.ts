// Charge on approval: setup-mode Checkout session = card saved, nothing sold yet.
import { InvokeCommand } from '@aws-sdk/client-lambda';
import { upsertContact } from '@my4mlife/contact-upsert';

type Lambda = { send: (cmd: InvokeCommand) => Promise<{ FunctionError?: string; Payload?: Uint8Array }> };
type Args = { ddb: any; lambda: Lambda; session: any; livemode: boolean };

export async function handleApprovalSetup({ ddb, lambda, session, livemode }: Args): Promise<void> {
  const meta: Record<string, string> = session.metadata ?? {};
  const email: string = (typeof session.customer === 'object' && session.customer ? session.customer.email : undefined) ?? session.customer_details?.email ?? '';
  const skuId = (meta['skuIds'] ?? '').trim();
  const [first, ...rest] = (session.customer_details?.name ?? '').trim().split(/\s+/).filter(Boolean);
  const firstName = first || (meta['firstName'] ?? '').trim() || undefined;
  const lastName = rest.join(' ') || undefined;
  const phone = (meta['phone'] ?? session.customer_details?.phone ?? '').trim() || undefined;
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
  if (email) {
    await upsertContact(ddb, {
      email,
      ...(firstName ? { firstName } : {}), ...(lastName ? { lastName } : {}), ...(phone ? { phone } : {}),
      source: skuId ? `purchase:${skuId}` : 'purchase',
      ...(skuId ? { skus: [skuId] } : {}),
      ...(customerId ? { stripeCustomerId: customerId } : {}),
      ...(meta['marketingConsent'] === 'true' ? { marketingConsent: { status: 'opted_in', source: 'stripe-checkout' } } : {}),
    } as any);
  }
  const intakeId = meta['intakeId']?.trim();
  if (!intakeId) { console.log('order-handler: setup session has no intakeId; nothing to finalize', { orderId: session.id }); return; }
  const r = await lambda.send(new InvokeCommand({
    FunctionName: process.env['PUSH_PATCH_INTAKE_FN'] ?? 'my4mlife-push-patch-intake',
    InvocationType: 'RequestResponse',
    Payload: Buffer.from(JSON.stringify({ mode: 'finalize', sessionId: session.id, intakeId, stripeMode: livemode ? 'live' : 'test' })),
  }));
  if (r.FunctionError) throw new Error('push-patch finalize failed');
  const out = r.Payload ? JSON.parse(new TextDecoder().decode(r.Payload)) as { result?: string } : {};
  if (out.result !== 'ok' && out.result !== 'already' && out.result !== 'missing') throw new Error('push-patch finalize returned an unexpected result');
}
