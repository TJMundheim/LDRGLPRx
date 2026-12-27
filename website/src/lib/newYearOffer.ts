// New Year offer display window. Display only: the server decides the real discount (see
// docs/plan/new-year-glp-prices-ambassadors-2026-12-18.md). Orders count through 11:59 p.m. Central, Friday Jan 15, 2027.
export const NY_OFFER_END_ISO = '2027-01-16T06:00:00Z';
export const GLP1_FIRST_ORDER_OFF_USD = 50;
export const PATCH_AMBASSADOR_OFF_USD = 100;

export function isNewYearOfferOpen(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(NY_OFFER_END_ISO);
}

/**
 * Inline browser script: shows the $100 line ([data-pp-ambassador], in the hero and above the blends) only for ?a=1 with a well-formed ?ref= (same rule as the stored
 * pp-ref) while the window is open. Display only; never stored. Without a ref the server gives no discount, so the line stays hidden.
 */
export function ambassadorLineScript(): string {
  return `(function(){try{var q=new URLSearchParams(location.search),r=(q.get('ref')||'').trim().toUpperCase();if(q.get('a')!=='1'||!/^[A-Z0-9-]{2,30}$/.test(r)||Date.now()>=Date.parse('${NY_OFFER_END_ISO}'))return;document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('[data-pp-ambassador]').forEach(function(e){e.hidden=false;});});}catch(e){}})();`;
}

/** Inline browser script: hides every [data-ny-offer] element once the window has closed. */
export function offerHideScript(): string {
  return `(function(){try{if(Date.now()<Date.parse('${NY_OFFER_END_ISO}'))return;var n=document.querySelectorAll('[data-ny-offer]');for(var i=0;i<n.length;i++)n[i].hidden=true;}catch(e){}})();`;
}

/** Free "Count Yourself Skinny" e-book with a first GLP order: orders count through 11:59 p.m. Central, Sunday Jan 31, 2027. Display only; the server decides (lambdas/_shared/push-patch-checkout offers.ts). */
export const FREE_BOOK_END_ISO = '2027-02-01T06:00:00Z';
export const FREE_BOOK_LINE = "Free with your first GLP order in January: the Count Yourself Skinny e-book, emailed once you're approved.";

export function isFreeBookOpen(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(FREE_BOOK_END_ISO);
}

/** Inline browser script: hides every [data-free-book] element once the window has closed. */
export function freeBookHideScript(): string {
  return `(function(){try{if(Date.now()<Date.parse('${FREE_BOOK_END_ISO}'))return;var n=document.querySelectorAll('[data-free-book]');for(var i=0;i<n.length;i++)n[i].hidden=true;}catch(e){}})();`;
}
