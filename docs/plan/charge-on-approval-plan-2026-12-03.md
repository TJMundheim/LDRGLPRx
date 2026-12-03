# Plan: Charge on approval for GLP-1 and Push Patch (Stripe test mode first)

## Context
GLP-1 (/go/glp-1) and Push Patch (/go/push-patch) take payment at checkout and refund on decline. This plan moves both to the company rule: save the card at checkout, show the exact amount, charge only when the physician approves, order nothing until the charge clears. Source: docs/plan/charge-on-approval-brief-2026-12-03.md (all seven decisions answered 2026-12-03).

**Decisions applied:** async declines cost nothing · $249 live visits untouched · card fails → update-card link, reminders day 1 + 3, close day 7 · cards + Apple Pay + Google Pay, no bank · no second "yes" · attorney walks the test-mode flow as a patient.

**Assumptions (TJ can veto at review):**
1. A promo code that expires between checkout and approval: honor the price shown (brief's recommendation).
2. Walkthrough door: a private, expiring link (same pattern as the $2 test token) puts that one visitor in Stripe test mode, on hidden noindex copies of the two pages with the new wording. Real visitors see no change. TJ plays the physician; test-mode physician and order emails go only to TJ.
3. A new encounter field `chargeStatus` (awaiting-approval → charging → paid | failed → closed) instead of a new encounter `state`, so the admin app and patient-record need no change.
4. One-time orders are charged as a Stripe **invoice** (so promo codes redeem and limits are enforced by Stripe); GLP-1 auto-ship as a **subscription** on the existing 28-day price. Not a bare PaymentIntent.

**Hard gates:** nothing deployed without TJ's OK · `main` only, no worktrees, no branches, no PR (project rule overrides the skill's PR step) · deploys only through deploy scripts · test emails only to TJ's addresses or the walkthrough patient's own address.

Test command per package: `pnpm -C lambdas/<path> test` (vitest). Type check: `pnpm -C lambdas/<path> exec tsc --noEmit`.

## Tasks

### [P1] Stripe setup-mode spike (test mode, no deploy)  [parallel]
model: sonnet
With the test secret from Secrets Manager `all-stripe-keys` (never print it), write a throwaway script in the scratchpad that proves, in Stripe TEST mode: (1) Checkout `mode:'setup'` accepts `shipping_address_collection`, `phone_number_collection`, `custom_text.submit`, `consent_collection`, `customer_creation`/`customer`; (2) which wallets Checkout setup mode offers (Apple Pay, Google Pay) on my4mlife.com; (3) an off-session invoice with `discounts:[{promotion_code}]` on an existing push-patch price, paid with the saved PM; (4) a subscription on the existing GLP-1 28-day test price with `default_payment_method`, `off_session`; (5) cards 4000000000000341 (saves, charge fails) and 4000002760003184 (authentication required) produce catchable errors. Write findings (yes/no per item, exact error codes) to `docs/plan/charge-on-approval-stripe-findings.md`.
✓ DONE WHEN: findings file exists with a yes/no line for all 5 items

### [P1] TEST: order quote  [parallel]
model: sonnet
New `lambdas/_shared/push-patch-checkout/src/order-quote.test.ts`. Assert `buildOrderQuote({lane, skuId, mode, autoShip, promo?, partnerRef?})` returns `{lane, skuId, mode, priceId, amountCents, autoShip, intervalDays?, promotionCodeId?, couponId?, partnerRef?}`: push-patch price from push-patch-prices.json; GLP-1 one-time vs 28-day price from glp1-prices.json; a $250 promo lowers amountCents by 25000 and never below 0; partner attribution-only code leaves amountCents unchanged; unknown sku → null; GLP-1 ignores promo and partner.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-checkout test order-quote` runs and fails only because the module is missing

### [P1] IMPL: order quote  [sequential after TEST above]
model: sonnet
Implement `order-quote.ts` (pure, no Stripe calls) and export it from the package index. Also `toQuoteMetadata(quote)` / `fromQuoteMetadata(meta)` (Stripe metadata is strings only, max 50 keys) with a round-trip test.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-checkout test` exits 0

### [P1] TEST: per-lane switch + walkthrough token  [parallel]
model: sonnet
New `lambdas/_shared/push-patch-checkout/src/approval-flow.test.ts`. Assert `resolveFlow({lane, envLanes, walkthroughValid})`: env `CHARGE_ON_APPROVAL_LANES=''` → `{flow:'pay-first', mode:'live'}`; `'glp1'` → GLP-1 charge-on-approval live, Push Patch pay-first; valid walkthrough token → `{flow:'charge-on-approval', mode:'test'}` for either lane. Token check mirrors `test-price.ts`: SSM `/my4mlife/charge-on-approval/walkthrough-token`, timing-safe compare, expired/missing/SSM error → not valid.
✓ DONE WHEN: the new test file runs and fails only because the module is missing

