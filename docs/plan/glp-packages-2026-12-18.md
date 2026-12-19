# Plan: GLP stacks: GLP + tesamorelin, and the Super Stack (BUILDING, nothing live)

## Context
TJ 2026-12-18: tee up (1) a GLP + tesamorelin package and (2) a super package of Reta + tesamorelin + Metabolic Push Patch for the morning of 2026-12-19. Review page with a cost calculator: `docs/plan/glp-packages/index.html`. Prices are TJ-approved; names are Claude's recommendations. Marketing stays GLP-only through January 31, 2027; packages are an add-on, not a headline.

## Price sheet (APPROVED by TJ 2026-12-18)
TJ asked for: profitable at the high end of market retail but not above it; a full-retail customer and an ambassador customer (discount + commission); $15 shipping on a GLP or GLP stack, $50 on the super stack; any GLP in either stack. Supply is settled. Cost $58 per 10 mg vial. "You keep" assumes 2 vials per 4 weeks.

| Every 4 weeks | Retail | Keep | Ambassador | Keep |
|---|---|---|---|---|
| Semaglutide alone (live) | $325 | $200 | $275 | $102 |
| Tirzepatide alone (live) | $350 | $200 | $300 | $101 |
| Reta alone (live) | $395 | $218 | $345 | $120 |
| Semaglutide stack | $599 | $350 | $524 | $203 |
| Tirzepatide stack | $649 | $374 | $574 | $226 |
| Reta stack | $695 | $394 | $620 | $246 |
| Super, semaglutide | $1,049 | $566 | $949 | $327 |
| Super, tirzepatide | $1,099 | $589 | $999 | $350 |
| Super, Reta | $1,149 | $613 | $1,049 | $374 |

- Super stack = 12 weeks, 3 equal payments, 3 boxes, patch set in boxes 1 and 2; keep = average per payment. Box 1 alone still keeps $200 to $247 (ambassador, 2 vials).
- Commission: $50 GLP + $25 tesamorelin + $100 per patch set ($425 per 12 weeks on the super stack).
- One discount, never two: ambassador customer OR auto-ship.
- Each vial beyond 2 takes $58 off; all rows stay profitable at 3.
- Super saves $228 to $240 per 12 weeks at retail, $103 to $115 at the ambassador/auto-ship price, against buying the parts.
- Semaglutide alone at $325 is above the $299 top of the compounded range in the price indexes; live price, TJ decides.
- TJ 2026-12-18: no cost today for physician review; no labs offered with peptides or GLPs (hormone visits do include labs; leave hormone pages alone). Only supplies are uncounted. If physician review ever costs money, it comes straight out of "keep".

## Status
TJ 2026-12-18: "Yes, start building both stacks at these prices." Build only; every deploy needs a new yes.
Needed before LAUNCH (not before building): the physician's tesamorelin dose and schedule; how long a mixed vial stays good and vial vs filled syringe (pharmacy); agreement AA-2026-12 amended for tesamorelin $25.

