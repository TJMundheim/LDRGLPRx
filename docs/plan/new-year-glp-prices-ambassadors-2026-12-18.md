# Plan: New Year GLP prices, $50 first order, and Ambassadors (2026-12-18)

## Context
TJ is pushing GLP-1 weight loss in greater DFW for January, carried by ambassadors posting in local groups. This plan raises the GLP prices, adds a first-order discount through January 10, and gives ambassadors a link, an agreement and correct pay. Nothing deploys without TJ's "Yes, deploy".

### Decided by TJ (2026-12-18)
| | Semaglutide | Tirzepatide | Reta |
|---|---|---|---|
| Price, every 4 weeks, any dose | $325 | $350 | $395 |
| First order | $275 | $300 | $345 |

- $50 off the first GLP purchase only; full price after that.
- Ambassador earns $50 on every paid GLP order, refills included.
- Push Patch through January 10: $100 off through an ambassador link only, ambassador earns $100.
- Commissions are paid on patches and GLPs only.
- The pharmacy fills and labels the syringes. Greater DFW only.
- No price protection rule. One existing patient gets a special price (amount from TJ).

- Optional care coordinator call after approval: a checkbox on the GLP form, off by default, free, within one business day.

### Assumed (change on TJ's word)
- The GLP discount goes to anyone, no link needed, and ends 11:59 p.m. Central, Sunday, January 10, 2027. The order date counts, not the approval date.
- Heritage earns nothing on GLPs unless TJ adds it.
- Ambassadors earn nothing on their own orders.

### Found while planning
1. **Commission report misses approval orders.** `payouts`, `statements` and `payouts --pay` read only paid Checkout sessions. Since charge-on-approval (2026-12-03) a sale is an invoice or a subscription, so partner orders and auto-ship renewals count as zero. Checked live 2026-12-18: no partner orders since Nov 1, so nobody is owed money.
2. **No-discount partners lose their credit.** `record-sale.ts` saves `partnerRef` for HERITAGE but no `partnerCode` or commission.
3. **The GLP lane ignores ref links and discounts** in intake, in the quote and in the auto-ship subscription.
4. Auto-ship renewals do create the next pharmacy order. No fix needed.

## Build contract (locked 2026-12-18; TJ: "start building", $100 patch discount on ambassador links only)
- **List cents:** glp1-sema 32500, glp1-tirzep 35000, glp1-reta 39500, one-time and every 28 days.
- **Offer window:** orders placed up to and including 2027-01-10 23:59:59 America/Chicago (`2027-01-11T06:00:00Z` is the first closed instant). Server decides; the page only displays.
- **Offers:** `ny27-glp-50` ($50 off, GLP lane, first GLP order for that contact, no link needed) and `ny27-patch-100` ($100 off, push-patch lane, only with an active ambassador ref). These are also the literal Stripe coupon ids in test and live: `duration: once`, no `redeem_by`, limited to the right products.
- **Quote:** an offer sets `amountCents`, `couponId` and a new `offerId` (metadata `q_offerId`). It never sets `promotionCodeId`. A typed promo code and an offer never stack; the typed code wins.
- **Charge:** `offerId` present means `discounts: [{ coupon: couponId }]` on the invoice or the subscription. A saved quote is honored after the window closes. Never charge more than `quote.amountCents`.
- **Ambassador code (Stripe promotion code metadata):** `partner: 'true'`, `type: 'ambassador'`, `clientDiscount: '0'` (attribution only), `commission: '100'` (patch), `commissionGlp1: '50'`, `email`, `business` (display name).
- **Commission:** GLP lane uses `commissionGlp1` (missing = 0), patch lane uses `commission`. Own order (ambassador email equals order email, case-insensitive) = 0. First orders are credited from the quote; renewals and one-box refills need the code to still be active. Stored on every `Orders` row as `partnerCode` + `partnerCommissionUSD`.
- **Links:** `/go/glp-1?ref=CODE` and `/go/push-patch?ref=CODE&a=1`. `a=1` only changes displayed text. Storage key and 90-day life match the existing `pp-ref`.
- **Payouts:** read live `Orders` rows with a `partnerCode`; skip fully refunded orders (checked in Stripe).

## Tasks

