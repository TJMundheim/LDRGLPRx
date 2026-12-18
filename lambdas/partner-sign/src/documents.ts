// Which agreement a code signs: ambassadors (metadata.type 'ambassador') get AA, everyone else gets PA.
import ambassadorMd from 'ambassador-agreement-md';
import { AGREEMENT_MD, longDate, Vars } from './agreement';
import type { Partner } from './partner';

export type Kind = 'partner' | 'ambassador';
export interface Signer { name: string; title: string; business: string; at: string }
export interface Agreement { kind: Kind; md: string; vars: (s: Signer) => Record<string, string> }

const OFFER_NOTE_DISCOUNT = 'The client offer is applied automatically when a client uses your link or enters your code at checkout.';
const OFFER_NOTE_NONE = 'Orders placed through your link are credited to you automatically. There is no client discount or code to enter. Wherever this Agreement says "link or code," it means your link; your partner code identifies you in our records.';

export const partnerVars = (p: Partner, v: Signer): Vars => {
  const none = p.clientDiscount === '0';
  return {
    BUSINESS: v.business, SIGNER_NAME: v.name, SIGNER_TITLE: v.title, PARTNER_CODE: p.code,
    CLIENT_OFFER: none ? 'None. Your clients pay full price.' : `$${p.clientDiscount} off the client's first Push Patch order`,
    OFFER_NOTE: none ? OFFER_NOTE_NONE : OFFER_NOTE_DISCOUNT,
    PARTNER_LINK: p.link ?? `https://my4mlife.com/go/push-patch?ref=${p.code}`,
    COMMISSION: `$${p.commission}`, EFFECTIVE_DATE: longDate(v.at),
  };
};

const SITE = 'https://www.my4mlife.com';
export const ambassadorVars = (p: Partner, v: Signer): Record<string, string> => ({
  SIGNER_NAME: v.name, AMBASSADOR_CODE: p.code, EFFECTIVE_DATE: longDate(v.at),
  GLP_LINK: `${SITE}/go/glp-1?ref=${p.code}`, PATCH_LINK: `${SITE}/go/push-patch?ref=${p.code}&a=1`,
  GLP_COMMISSION: `$${p.commissionGlp1}`, PATCH_COMMISSION: `$${p.commission}`,
});

const isPay = (s?: string) => /^[1-9]\d*$/.test(s ?? '');

/** Undefined when an ambassador code has no valid pay amounts: never let anyone sign for "$0" or a blank. */
export function agreementFor(p: Partner): Agreement | undefined {
  if (p.type !== 'ambassador') return { kind: 'partner', md: AGREEMENT_MD, vars: (s) => partnerVars(p, s) };
  if (!isPay(p.commission) || !isPay(p.commissionGlp1)) return undefined;
  return { kind: 'ambassador', md: ambassadorMd, vars: (s) => ambassadorVars(p, s) };
}
