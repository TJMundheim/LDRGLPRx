# Charge on approval: walkthrough deploy + rehearsal (NOT RUN — needs TJ's OK)

Built and reviewed 2026-12-03 (two independent reviews; all findings fixed). Plan: charge-on-approval-plan-2026-12-03.md. Contract: charge-on-approval-contract.md.

## What deploying for the walkthrough changes for real customers
Nothing visible. `CHARGE_ON_APPROVAL_LANES` stays unset (pay-first), the website switch stays off. Side effects that do ship:
- email-sender: the coordinator-lane intake email drops "and you approve it" (now accurate).
- robots.txt gains `Disallow: /walkthrough/`.
- Legacy webhook/finalize now pass the Stripe mode explicitly (same result in live).

## One-time setup (each is a write; TJ's OK)
1. SSM `/my4mlife/provider/test-email` = TJ's own address (test-mode physician + order emails go here).
2. Decide Google Pay: it is OFF in the Stripe payment-method settings (Apple Pay is on). Either TJ turns it on in the Stripe dashboard, or the walkthrough/new pages drop the Google Pay line.

## Deploy order (deploy scripts only)
1. `lambdas/card-update/infra/deploy.sh` → prints the Function URL = CARD_UPDATE_BASE_URL.
2. With `CARD_UPDATE_BASE_URL=<url>` exported: push-patch-decision, push-patch-decide-admin, order-handler, stripe-events-retry, push-patch-reminder (each `infra/deploy.sh`).
3. charge-on-approval (admin button guard), email-sender.
4. push-patch-intake LAST among Lambdas (lanes stay unset).
5. `website/deploy.sh` (robots.txt; live pages unchanged), then `website/deploy-walkthrough.sh`.
6. Confirm live /go/glp-1 and /go/push-patch unchanged; confirm `/walkthrough/go/glp-1` serves (CloudFront index mapping).
7. `infra/scripts/walkthrough-token.sh --create --days 7` → two private links.

## Rehearsal (Claude, Stripe test cards, before the attorney gets the link)
- GLP-1 one-time approve → charged, TJ [TEST] order email, approved-and-charged email.
- GLP-1 auto-ship approve → subscription on the 28-day price, one charge.
- Push Patch with REVIEW200 → $250 off charged; Genesis order goes to TJ only ("[TEST ORDER — DO NOT FILL]").
- Decline → nothing charged, "nothing was charged" email, no refund item.
- 4000000000000341 → card fails → update-card link → new 4242 card → charged, order goes out.
- 4000002760003184 (bank confirmation) → treated as card failure.
- Double-click Approve → one charge.
- Cancel at Stripe and come back → still in test mode.
- Apple Pay (and Google Pay if turned on) appear and can be charged later.
- Back-date `chargeFailedAt` on a test encounter → day 1, day 3 reminders, day 7 close voids the invoice.
- Setup-mode Checkout returns the shipping address (else finalize alerts "order form missing").
- Afterwards: cancel test subscriptions; revoke the token when the attorney is done.

