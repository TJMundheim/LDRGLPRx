# Plan: GLP auto-ship is $50 off every order

## Context
Dr. TJ, 2026-12-18: "From now on, if someone selects auto ship, the $50 will stay in place. That'll be our motivator to get them to auto ship." This replaces "refills are full price" for GLP auto-ship. Push Patch auto-ship ($100 off) is a separate, later build: it does not exist yet and has open questions.

## Rules
| Order | Price |
|---|---|
| GLP, auto-ship, any customer, any date, with or without a link | list − $50 on the FIRST and EVERY later order: Sema $275, Tirzep $300, Reta $345 |
| GLP, one month, first GLP order, ordered by Jan 10, 2027 | list − $50 (unchanged New Year offer, ends by itself) |
| GLP, one month, otherwise | list: $325 / $350 / $395 |
| Push Patch | unchanged |

- Discounts never stack: auto-ship is −$50, never −$100.
- Ambassador commission is unchanged: $50 per paid GLP order, refills included.
- The $50 lasts while auto-ship stays active. Cancel = back to list price for one-month orders.
- Orders already placed keep the terms they were quoted: the saved quote decides, never today's rule. An old quote without a renewal price renews at list.
- If the coupon is missing or rejected at charge time, the order goes to needs-review. Never charge full price.

## Shared contract
- New Stripe coupon id `glp-autoship-50`: amount_off 5000, usd, `duration: forever`, limited to the GLP products. Offer id is the same string.
- `OrderQuote.renewalCents` (metadata `q_renewalCents`), set only on auto-ship quotes. Missing = listCents.
- Consent version string: `consent-telehealth-glp1-v4`. The page sends it; the server records v4 only when the page says so (v3, v2 and older still recorded as before).
- Consent sentence (page text and recorded text must agree): "If I chose auto-ship, it begins only after approval, and each refill is then charged at that medicine's auto-ship price, also shown at checkout, every 4 weeks until I cancel."
- Stripe card screen: "Auto-ship refills are $275.00 every 4 weeks." (the renewal price)

## Tasks
### [P1] TEST + IMPL: backend  [parallel]
model: sonnet. lambdas/ and infra/scripts only.
✓ DONE WHEN: every touched package's test suite and build exits 0

### [P1] TEST + IMPL: website and posts  [parallel]
model: sonnet. website/ and docs/launch/partners only.
✓ DONE WHEN: website `pnpm exec vitest run` and `pnpm build` exit 0

### [P2] Stripe test-mode proof  [sequential after P1]
Auto-ship order in test mode, advanced with a test clock through two renewals.
✓ DONE WHEN: the first invoice and both renewals are list − $50

### [REVIEW] Code review, then phone-size walk  [sequential]
model: opus
✓ DONE WHEN: no open findings and Dr. TJ has said to deploy

## Deploy order (only after Dr. TJ's OK)
1. Live coupon `glp-autoship-50` (nothing uses it yet).
2. Everything that charges, records or emails.
3. push-patch-intake.
4. Website.
5. front-door-chat (index and price guard).
