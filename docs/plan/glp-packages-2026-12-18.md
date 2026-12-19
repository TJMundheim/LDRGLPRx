# Plan: GLP Plus and GLP Complete packages (PROPOSAL, nothing built or live)

## Context
TJ 2026-12-18: tee up (1) a GLP + tesamorelin package and (2) a super package of Reta + tesamorelin + Metabolic Push Patch for the morning of 2026-12-19. Review page with a cost calculator: `docs/plan/glp-packages/index.html`. Names and prices below are Claude's recommendations, not TJ's decisions. Marketing stays GLP-only through January 31, 2027; packages are an add-on, not a headline.

## Recommended offer
| Package | Auto-ship, every 4 weeks | One month |
|---|---|---|
| GLP Plus, semaglutide | $500 | $550 |
| GLP Plus, tirzepatide | $525 | $575 |
| GLP Plus, Reta | $570 | $620 |
| GLP Complete (Reta + tesamorelin + Metabolic) | $999; patch set in boxes 1 and 2 of every 3 | auto-ship only |

- Rule: GLP auto-ship price + $225. One month is $50 more, same as today's GLP rule.
- Left per payment before tesamorelin cost, after card fee and $50 ambassador pay: $335 / $334 / $353.
- GLP Complete, 12 weeks: $2,997 in; $1,479 left before 3 x tesamorelin cost, after $350 ambassador pay. A patch box leaves $355 and a no-patch box $770, each before tesamorelin, so canceling early never leaves a loss while tesamorelin costs under $355 per 4 weeks.
- Apart on auto-ship (tesamorelin assumed $249): $3,172 per 12 weeks.
- No stacking with the New Year $50, patch $100 or codes. Ambassador pay follows the signed agreement: $50 per GLP payment, $100 per patch set shipped.
- Excluded: medicine shipping, physician review, labs.

## Gate: TJ answers before any build
1. Pharmacy confirms it can lawfully supply tesamorelin, which product, under what license. FDA's deemed-BLA list includes tesamorelin acetate (Egrifta, 022505), checked in the PDF 2026-12-18; FDA's March 2020 notice says listed products are not eligible for the 503A/503B exemptions. Backup to ask about: sermorelin (needs its own evidence and wording; legal status not checked).
2. Cost per 4 weeks, daily dose, syringes.
3. Physician: start together or GLP first; baseline and follow-up labs (blood sugar, IGF-1); who pays.
4. Names, prices, where shown.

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
Assert $50 per package payment plus $100 when that payment carries a patch set; $0 when refunded within 30 days.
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
