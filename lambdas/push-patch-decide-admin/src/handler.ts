// push-patch-decide-admin — AppSync DIRECT LAMBDA RESOLVER (mutation decidePushPatchAdmin).
// Thin wrapper: Admins check, then dispatch on info.fieldName:
//   decidePushPatchAdmin → the SAME decide() the physician email link uses
//   pushPatchProviders   → roster list for the "Signing as" picker (no inbox)
import { decide } from '@my4mlife/push-patch-decision-core';
import { listProviders } from './providers';

export interface AppSyncEvent {
  fieldName?: string; // forwarded by the resolver payload
  info?: { fieldName?: string };
  arguments: { contactId?: string; encounterId?: string; action?: string; providerId?: string | null; refills?: number | null; dose?: string | null };
  identity?: { groups?: string[]; username?: string; [key: string]: unknown };
}

export interface PushPatchDecisionResult {
  ok: boolean;
  state?: string;
  mailOk?: boolean;
  charge?: 'paid' | 'failed' | 'overquote' | 'pending' | 'needs-review';
  message?: string;
  code?: string;
  error?: string;
}

export const handler = async (event: AppSyncEvent) => {
  if (!(event.identity?.groups ?? []).includes('Admins')) throw new Error('Unauthorized: Admins group required');
  const field = event.fieldName ?? event.info?.fieldName ?? 'decidePushPatchAdmin'; // missing → legacy decide payload
  if (field === 'pushPatchProviders') return listProviders();
  if (field !== 'decidePushPatchAdmin') throw new Error('Unknown field');
  return decideAdmin(event);
};

const MSG: Record<string, { message?: string }> = {
  failed: { message: 'Approved. The card did not go through; the patient has been emailed a link to update it.' },
  overquote: { message: 'Approved, but the card was NOT charged: the invoice total exceeded the quote. Notify TJ.' },
  pending: { message: 'Approved. The payment is still processing; no action needed.' },
  'needs-review': { message: 'Approved. The charge needs review; Dr. TJ has been alerted.' },
};

const decideAdmin = async (event: AppSyncEvent): Promise<PushPatchDecisionResult> => {
  const { action, providerId, refills } = event.arguments;
  const dose = event.arguments.dose?.trim();
  const contactId = event.arguments.contactId as string;
  const encounterId = event.arguments.encounterId as string;
  if (action !== 'approve' && action !== 'decline') return { ok: false, code: 'invalid_action', error: 'action must be approve or decline' };
  try {
    const out = await decide({ contactId, encounterId, action, decidedBy: `admin:${event.identity?.username ?? 'admin'}`, ...(providerId ? { providerId } : {}), ...(typeof refills === 'number' ? { refills } : {}), ...(action === 'approve' && dose ? { dose } : {}) });
    switch (out.kind) {
      case 'approved': return { ok: true, state: 'script-written', mailOk: out.mailOk, ...(out.charge && { charge: out.charge, ...MSG[out.charge] }) };
      case 'declined': return { ok: true, state: 'declined', mailOk: out.mailOk };
      case 'already-decided': return { ok: false, code: 'already_decided', state: out.state, error: `Already decided: ${out.state}` };
      case 'dose-required': return { ok: false, code: 'dose_required', error: out.message };
      default: return { ok: false, code: 'not_found', error: 'Push Patch encounter not found' };
    }
  } catch (e) {
    console.error('push-patch-decide-admin failed', (e as Error).name); // no PHI: error class only
    return { ok: false, code: 'decision_failed', error: 'The decision could not be completed. Nothing was changed; try again.' };
  }
};