### [P1] IMPL: per-lane switch + walkthrough token  [sequential after TEST above]
model: sonnet
Implement `approval-flow.ts`. Add `infra/scripts/walkthrough-token.sh` (`--create [--days N]` prints the walkthrough URL only; `--revoke`), copying `push-patch-test-token.sh`. Do not run the script.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-checkout test` exits 0 and `bash -n infra/scripts/walkthrough-token.sh` exits 0

### [P1] Fix "and you approve it" email line  [parallel]
model: haiku
In `lambdas/email-sender/src/templates.ts` (~line 31) remove ", and you approve it" so the line reads that the card is charged only after a physician reviews the case and writes the script. Update any test asserting the old text.
✓ DONE WHEN: `grep -c "and you approve it" lambdas/email-sender/src/templates.ts` prints 0 and the package tests pass

### [P2] TEST: setup-mode checkout params  [sequential after P1]
model: sonnet
In `session-params.test.ts` add cases for `buildApprovalSessionParams(quote, input)`: `mode:'setup'`; no `line_items`, `discounts`, `allow_promotion_codes`; metadata has `kind:'approval-order'`, `paymentFlow:'charge-on-approval'` and the quote fields; `custom_text.submit` states the exact dollar amount and "charged only if the physician approves"; shipping and phone collection set only as the P1 findings allow; success/cancel URLs point to the walkthrough prefix when mode is test via walkthrough. Existing pay-first cases unchanged.
✓ DONE WHEN: the new cases fail and all old cases pass

### [P2] IMPL: setup-mode checkout params  [sequential after TEST above]
model: sonnet
Implement `buildApprovalSessionParams` in `session-params.ts`. If P1 findings say setup mode cannot collect shipping, read shipping from the intake form instead (Push Patch form gains an address block behind the switch; GLP-1 intake already collects it) and note it in the findings file.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-checkout test` exits 0

### [P2] TEST+IMPL: intake chooses the flow  [sequential after P1]
model: sonnet
TEST first in `push-patch-intake/src/pre-intake.test.ts` + `glp1.test.ts`: with the lane switched on (or a valid walkthrough token), pre-intake builds a quote and a setup-mode session in the resolved Stripe mode; with it off, today's params are byte-identical. Push Patch promo: new `promo-check.ts` validates a typed code via the Stripe API (active, not expired, applies to the sku) and feeds the quote; invalid code → 400 with a plain message. IMPL to pass. Keep `pre-intake.ts` and `pre-intake-glp1.ts` under 100 lines each.
✓ DONE WHEN: `pnpm -C lambdas/push-patch-intake test` exits 0

### [P2] TEST+IMPL: webhook tells "card saved" from "paid"  [sequential after P1]
model: sonnet
TEST first in `order-handler-core/src/process-event.test.ts`: a `checkout.session.completed` for a setup-mode session with `kind:'approval-order'` writes NO Orders row, adds NO LTV, records NO promo use, sends NO order-received email, and calls finalize; a replay is a no-op; an `invoice.paid` with `metadata.kind:'approval-charge'` is ignored by the refill handler; pay-first sessions behave exactly as today. IMPL in `process-event.ts`.
✓ DONE WHEN: `pnpm -C lambdas/_shared/order-handler-core test` exits 0

### [P2] TEST+IMPL: finalize accepts a saved-card session  [sequential after P1]
model: sonnet
TEST first in `push-patch-intake/src/finalize.test.ts`: a setup-mode session with a saved payment method moves the pending form to the physician queue and stores on the encounter: `paymentFlow:'charge-on-approval'`, `chargeStatus:'awaiting-approval'`, `stripeMode`, `stripeCustomerId`, `paymentMethodId`, and the quote. Consent keys switch to `consent-telehealth-push-patch-v2` / `consent-telehealth-glp1-v2` (record.ts) for this flow only. A paid pay-first session behaves as today. IMPL: add `savedCardSession()` beside `paidSession()` in `http.ts`.
✓ DONE WHEN: `pnpm -C lambdas/push-patch-intake test` exits 0