### [P1] TEST: one price per GLP product  [parallel]
model: sonnet
In `lambdas/_shared/push-patch-checkout/src/order-quote.test.ts`, `infra/scripts/rx-refill-prices.test.mjs` and `website/src/data/glp1.test.ts`, assert sema 32500, tirzep 35000, reta 39500 cents. Assert a saved quote at 37500 still round-trips through `fromQuoteMetadata` unchanged.
✓ DONE WHEN: the three files contain the new assertions and fail only on the old price

### [P2] IMPL: one price per GLP product  [sequential after TEST above]
model: sonnet
Replace the single GLP price with a per-product map in `order-quote.ts`, `rx-refill-prices-lib.mjs` and `website/src/data/glp1.ts`. Update `Glp1Landing.astro`, `paymentCopy.ts` (its auto-ship, fine-print and thank-you lines assume one price), `front-door-chat/src/{rules,guard}.ts` and `plan-of-action/src/prompt.ts`. Existing subscriptions keep their Stripe price.
✓ DONE WHEN: all touched package tests exit 0 and no non-test source file states a $375 GLP price

### [P1] TEST: first-order offer  [parallel]
model: sonnet
New `offers.test.ts` in push-patch-checkout. Assert: GLP gives $50 off when the contact has no `glp1-*` sku; none for a returning GLP patient; valid at 2027-01-10 23:59:59 Central and gone one second later; patch gives $100 off only with an active ambassador ref; HERITAGE gets no discount; offers never stack with a typed code.
In `charge.test.ts`, assert a subscription and a one-time invoice both carry the coupon once, the amount equals the quote, and approval after January 10 still honors it.
✓ DONE WHEN: both test files exist and fail only because the feature is missing

### [P2] IMPL: first-order offer  [sequential after TEST above]
model: opus
Add `offers.ts` (pure, under 100 lines). `approval-session.ts` applies it for both lanes and stores the coupon id in the quote. `charge.ts` passes `discounts: [{ coupon }]` on the subscription and the invoice. Read `Contact.skus` to detect a first GLP order; if that read fails, refuse with a retry message instead of showing a wrong price. Extend the promo script to create two `duration: once` coupons with no expiry; our code enforces the date. Check the intake Lambda's IAM for the Contact read.
✓ DONE WHEN: push-patch-checkout, push-patch-intake and decision-core tests exit 0

### [P1] TEST: ambassador credit on every paid order  [parallel]
model: sonnet
Assert an `Orders` row gets `partnerCode` and `partnerCommissionUSD` for: first GLP order ($50), each auto-ship renewal ($50), one-box refill, patch ($100), HERITAGE patch ($200) and HERITAGE GLP ($0). Assert an ambassador's own order earns $0 and a replayed event never pays twice.
Assert payout rows come from `Orders`, skip fully refunded orders, include old checkout-era orders once, and contain no customer identity.
✓ DONE WHEN: new cases exist in record-sale, push-patch-refill and push-patch-partner tests

### [P2] IMPL: ambassador credit and payouts  [sequential after TEST above]
model: opus
Add promo metadata `commissionGlp1`. Intake accepts `ref` on the GLP lane. `record-sale.ts` resolves the commission from `promotionCodeId` or `partnerRef`; the renewal path in `order-handler-core/src/push-patch-refill.ts` does the same. Rewrite `payouts`, `statements` and `--pay` to read `Orders`, checking refunds in Stripe. Keep the idempotency key `<code>-<month>`.
✓ DONE WHEN: decision-core, order-handler-core and partner script tests exit 0 and a live read-only `payouts` run exits 0

### [P1] Ambassador agreement  [parallel]
model: opus
Write `docs/legal/My4MLife_Ambassador_Agreement.md`, version `AA-2026-12`, from the partner agreement. Cover GLPs and patches, $50 and $100, pay on every paid order while active and in good standing, refunds taken back, no pay on own orders, approved posts only, "I earn a commission" in every post, no medical advice, and no sharing anyone's health information. Add the GLP and recurring-pay points to the attorney notes.
✓ DONE WHEN: the agreement states version AA-2026-12 and every term above

### [P2] GLP page: offer, DFW and ref link  [parallel]
model: sonnet
On `/go/glp-1`, show each price with the first-order price and the January 10 date, hiding both automatically after the deadline. Add one DFW line: pharmacy-filled syringes, measured to your prescribed dose, with home delivery, greater DFW only. Capture `?ref=` using the same 90-day storage as the Push Patch page. Test at 402px.
✓ DONE WHEN: website tests and build exit 0 and the page shows no offer with the clock set to 2027-01-11