## Known follow-ups (not blocking the walkthrough)
- Admin app cannot show the charge outcome (AppSync `PushPatchDecisionResult` has no `charge`/`message` field) and has no "retry charge" button for needs-review orders. Until then: needs-review / stuck orders alert TJ by email; recovery is by hand (look the order up in Stripe; Claude can run `chargeApprovedOrder` for that encounter on TJ's OK).
- Step 0: the site chat still says GLP-1 / Push Patch are charged after approval (wrong while pay-first). Drafts for the switch are in the FAQ file.
- Go-live per lane (GLP-1 one-time → GLP-1 auto-ship → Push Patch), each on TJ's OK, with the website switch, consent v2 and chat re-index in the same deploy.

## Rehearsal results 2026-12-03

Deployed 2026-12-03 (all Lambdas, lanes unset; website + /walkthrough/). card-update URL `https://rouzmrulveczxvrkrikbczre2i0phptb.lambda-url.us-east-2.on.aws/`. SSM `/my4mlife/provider/test-email` = TJ. Google Pay turned on (test + live default payment-method config). Walkthrough token created (7 days).

**Method.** Real endpoints for pre-intake, physician approve/decline, update-card link and the reminder job. Stripe's hosted page can't be completed without typing a card number (not allowed for Claude), so each session was completed locally by running the real intake hand-off (`submitIntake`, same args as `finalize.ts`) against a real test SetupIntent made with `pm_card_*` test tokens. Card-update completion ran the real `handleCardUpdate` the same way. Patient email: drtj@my4mlife.com. Contact 8eb82eae-4d0c-5d17-a359-f8fa06ae0662.

| # | Scenario | Result | Ids |
|---|---|---|---|
| 1 | Bogus `w` → 410 fail-closed | PASS | |
| 2 | Real `w` → test setup session: mode setup, `['card']`, shipping US, exact amount in submit text, kind approval-order, walkthrough true, q_* keys, success/cancel under /walkthrough/, `w` kept on cancel | PASS | cs_test_c07me… |
| 3 | Hosted page (read only): Apple Pay button, "$650.00 only if the physician approves" text | PASS (Google Pay not shown in the in-app browser, as expected) | cs_test_c0uIs… |
| 4 | GLP-1 one-time approve → one $375 invoice, paid, Orders row (mode test), dose + refills 8 saved, order email | PASS | in_1UifmlBSbDAyoIVyDN3vCM7M |
| 5 | Double approve (two simultaneous POSTs) → one charge, second "Already decided" | PASS | same |
| 6 | GLP-1 auto-ship approve → subscription on 28-day price, one $375 charge, refill handler ignores it | PASS | sub_1UifoVBSbDAyoIVyB4TkVjBj (cancelled) |
| 7 | Push Patch + promo approve → quoted amount charged, Genesis order TJ-only (`tjOnly` in test mode) | PASS, but see bug A ($650 charged via the promoHonored fallback) | in_1UifoZBSbDAyoIVy8TBwIxw5 |
| 8 | Decline → not-charged, declined, no invoice, no refund item | PASS | cus_VkA8zhddiSwbMz |
| 9 | pm_card_chargeCustomerFail → failed (card_declined), invoice left open | PASS | in_1UifojBSbDAyoIVyNaxcGwua |
| 10 | Update-card link → 302 to test setup session ("We'll charge $375.00…", success under /walkthrough/); new card → same invoice paid once, order out; replay → already | PASS | same invoice, attempt 2 |
| 11 | pm_card_authenticationRequired → failed (requires_action) | PASS | in_1UifouBSbDAyoIVyr40YpZs0 |
| 12 | Back-dated reminders: day 1, day 3, then day 7 close voids invoice, PI cancelled | PASS | same invoice, void |
| 13 | Webhooks: order-handler logs `[refill] approval-charge-ignored` for every approval charge | PASS | |

Cleanup: test subscription cancelled, all rehearsal Checkout sessions expired, no open test invoices, no pending intakes left (no abandoned-cart nudges).

**Emails to drtj@my4mlife.com:** about 26 (6 physician reviews, about 6 signed-consent copies, about 14 patient/order emails: approved ×4, order ×4, declined ×1, card failed ×2, day 1, day 3, closed). Email-sender doesn't log recipients, so these are counted from the code paths.

### Findings (not fixed: none blocked the rehearsal)
- **A. BUG: a typed promo code ignores Stripe restrictions and partner attribution-only codes.**
  - `push-patch-intake/src/promo-check.ts` doesn't check `restrictions.minimum_amount` or `metadata.clientDiscount === '0'`.
  - HERITAGE (live and test: $50 coupon, $999,999.99 minimum, clientDiscount 0, meant to never discount) is quoted at $650 instead of $700. Stripe then refuses the discount at charge time, and the honor-the-quote fallback charges $650. So a typed HERITAGE gives $50 off in the new flow.
  - The `?ref=` path is correct (it uses partner-ref.ts).
  - Fix before go-live: pass the list price into `checkPromo`, and return null when the minimum is above the list price or the code is a partner attribution-only code (`clientDiscount === '0'`). `first_time_transaction` isn't checked either.
  - Not live: checkPromo runs only in the new flow.
- **B. Stripe Checkout shows a "Bank — $5 back" option** (Link instant bank payments), even with `payment_method_types:['card']`. TJ decided no bank payments. Turn it off in Stripe (Settings › Payment methods › Link / bank), or confirm that a bank-funded method can be charged off-session, before the walkthrough.
  - RESOLVED 2026-12-03: TJ keeps it on (see brief, decision 5 amendment). Only off-switch is Link as a whole (10 of last 17 live payments). Prove in the walkthrough: choose "Bank" and approve → charged once.
- **C. REVIEW200 / NOEXCUSES don't exist in test mode**, only HERITAGE (which hits bug A). To try a real discount in the walkthrough, create a test-mode REVIEW200 (infra/scripts/push-patch-promo.mjs).
- **D. Test-mode sales update the Contact record** (amountUSD/LTV, stage customer, lastPurchaseAt). Orders rows carry `mode:'test'`, but the Contact doesn't. The rehearsal added test LTV to TJ's own contact, and the walkthrough will mark the attorney's contact as a customer.
- E. The auto-ship checkout text says "$375.00" but not "every 28 days". The physician confirm page doesn't say the card will be charged on approval. (Copy only.)
- F. The reminder job's returned summary omits card-fail counts (cosmetic; the stamps are correct).

### TJ checks by hand
- One real hosted checkout on the walkthrough link with card 4242 4242 4242 4242 (any future date, any CVC, any ZIP). This covers the one step the rehearsal skipped: Stripe completing the session, then order-handler → finalize, and the shipping address coming back.
- Apple Pay on his iPhone (Safari) and Google Pay on Android/Chrome: confirm the buttons appear on the walkthrough Checkout page.

### 2026-12-05: test order got the "while you wait" email (FIXED + DEPLOYED)
- The rehearsal's Push Patch order (approved 2026-12-03 19:37Z) got the 48-hour "Your Push Patch set is being prepared" email at 2026-12-05 19:38Z, sent to TJ ("Hi Rehearsal"). Only that one test order existed; it is stamped, so it can't send again.
- Cause: push-patch-reminder `waiting.ts` skipped only `testOrder`; new-flow test orders carry `stripeMode: 'test'` / `walkthrough: true`.
- Fix (TJ "Yes, fix and deploy"): the scan and the eligibility check now also skip `stripeMode = 'test'` and `walkthrough = true`; 2 tests added (128/128). Deployed 2026-12-05 via lambdas/push-patch-reminder/infra/deploy.sh, settings unchanged.
- Walkthrough testers (attorney, sister-in-law) will no longer get a "ships soon" email for a test order.