## Shared contract (all tasks follow this)
Source of truth: `lambdas/_shared/push-patch-checkout/src/stacks.ts` (skus, list cents, discount, names, box rule, dose string, screening and consent versions). Written; do not change it without the orchestrator.
- **Lane:** stacks stay in lane `glp1` (28 days, `g1-` / `rx-rf-` encounters, charge on approval). `GLP1_SKUS` / `isGlp1Sku` / `GLP1_PRODUCT_NAMES` include all 9 skus. A stack counts as a prior GLP order.
- **Price:** list from `STACK_LIST_CENTS`, same one-time and every 28 days. One discount only. Auto-ship: coupon `glp-tesa-autoship-75` / `glp-super-autoship-100`, `forever`, every order, `renewalCents` set. One-month order through an ACTIVE AMBASSADOR ref (metadata `type=ambassador`): `glp-tesa-ambassador-75` / `glp-super-ambassador-100`, `once`. Auto-ship wins over ambassador. No end date on either. New Year $50 never applies. Typed codes never apply. Offer id = coupon id. Non-ambassador ref: list price.
- **Dark until live prices exist:** no stack id under `live` in `glp1-prices.json` = 503. Website flag `SHOW_GLP_STACKS` (off; preview with `PUBLIC_SHOW_GLP_STACKS=1`). With the flag off, built pages are identical to today.
- **POST body** (`/api/push-patch-pre-intake`, lane glp1): as today, plus for a stack: `screening.version` must equal `STACK_SCREEN_VERSIONS[kind]`; `consentVersion` must equal `STACK_CONSENT_VERSION`; `health.tesa = { sugarOrRetinopathy: boolean, ghUse: boolean, pastCancer: boolean }`; super also `health.patch = { woundOrScar: boolean }`. Anything missing or mismatched = 400. A plain GLP with a stack screening version = 400. A stack outside the charge-on-approval flow = 503. Plain GLP after a failed add-on: optional `health.addOnDeclined` (cancer, pituitary, tesa-allergy), shown to the physician.
- **Screening ids:** tesa = the 7 GLP knockouts + `cancer`, `pituitary`, `tesa-allergy`. super = those + `seizures`, `pacemaker` (knockouts) + `suitableArea` (required true). Any knockout = 403.
- **Privacy:** `health.tesa` / `health.patch` are PHI: pending record, physician email and packet only. Never Stripe metadata, logs, order alerts or the pharmacy-order email.
- **Dose:** one string, `stackDose(glp, tesa)`. Approval of a stack without both doses = `dose-required` (checked in `decide()` for both flows, so the email link and admin app obey it). The stack is approved or declined whole.
- **Boxes:** box 1 = first order, box n = refill n-1. `boxHasPatch(sku, box)` decides. A patch box sends the normal Genesis order for `STACK_PATCH_SKU` (test mode = TJ only) and says so in TJ's pharmacy email; if the Genesis send fails, TJ's email says "NOT sent, place by hand" and the order is still processed. TJ's email always lists the box contents, including "No patch set in this box (two sets cover 12 weeks)".
- **Ambassador pay:** stack credit only for `type=ambassador`: `commissionGlp1` + `commissionTesa` (0 when not set on the code) + `commission` when that box has a patch set. Own order 0; refill needs an active code. `boxNumber` is stored on the Orders row (first = 1, refill = refillAuth.boxBase (absent = 0; boxes sent under earlier grants of the same order) + the claimed refill number + 1) so payouts can recompute. A refill's box and credit are written after its slot is claimed; until then, or when nothing could ship (`refillStatus` routed), the row is flagged `partnerCreditPending` and payouts list it as NOT counted.
- **Copy rules:** "may help" only; compounded, not FDA-approved; the combination has not been studied together; never "retatrutide", never "Genesis", never a physician's name, never an age range, never "coming soon"; don't promise pharmacy-filled syringes for tesamorelin. No identity tagline on GLP pages.

## Evidence limits for copy
- Egrifta label: for adults with HIV and lipodystrophy; not for weight loss. Visceral fat about -18% and -14% at 26 weeks in two trials; regained after stopping. Warnings: raised glucose and IGF-1, hypersensitivity. Contraindicated: active malignancy, pregnancy, pituitary disruption.
- No human study found of tesamorelin or another GHRH analog with a GLP. Only "may help"; say the combination hasn't been studied.
- Existing copy to correct in the same release: `website/src/pages/rx/gh-peptide/questionnaire.astro` (card tag "FDA-approved GH-releasing peptide"), `website/src/pages/solutions/peptides.astro:78` ("FDA-approved; visceral-fat reduction + cognitive data") and the "protect the muscle" line on `rx/gh-peptide.astro`.

## Tasks
Repo rules for every task: no git commands that change state, no deploys, no live Stripe, lambdas under 100 lines per file, pnpm, tests first.