### [P2] Ambassador page and signup  [parallel]
model: sonnet
Create `/ambassadors`: what they earn, how it works, the rules, and an application using the existing contact-form endpoint with formId `ambassador-application`. `partner-sign` serves AA-2026-12 for ambassador codes and PA-2026-11 for everyone else. Set up each approved person with one script command (code, GLP link, patch link, sign link). Leave `/partners` as is.
✓ DONE WHEN: website and partner-sign tests exit 0 and the build contains `/ambassadors`

### [P2] TJ's order alert shows DFW  [parallel]
model: sonnet
In the GLP order email to TJ, add "DFW: pharmacy-filled syringes, home delivery" when the shipping ZIP is in greater DFW, otherwise "Outside DFW: standard shipping". Tests first. Keep the ZIP list in one file.
✓ DONE WHEN: decision-core tests exit 0 with one DFW and one non-DFW case

### [P3] Ambassador posts  [sequential after P2]
model: opus
Rewrite `docs/launch/partners/weight-loss-posts-2026-12-18.md` with the new prices: moms, gym, caregivers, church friends, men, second week of January, patch, comment replies and private messages. Each post says the person earns a commission, calls the medicine compounded, says a physician decides, and limits syringes and delivery to greater DFW.
✓ DONE WHEN: the file holds all nine pieces and states no $375 GLP price

### [P4] Stripe test-mode run  [no-delegate: live credentials and a real browser]
Create the test prices and coupons. Place a test order for each product with an ambassador link, approve it, and confirm the amount, the second charge at full price, and the commission rows.
✓ DONE WHEN: test mode shows $275 then $325 for semaglutide and $50 to the ambassador on both

### [REVIEW] Code review  [sequential, runs last]
model: opus
- [ ] Lint, types and tests pass; only the known app flakes fail
- [ ] No customer can be charged more than the amount they were shown
- [ ] No secrets or customer names committed
- [ ] New code files under 100 lines
- [ ] `docs/HANDOFF.md` and memory updated
- [ ] Committed to `main` (this repo does not use branches or pull requests)

✓ DONE WHEN: every item is checked and `main` is pushed

## Deploy order (needs TJ's "Yes, deploy")
Stop at the first failure. Each step is safe to rerun. `D <name>` means `bash lambdas/<name>/infra/deploy.sh`, run from this machine (the chat index is not in git).

1. `node infra/scripts/rx-refill-prices.mjs --rx glp1 --apply --mode live`
2. `node infra/scripts/new-year-coupons.mjs --apply --mode live`
3. Confirm the 6 live ids in glp1-prices.json changed, then commit and push it. Without this, intake returns 503 and push-patch-refill quietly charges the old $375.
4. D partner-sign (before any sign link goes out: the old version shows ambassadors the wrong agreement, and a signature cannot be redone), then D email-sender (before the website; check one real email after).
5. D push-patch-decision, push-patch-decide-admin, order-handler, stripe-events-retry. **All four before intake**: the old charge code ignores offers, so a $275 auto-ship quote would be charged $325. Never roll these back once intake is live.
6. D card-update, push-patch-reminder, push-patch-ship-admin, push-patch-tracking, create-checkout-session.
7. D push-patch-refill.
8. D push-patch-intake, then **immediately** `bash website/deploy.sh`.
9. D front-door-chat, D plan-of-action, `bash website/deploy-walkthrough.sh`.
10. Check `CARD_UPDATE_BASE_URL` is not empty on decision, decide-admin, order-handler, stripe-events-retry and reminder.
11. Real-browser check per product, stopping before payment.
12. First ambassador: `ambassador CODE` (needs a code that has never been used), `partner-sign-link.mjs CODE`, `connect-onboard CODE`, then `credit-refills` and `refill-price` on the existing Reta order **before 2027-01-03**.

Orders already in progress keep the price they were quoted. A refund does not stop auto-ship; cancel that separately.

## Still needed from TJ
- (Decided 2026-12-18) The one existing Reta patient pays $300 per refill. After deploy, run `refill-price` **before 2027-01-03**, when that patient's reorder reminder goes out.
- (Decided 2026-12-18) The first ambassador earns $50 on that patient's future refills: run `credit-refills` after the ambassador's code exists.
- Which days DFW deliveries go out, and who drives.
- Whether the $100, $125 and $150 medicine costs hold at the highest doses.
- The attorney's read of the ambassador agreement.
