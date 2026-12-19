# Plan: GLP Plus and GLP Complete packages (PROPOSAL, nothing built or live)

## Context
TJ 2026-12-18: tee up (1) a GLP + tesamorelin package and (2) a super package of Reta + tesamorelin + Metabolic Push Patch for the morning of 2026-12-19. Review page with a cost calculator: `docs/plan/glp-packages/index.html`. Names and prices below are Claude's recommendations, not TJ's decisions. Marketing stays GLP-only through January 31, 2027; packages are an add-on, not a headline.

## Price sheet (PROPOSED to TJ 2026-12-18; replaces all earlier drafts)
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

## Gate: TJ answers before any build
1. OK on the price sheet.
2. Dose, vials per 4 weeks, days a mixed vial stays good, vial or pharmacy-filled syringes.
3. Physician: start together or GLP first; whether recent blood sugar / IGF-1 results from the patient's own doctor are needed, since My4MLife offers no labs with peptides.
4. Ambassador agreement AA-2026-12 covers only GLPs and Push Patch; add tesamorelin $25 before paying it.

## Evidence limits for copy
- Egrifta label: for adults with HIV and lipodystrophy; not for weight loss. Visceral fat about -18% and -14% at 26 weeks in two trials; regained after stopping. Warnings: raised glucose and IGF-1, hypersensitivity. Contraindicated: active malignancy, pregnancy, pituitary disruption.
- No human study found of tesamorelin or another GHRH analog with a GLP. Only "may help"; say the combination hasn't been studied.
- Existing copy to correct in the same release: `website/src/pages/rx/gh-peptide/questionnaire.astro` (card tag "FDA-approved GH-releasing peptide"), `website/src/pages/solutions/peptides.astro:78` ("FDA-approved; visceral-fat reduction + cognitive data") and the "protect the muscle" line on `rx/gh-peptide.astro`.

## Tasks (start only after the gate)

### [P1] TEST: package quotes  [parallel]
model: sonnet
In `lambdas/_shared/push-patch-checkout`, assert list, auto-ship and renewal cents for each package sku; codes, ambassador discount and New Year offer do not apply; unknown sku fails closed.
✓ DONE WHEN: the new tests exist and fail only because package skus are missing

### [P1] TEST: boxes and refills  [parallel]
model: sonnet
In `order-handler-core`, assert each 28-day payment ships GLP + tesamorelin, GLP Complete adds a patch set on payments 1 and 2 of every 3 only, a repeated Stripe event ships nothing twice, and auto-ship ends before the last authorized refill of ANY item runs out.
✓ DONE WHEN: the new tests exist and fail only on missing behavior

### [P1] TEST: ambassador credit  [parallel]
model: sonnet
Assert $75 per package payment ($50 GLP + $25 tesamorelin) plus $100 when that payment carries a patch set; $0 when refunded within 30 days.
✓ DONE WHEN: the new tests exist and fail only on missing behavior

### [P2] IMPL: skus, quotes, Stripe prices script  [sequential after P1]
model: sonnet
✓ DONE WHEN: checkout package tests pass and the prices script dry run lists every sku in test mode

### [P2] IMPL: box contents, refill counts, commissions  [sequential after P1]
model: sonnet
✓ DONE WHEN: order-handler-core and payout tests pass

### [P2] IMPL: combined health form  [parallel]
model: sonnet
GLP questions plus the tesamorelin questions already in the gh-peptide questionnaire (cancer, pituitary, pregnancy, retinopathy or blood sugar, allergy, other GH use). Server rejects a package order missing any answer. New consent version naming each medicine.
✓ DONE WHEN: intake tests prove a missing tesamorelin answer returns 400

### [P2] IMPL: physician decision per item  [parallel]
model: opus
The physician can approve all, or approve the GLP alone. A partial approval never charges the package price; the customer is asked first.
✓ DONE WHEN: decision tests show $0 charged on a partial approval until the customer accepts the new price

### [P3] IMPL: add-on step on /go/glp-1 and emails  [sequential after P2]
model: sonnet
Optional, never pre-selected. Nothing in public posts.
✓ DONE WHEN: website tests pass and a 402px walk has no sideways scroll

### [REVIEW] Code review and Stripe practice orders  [sequential, last]
model: opus
- [ ] types and lint pass, tests green, no dead imports, no secrets
- [ ] test-clock run: 12 weeks of each package, every charge and box correct
- [ ] written summary and test plan (commit to main; this repo uses no PRs)
✓ DONE WHEN: all boxes are checked and TJ says "Yes, deploy"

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