### [P1] Server pricing and intake: TEST then IMPL  [parallel]
model: opus
Files: `push-patch-checkout`, `push-patch-intake`, `push-patch-refill`, `create-checkout-session` if affected, `infra/scripts/{rx-refill-prices*,new-year-coupons*}`.
✓ DONE WHEN: tests in those packages exit 0 and the test-mode dry run lists 12 stack prices and 4 coupons

### [P1] Approval, boxes, pay: TEST then IMPL  [parallel]
model: opus
Files: `push-patch-decision-core`, `push-patch-decision`, `push-patch-decide-admin`, `order-handler-core`, `push-patch-reminder`, `order-referral-notify`, `encounter-refund`, `infra/scripts/push-patch-partner*`, admin panel in `apps/clientportal`.
✓ DONE WHEN: tests in those packages exit 0, with boxes 1 to 6 and $75 / $175 credits asserted

### [P1] Order page and super stack page: TEST then IMPL  [parallel]
model: opus
Files: `website/` only.
✓ DONE WHEN: website tests exit 0 and a build with the flag off matches today's pages

### [P2] Test-mode prices and coupons, 12-week practice run  [sequential after P1, no-delegate: Stripe test writes]
✓ DONE WHEN: test clock shows every charge, box and credit correct for both kinds

### [REVIEW] Code review  [sequential, last]
model: opus
- [ ] types pass, tests green, no dead imports, no secrets
- [ ] contract above checked line by line
- [ ] written summary and test plan (commit to main; this repo uses no PRs)
✓ DONE WHEN: all boxes are checked and TJ has seen both pages

## First ambassador post with before and after pictures (draft)
Needs before posting: the ambassador's written OK to use the pictures; both are that person and unedited; the time between them; whether the change came with medicine ordered through My4MLife. If it did not, the post must not suggest it did. My4MLife approves the final wording in writing (agreement section 6). No pounds, no medicine names.

> Same person. [TIME] apart. 🙋‍♀️
>
> I've been asked what I did, so here it is: I used GLP weight loss meds through My4MLife, with a licensed physician reviewing everything first, and I changed how I eat and move. That's my story. Yours may look different.
>
> If the needles and measuring are what's stopping you: here in greater DFW, the pharmacy fills each syringe to your prescribed dose and it comes to your door.
>
> Full disclosure: I'm an ambassador, so I earn a commission if you order.
>
> It starts at $325 a month, and your first order is $50 off if you order by January 10. The online physician review is free. A licensed physician decides if it's right for you, and if it's not, you don't pay. It's compounded, it's not FDA-approved, and it's not for everybody.
>
> Link's in the comments. Ask me anything, and if I don't know, I'll find out.

Every fact about the ambassador above is a placeholder until they confirm it.

This one is for GLP-only results: the "after" picture must be from before anything was added to the GLP. Say "first one-month order," not "first order," for the $50 off.

## Combo launch post with pictures (draft, 2026-12-19; DO NOT USE until the combo is live)
Same checks as above, plus: each picture's dates and what was being taken at the time. No pounds, no medicine names, no promise of filled syringes for the second medicine.

> Same me, three pictures. 📸
>
> 1️⃣ Before
> 2️⃣ After [TIME] on GLP weight loss meds
> 3️⃣ After [TIME] with a second prescription peptide added
>
> [One sentence in their own words.]
>
> You can now ask for both in one order through My4MLife. Fill out a health form on your phone, and a licensed physician reviews it for free and decides if it's right for you. You only pay if you're approved. Through my link, it starts at $524 for one month.
>
> This is my experience, and everybody's is different. Both are compounded medicines, they haven't been studied together, and they're not for everybody. I'm an ambassador, so I earn a commission if you order.
>
> Link's in the comments. Ask me anything!

**First comment:** Here's my link: [YOUR LINK]. Pick your GLP, then choose the add-on.
