# Plan: GLP Plus and GLP Complete packages (PROPOSAL, nothing built or live)

## Context
TJ 2026-12-18: tee up (1) a GLP + tesamorelin package and (2) a super package of Reta + tesamorelin + Metabolic Push Patch for the morning of 2026-12-19. Review page with a cost calculator: `docs/plan/glp-packages/index.html`. Names and prices below are Claude's recommendations, not TJ's decisions. Marketing stays GLP-only through January 31, 2027; packages are an add-on, not a headline.

## Offer (TJ's tesamorelin numbers; package prices follow from them)
TJ: pharmacy supply is settled ("We're good"); cost $58 per 10 mg vial; price $200; $25 off for auto-ship and for a first purchase; $25 ambassador pay on every purchase. Discounts don't stack (first auto-ship order = $175).

| Every 4 weeks | One month | Auto-ship |
|---|---|---|
| Tesamorelin | $200 | $175 |
| GLP Plus, semaglutide | $525 | $450 |
| GLP Plus, tirzepatide | $550 | $475 |
| GLP Plus, Reta | $595 | $520 |
| GLP Complete (proposed) | auto-ship only | $899; patch set in boxes 1 and 2 of every 3 |

- Tesamorelin alone on auto-ship, after card fee and $25 ambassador pay: 1 vial +$87, 2 vials +$29, 3 vials -$29, 6 vials -$203.
- To keep about $87 at the same terms: list $200 for 1 vial, $260 for 2, $320 for 3.
- GLP Complete was $999 in the first draft. At $175 tesamorelin the parts cost $2,950 per 12 weeks on auto-ship, so $999 ($2,997) would cost MORE than buying apart. $899 ($2,697) saves $253.
- Excluded: medicine shipping, physician review, labs, syringes.

## Gate: TJ answers before any build
1. Dose, and so vials per 4 weeks. This decides whether $200 works. TJ: the minimal dose will be recommended because it is stacked with a GLP; mg and nights per week not given yet (physician sets it). 0.5 mg x 5 nights = 1 vial; 0.5 mg nightly or 1 mg x 5 nights = 2; 1 mg nightly = 3. Also ask how long a mixed vial stays good: one that expires before 4 weeks means more vials.
2. Vial or pharmacy-filled syringes; supplies cost.
3. Physician: start together or GLP first; labs (blood sugar, IGF-1) and who pays.
4. GLP Complete price. Whether the first-purchase $25 ends January 10 like the GLP offer.
5. Ambassador agreement AA-2026-12 covers only GLPs and Push Patch; add tesamorelin $25 before paying it.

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