### [P2] TEST+IMPL: test-mode emails go only to TJ  [sequential after P1]
model: sonnet
TEST first: when the encounter's `stripeMode` is `test`, the physician review email (`provider-email.ts`, `provider-email-glp1.ts`) goes to TJ's address (new SSM param `/my4mlife/provider/test-email`, never the real physician), subject prefixed `[TEST]`; the Genesis order and the GLP-1 "ACTION NEEDED" email go to TJ only, prefixed `[TEST]`. Live mode unchanged. IMPL to pass.
✓ DONE WHEN: `pnpm -C lambdas/push-patch-intake test` and `pnpm -C lambdas/_shared/push-patch-decision-core test` exit 0

### [P3] TEST: chargeApprovedOrder  [sequential after P2]
model: sonnet
New `lambdas/_shared/push-patch-decision-core/src/charge.test.ts` (mocked Stripe + DynamoDB). Assert: claims `chargeStatus` awaiting-approval|failed → charging with a conditional update (second caller gets `already`); one-time → invoice on the saved PM with the quote's promo, paid → `{kind:'paid', amountCents, invoiceId}`; invoice total above the quote → invoice voided, nothing charged; promo rejected at charge → quoted amount charged as a plain line, flagged `promoHonored`; GLP-1 auto-ship → subscription on the quote's price id; card_declined and authentication_required → `{kind:'failed', reason}` and chargeStatus failed; every Stripe create carries idempotency key `approval:<encounterId>:<attempt>`; the Stripe client uses the encounter's `stripeMode`.
✓ DONE WHEN: the test file runs and fails only because `charge.ts` is missing

### [P3] IMPL: chargeApprovedOrder  [sequential after TEST above]
model: sonnet
Implement `charge.ts` per the P1 findings; export from the package index.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-decision-core test` exits 0

### [P3] TEST+IMPL: record the sale at charge time  [sequential after P2]
model: sonnet
TEST first: new `order-handler-core/src/record-sale.test.ts`. `recordSale(chargeResult, encounter)` writes the Orders row keyed by invoice id (conditional, replay-safe), adds LTV once, records promo use and partner credit (HERITAGE $200 only from a cleared charge), and sends the order-received email with the amount. IMPL by extracting the existing helpers from `process-event.ts` (no behaviour change for pay-first; its tests stay green).
✓ DONE WHEN: `pnpm -C lambdas/_shared/order-handler-core test` exits 0

### [P3] TEST+IMPL: admin charge button refuses direct-buy encounters  [sequential after P2]
model: haiku
TEST first in `lambdas/charge-on-approval/src/handler.test.ts`: an encounter with `paymentFlow:'charge-on-approval'` returns 409 and makes no Stripe call. IMPL: one guard in `handler.ts`.
✓ DONE WHEN: `pnpm -C lambdas/charge-on-approval test` exits 0

### [P4] TEST: approve and decline under the new flow  [sequential after P3]
model: sonnet
In `decide.test.ts`: new-flow approve → claim, `chargeApprovedOrder`; paid → `recordSale`, then existing fulfil (Genesis order / TJ GLP-1 order email, welcome, refill grant), approval email with the amount; failed → NO fulfil, NO genesisOrderSentAt, card-failed email with the update link, approval stays on file. New-flow decline → `declined`, NO refundStatus, NO Stripe call, "nothing was charged" email. Legacy encounters (no paymentFlow): approve and decline exactly as today, including refundStatus pending. Both doors (push-patch-decision, push-patch-decide-admin) covered through `decide()`.
✓ DONE WHEN: new cases fail, all existing cases pass

### [P4] IMPL: approve and decline under the new flow  [sequential after TEST above]
model: sonnet
Implement in `decide.ts` (move the new-flow branch into `decide-new-flow.ts` if decide.ts grows past ~130 lines). Give both decision Lambdas' deploy scripts Secrets Manager read on `all-stripe-keys` if missing. Do not run any deploy script.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-decision-core test`, `pnpm -C lambdas/push-patch-decision test`, `pnpm -C lambdas/push-patch-decide-admin test` all exit 0

### [P4] TEST+IMPL: customer emails for the new flow  [sequential after P3]
model: sonnet
TEST first in `emails.test.ts`: five emails (approved and charged with amount; declined, nothing charged; card failed with secure link; reminder day 1/day 3; closed on day 7, nothing charged, reply to restart). Each: "Dr. TJ" only, "GLP-3 · Reta" never the drug name, no discounts, no "coming soon", plain words; Push Patch carries no identity tagline, matching today's emails. IMPL in `emails.ts`, reusing strings from `website/src/data/paymentCopy.ts` where they exist.
✓ DONE WHEN: `pnpm -C lambdas/_shared/push-patch-decision-core test` exits 0

