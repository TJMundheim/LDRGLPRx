// Coordinator-mode flag (TJ 2026-09-11 — INTERIM).
//
// While true, every front-door path — homepage hero + treatment cards,
// Navbar's top-level treatment links + Services "Prescription Therapies"
// menu, StickyMobileCta, and each /rx/*.astro page's CTA — routes to the
// free, no-card care-coordinator intake at /consult instead of straight
// into the Rx questionnaire + Stripe checkout flow. The questionnaires and
// Stripe flow stay fully built and are still reachable directly by URL;
// they are just unlinked from the front door while this is true.
//
// To revert to the direct-buy Rx front door, flip this back to `false`.
// That is the ONE flag — no other file needs to change.
export const COORDINATOR_MODE = true;

// Builds the /consult URL, optionally pre-selecting a treatment lane via
// ?lane=<slug> (consult.astro reads this on load to pre-check the matching
// "What are you curious about?" checkbox).
// `sex` ('female' | 'male') is carried through from the /women and /men doors
// (2026-09-22) so the consult intake can pre-fill it. Omit it everywhere else.
export const consultHref = (lane?: string, sex?: 'female' | 'male'): string => {
  const params = new URLSearchParams();
  if (lane) params.set('lane', lane);
  if (sex) params.set('sex', sex);
  const qs = params.toString();
  return qs ? `/consult?${qs}` : '/consult';
};

// Drafts awaiting TJ approval (Beasley partner band, founder coaching band and
// /coaching page, Running From Excuses block on /pillars/motivate). Normal
// builds hide them; build with PUBLIC_SHOW_DRAFTS=1 to preview.
// Spec: docs/plan/beasley-reciprocal-and-coaching-2026-10-17.md
export const SHOW_DRAFTS = import.meta.env.PUBLIC_SHOW_DRAFTS === '1';

// Randall Beasley partner section (Running From Excuses) — approved by TJ 2026-10-17, live.
export const SHOW_BEASLEY_PARTNER = true;

// The Captain's Table (/coaching + homepage band) — approved by TJ 2026-10-17, live.
export const SHOW_COACHING = true;

// Push Patch "What the testing showed" study section on /go/push-patch.
// OFF until TJ approves (docs/plan/overnight-2026-10-22.md). To go live set
// PP_STUDY_APPROVED = true. To preview without editing: build with
// PUBLIC_SHOW_PP_STUDY=1.
const PP_STUDY_APPROVED = false;
export const SHOW_PP_STUDY = PP_STUDY_APPROVED || import.meta.env.PUBLIC_SHOW_PP_STUDY === '1';

// Push Patch "prescribed version" repositioning of the top of /go/push-patch (hero +
// "Research peptides vs. the Push Patch" section + care coordinator second path).
// OFF until TJ approves. To go live set PP_V2_APPROVED = true. To preview without
// editing: build with PUBLIC_PP_V2=1..
const PP_V2_APPROVED = true;
export const SHOW_PP_V2 = PP_V2_APPROVED || import.meta.env.PUBLIC_PP_V2 === '1';

// Peptide Pull-Up Challenge (/pullup). Replaces the old Push Patch Pull-Up Challenge taken down
// 2026-11-15. TJ approved and LIVE 2026-11-15. Set PULLUP_APPROVED = false to take it down again. To preview without
// editing: build with PUBLIC_SHOW_PULLUP=1.
// While false, /pullup redirects to /rx/peptides and is excluded from the sitemap.
const PULLUP_APPROVED = true;
export const SHOW_PULLUP = PULLUP_APPROVED || import.meta.env.PUBLIC_SHOW_PULLUP === '1';

// Heritage Personal Training partner page (/heritage). Unlinked and noindex until TJ approves
// (and Rachelle approves her note). While false it is excluded from the sitemap but still
// reachable at /heritage for preview. To go live set HERITAGE_APPROVED = true; to preview indexing: PUBLIC_SHOW_HERITAGE=1.
const HERITAGE_APPROVED = false;
export const SHOW_HERITAGE = HERITAGE_APPROVED || import.meta.env.PUBLIC_SHOW_HERITAGE === '1';

// Stephanie's ambassador page (/stephanie). Unlinked and noindex until TJ approves (and Stephanie approves her note).
// While false it is excluded from the sitemap but still reachable at /stephanie for preview. To go live set STEPHANIE_APPROVED = true; to preview indexing: PUBLIC_SHOW_STEPHANIE=1.
const STEPHANIE_APPROVED = false;
export const SHOW_STEPHANIE = STEPHANIE_APPROVED || import.meta.env.PUBLIC_SHOW_STEPHANIE === '1';

// Monday cohort Zoom start time, e.g. '7 p.m. Central'. TJ to set before deploy.
// website/deploy.sh refuses to deploy while this is 'TBD'.
export const ZOOM_TIME = '7 p.m. Central';

// Speaking page (/speaking). Reachable but noindex until TJ approves. While false the page is
// still built (for preview) but robots is noindex,follow. To go live set SPEAKING_APPROVED = true;
// to preview indexing: build with PUBLIC_SHOW_SPEAKING=1. Footer link shows only when true.
const SPEAKING_APPROVED = true; // TJ approved + live 2026-11-20
export const SHOW_SPEAKING = SPEAKING_APPROVED || import.meta.env.PUBLIC_SHOW_SPEAKING === '1';

// Charge on approval (brief: docs/plan/charge-on-approval-brief-2026-12-03.md). Switches the payment, consent and
// refund wording on /go/glp-1, /go/push-patch, their thank-you pages, /refund-policy and /terms 6.3 (strings in
// src/data/paymentCopy.ts). OFF until the new payment flow ships: turn it on in the SAME deploy, never before,
// or the site promises something checkout does not do. To preview: build or dev with PUBLIC_CHARGE_ON_APPROVAL=1.
const CHARGE_ON_APPROVAL_LIVE = true; // TJ go-live 2026-12-03 ('Yes, fix and switch'), both lanes
export const CHARGE_ON_APPROVAL = CHARGE_ON_APPROVAL_LIVE || import.meta.env.PUBLIC_CHARGE_ON_APPROVAL === '1';

// GLP stacks (docs/plan/glp-packages-2026-12-18.md): the "Add tesamorelin" option on /go/glp-1 and the unlisted
// Super Stack page /go/glp-super. OFF until TJ approves and the live prices exist on the server. While false,
// /go/glp-1 is unchanged and /go/glp-super redirects to it. To go live set GLP_STACKS_APPROVED = true.
// To preview without editing: build or dev with PUBLIC_SHOW_GLP_STACKS=1. Needs CHARGE_ON_APPROVAL (the server refuses a stack without it).
const GLP_STACKS_APPROVED = false;
export const SHOW_GLP_STACKS = CHARGE_ON_APPROVAL && (GLP_STACKS_APPROVED || import.meta.env.PUBLIC_SHOW_GLP_STACKS === '1');

// Branded employee join page (/work/join?org=code shows "<Company> is offering this free" + logo).
// OFF (TJ 2026-12-08): Fidelity may not want it white-labeled; the code in the link is for tracking only and
// employees land on the plain My4MLife at Work page. While false the page never calls the lookup.
// Turn on only with TJ's OK, and deploy lambdas/work-org-public first.
export const WORK_JOIN_BRANDING = false;
