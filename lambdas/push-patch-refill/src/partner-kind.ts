// Who is this patient's partner? Patch auto-ship's $100 is for everyone EXCEPT patients of a (non-ambassador) partner such as Heritage,
// whose reorder page stays exactly as it is until Dr. TJ decides. Unknown code = treated as that legacy case (no discount is granted by guessing).
import { getStripeClient } from '@my4mlife/stripe-client';

type Row = { active?: boolean; metadata?: Record<string, string> | null };
/** True = this patient gets the auto-ship discount: no partner at all, or an ambassador. Throws on a Stripe error (callers refuse, never guess). */
export async function autoshipEligible(partnerRef: string | undefined): Promise<boolean> {
  if (!partnerRef) return true;
  const rows = (await (await getStripeClient()).promotionCodes.list({ code: partnerRef.trim().toUpperCase(), limit: 10 })).data as Row[];
  const partners = rows.filter((r) => r.metadata?.['partner'] === 'true');
  const hit = partners.find((r) => r.active) ?? partners[0];
  return hit?.metadata?.['type'] === 'ambassador';
}