### [P5] TEST+IMPL: update-card Lambda  [sequential after P4]
model: sonnet
New `lambdas/card-update/` (esbuild, under 100 lines, + `infra/deploy.sh`, not run). TEST first: GET with an HMAC-signed, encounter-bound, 8-day token → 302 to a setup-mode Checkout for the existing Stripe customer (`kind:'card-update'`); bad/expired token or chargeStatus not failed → plain error page. Then in `process-event.ts`: completed `kind:'card-update'` session → set the new default PM and call `chargeApprovedOrder` (paid → recordSale + fulfil). Replay-safe.
✓ DONE WHEN: `pnpm -C lambdas/card-update test` and `pnpm -C lambdas/_shared/order-handler-core test` exit 0

### [P5] TEST+IMPL: card-fail reminders and day-7 close  [sequential after P4]
model: sonnet
TEST first: new `lambdas/push-patch-reminder/src/card-fail.test.ts`. Daily run over encounters with chargeStatus failed: day 1 and day 3 send one reminder each (stamped, never twice); day 7 sets chargeStatus closed and sends the closed email; paid/closed encounters are skipped. IMPL `card-fail.ts`, called from the existing handler.
✓ DONE WHEN: `pnpm -C lambdas/push-patch-reminder test` exits 0

### [P5] Thank-you pages + walkthrough copies of the pages  [sequential after P4]
model: sonnet
Behind `CHARGE_ON_APPROVAL`: `go/glp-1/thank-you.astro` and `go/push-patch/thank-you.astro` show "Card saved. You're charged only if the physician approves." for setup-mode sessions; Push Patch page gains the code box (P2). Add `website/scripts/build-walkthrough.sh`: builds with `PUBLIC_CHARGE_ON_APPROVAL=1` into a hidden, noindex prefix with only the two /go pages, their thank-you pages and refund-policy. Add `website/deploy-walkthrough.sh` (uploads that prefix only; not run).
✓ DONE WHEN: `pnpm -C website build` exits 0 with the switch off and `bash website/scripts/build-walkthrough.sh` exits 0 with the new wording in its output HTML

### [P5] Draft chat FAQ answers for the switch  [parallel]
model: haiku
In `docs/plan/ai-front-door-faq-2026-09-29.md`, add a "At the switch" draft under #17, #27, #28, #29 using the brief's draft line. Do not rebuild the index or deploy.
✓ DONE WHEN: the four entries each contain an "At the switch" draft

### [P6] Full test-mode rehearsal  [sequential after P5] [no-delegate: needs TJ's deploy OK and a browser session]
model: opus
Ask TJ for OK to deploy with every lane switch OFF (real visitors unchanged) plus the hidden walkthrough pages. Then deploy via scripts in this order: decision-core consumers (push-patch-decision, push-patch-decide-admin), order-handler + stripe-events-retry, push-patch-reminder, card-update, charge-on-approval, push-patch-intake LAST, website walkthrough copy. Create a walkthrough token. Run in the browser with Stripe test cards: GLP-1 one-time approve; GLP-1 auto-ship approve; Push Patch with REVIEW200 approve; decline (nothing charged); 4000000000000341 fail → update card → charged; double-click approve → one charge; Apple Pay / Google Pay save. Confirm live /go pages unchanged. Then send TJ the walkthrough link for his sister-in-law.
✓ DONE WHEN: every scenario above is recorded pass in `docs/plan/charge-on-approval-rehearsal.md`

### [REVIEW] Code review  [sequential — runs last]
model: opus
- [ ] `tsc --noEmit` passes in every changed package
- [ ] All changed packages' tests green
- [ ] No unused imports or dead code introduced
- [ ] No secrets, tokens or env values committed
- [ ] Every changed Lambda handler under 100 lines
- [ ] Commit message with summary and test plan; committed and pushed to `main` (no PR: project rule)
✓ DONE WHEN: all checklist items checked and the commit is on origin/main

## Not in this plan
- Going live. After the attorney's walkthrough and her wording changes: flip lanes one at a time (GLP-1 one-time, GLP-1 auto-ship, Push Patch), each on TJ's OK, wording switch + consent v2 + chat re-index in the same deploy.
- Step 0 (interim fix of the chat's wrong GLP-1/Push Patch answer): separate TJ call.
- Coordinator lanes and $249 live visits: unchanged.
