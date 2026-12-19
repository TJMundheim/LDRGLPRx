# Plan: Push Patch auto-ship is $100 off every order

## Context
Dr. TJ, 2026-12-18: "The $100 off patch auto-ship is for everyone." Same idea as GLP auto-ship (live, see glp-autoship-50-off-every-order-2026-12-18.md). Today the order page has no auto-ship; the signed reorder page offers it every six weeks at list price.

## Rules
| Order | Price |
|---|---|
| Patch, auto-ship, any customer, any date, with or without an ambassador link | list − $100 on the first and every order, every 42 days |
| Patch, one set | unchanged: list, or a promo code, or the ambassador link's $100 off through Jan 10 |
| Partner (non-ambassador) referrals, e.g. Heritage | NO auto-ship on the order page; their reorder page stays exactly as today. Waiting on Dr. TJ |

- Never stacks. Choosing auto-ship turns the code box off and says why; switching back restores it. Auto-ship + ambassador link = $100 off, not $200, and the ambassador is still credited $100 on every paid order.
- A special refill price stays exactly as set.
- Nothing is pre-selected, on the order page or the reorder page.
- Charged only after approval. Missing or wrong coupon = needs-review or "nothing was charged" page, never list price.
- Orders already quoted, and patients already on auto-ship, keep their terms.
- The physician's authorized refill count still limits how many sets are charged and shipped. A patient must never be charged for a set that cannot ship.

## Shared contract
- Stripe coupon and offer id `patch-autoship-100`: amount_off 10000, usd, forever, Push Patch products only.
- Intake body field `autoShip: true|false`; quote mode accepts it too and answers `{skuId, listCents, amountCents, discountCents, renewalCents?, code?}`. Auto-ship sent with a promo code: 400 "Codes can't be combined with auto-ship." Auto-ship with a non-ambassador partner ref: 400 in quote and order.
- Consent version `consent-telehealth-push-patch-v3`, sent by the page as `consentVersion`, recorded only when sent.
- Consent sentence: "If I chose auto-ship, it begins only after approval, and a new set is then charged at the auto-ship price shown at checkout and shipped every 6 weeks until I cancel or my prescription's refills run out."

## Tasks
### [P1] TEST + IMPL: backend  [parallel]
model: sonnet. lambdas/ and infra/scripts only.
✓ DONE WHEN: every touched package's test suite and build exits 0
### [P1] TEST + IMPL: website  [parallel]
model: sonnet. website/ only.
✓ DONE WHEN: website vitest and build exit 0
### [P2] Stripe test-mode proof: first order plus two renewals  [sequential after P1]
✓ DONE WHEN: three invoices at list − $100
### [REVIEW] Review, phone walk, show Dr. TJ  [sequential]
model: opus
✓ DONE WHEN: no open findings and Dr. TJ has said to deploy
