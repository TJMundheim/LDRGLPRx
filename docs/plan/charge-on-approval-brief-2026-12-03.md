# Brief: "Card saved now, charged only when the physician approves" for every physician-approved product

Written 2026-12-03 for the next session. This is a brief, not a plan. Nothing here is built.

**Next session:** (1) get TJ's decisions in section 2, (2) run `/plan` (TDD, atomic tasks, subagents), (3) show TJ the plan, (4) build in Stripe test mode, (5) deploy only on TJ's OK. `main` only, no worktrees, deploy scripts only.

## 1. Goal

One payment rule for every product that needs a physician's approval. The customer saves a card at checkout, sees the exact amount, and is charged only after the physician approves. If the physician says no, nothing is charged and no refund is needed.

TJ, 2026-12-03: it "does need to be consistent across all products that require a doctor's approval." He first leaned toward collect-then-refund, then asked whether charge on approval would make people more comfortable. Claude recommended charge on approval.

**Status (updated 2026-12-03, later the same day):** TJ answered decisions 2, 3 and 7 and said to go ahead with the consent and refund wording, so the rule is treated as decided. Confirm it in one line with TJ before building.

**TJ's answers, 2026-12-03:**
- Decision 2: an async physician review that ends in "no" costs My4MLife nothing.
- Decision 3: $249 live visits stay paid at booking.
- Decision 7: the attorney (TJ's sister-in-law) will walk the flow as a patient and report changes. She needs a working test-mode flow to do that.
- Decision 4 (TJ, 2026-12-03, next session): 7 days. Update-card link at once, reminders on days 1 and 3, close on day 7 with a "nothing was charged, reply to restart" email.
- Decision 5 (TJ, 2026-12-03): cards + Apple Pay + Google Pay, no bank payments. Prove each wallet in test mode; any that fails comes off the page.
  - AMENDED (TJ, 2026-12-03, 'Keep it on'): Stripe Link's "Bank — $5 back" option (Instant Bank Payments) STAYS. It is not ACH: confirms instantly, settles like a card, Stripe guarantees settlement against bank returns (only customer disputes debit, as with cards), supports off-session charges, and Stripe funds the cash back. It can't be removed without turning Link off entirely, and Link carried 10 of the last 17 live payments. Today's live checkout already shows it under "More". Still to prove: a saved Link bank charged on approval (walkthrough: pick "Bank").
- Decision 6 (TJ, 2026-12-03): no second "yes". Charge automatically on approval, never more than the amount shown. Remove "and you approve it" from `lambdas/email-sender/src/templates.ts:31`.
- Rule 1 confirmed by TJ's go-ahead ("I've decided"). All seven decisions are now answered.

**Wording is already written (2026-12-03) behind an off switch:** `CHARGE_ON_APPROVAL` in `website/src/lib/siteMode.ts`, with every string in `website/src/data/paymentCopy.ts`. Off = today's pay-first wording, unchanged. Preview: build or dev with `PUBLIC_CHARGE_ON_APPROVAL=1`. Turn the switch on in the same deploy as the new payment flow, never before. When it goes on, the Lambdas must also store new consent keys (`consent-telehealth-push-patch-v2`, `consent-telehealth-glp1-v2` in `lambdas/push-patch-intake/src/record.ts`), because the consent text changes. The thank-you pages' status logic (the "bank still confirming" state, the legacy paid form) and the emails are not reworded yet: they change with the flow.

## 2. Decisions needed from TJ before building

1. Lock the rule: charge on approval for all physician-approved products? (Recommended: yes.)
2. Does a physician review cost My4MLife money when the answer is no? If so, declines are no longer covered by a collected payment. Is that acceptable?
3. $249 live visits (testosterone, menopause/HRT): these pay for clinician time. Recommended: keep them separate, with their own plain rule. Which: paid at booking, or after the visit?
4. If the card fails after approval: how long to hold the approval open? (Recommended: update-card link, reminders on days 1 and 3, close on day 7.)
5. Cards only at first, or also Apple Pay, Google Pay and bank payments? Today's pages advertise Apple Pay and Google Pay. Both must be proven with saved-card checkout before that line stays.
6. Is a second customer "yes" needed at charge time? One existing email says the card is charged only after the physician writes the script "and you approve it" (`lambdas/email-sender/src/templates.ts:31`). Recommended: no second step, because the customer agreed to the exact amount at checkout. Then fix that email.
7. Attorney review of the consent, auto-ship and refund wording before go-live.

## 3. How each product charges today

| Product | Today | Change |
|---|---|---|
| Push Patch (/go/push-patch) | Paid at checkout, refund within 10 business days if declined | Yes |
| GLP-1 (/go/glp-1, $375) | Paid at checkout, same refund; optional 28-day auto-ship starts at checkout | Yes |
| Gut-Brain Rx / Biome NS Rx ($125) and other coordinator lanes | Card saved on the consent-sign page; an admin charges it after approval | Already follows the rule. Keep it. |
| $249 live visits | Not traced for this brief | Decision 3 |
| Refills under an existing approval | Auto: paid invoices. On demand: pay at checkout | Keep: the physician has already approved |
| Supplements, books | Pay at checkout | No: no physician approval |

**Two systems are running.** The coordinator lanes already charge on approval. The two direct-buy pages do not. The job is to bring the direct-buy pages over.

**The older questionnaire pages** under `website/src/pages/rx/*/questionnaire.astro` (all seven) redirect to /consult while `COORDINATOR_MODE` is true. Six contain card wording. Visitors do not normally see them, so they are not the live conflict. Check them before COORDINATOR_MODE is ever turned off.

## 4. Step 0: fix the site chat's wrong answer (needs TJ's OK)

`docs/plan/ai-front-door-faq-2026-09-29.md` #27, #28 and #29 say, without naming a product, that the card is saved and charged only after approval. That is wrong for GLP-1 and Push Patch today. #19 (Gut-Brain Rx) is fine. #17 calls the GLP-1 visit free; check it against /go/glp-1 too.

Interim fix: say GLP-1 and Push Patch are paid at checkout and refunded in full within 10 business days if not cleared. Then, in `lambdas/front-door-chat`: `pnpm run build-index`, `infra/deploy.sh`, and the golden test:

```bash
CHAT_URL=https://v9svm8ds74.execute-api.us-east-2.amazonaws.com/api/chat PACE_MS=5000 node eval/run-golden.mjs
```

Change it again at the switch. If the switch is only days away, TJ may skip the interim fix.

## 5. Rules for the new flow

1. **Nothing is ordered until the charge clears.** No Genesis order, no "ACTION NEEDED" email to TJ, no `genesisOrderSentAt` stamp, no shipping or welcome email.
2. Show the exact amount at checkout. Never charge more than that amount.
3. Email the customer when approved and charged, with the amount.
4. If declined: no charge, and an email that says so plainly.
5. If the card fails: a secure update-card link and no order. The physician's approval stays on file. Bank "confirm it's you" requests count as card failures.
6. Save the card (Stripe SetupIntent). Do not place a hold: holds can look like charges and generally expire in about 5 to 7 days.
7. Auto-ship starts at approval, never before. Price, timing and cancel steps sit beside the button.
8. Orders, approvals and auto-ships already in progress finish under the old rule. The code must support both at once.
9. Every charge is safe to retry. Two clicks, two admins or a Stripe retry must never charge twice.
10. No "$0 due today" headline with a charge that follows at once. That is the pattern alleged in FTC v. Hims (section 10).

## 6. Code map

**Checkout (pay first today)**
- `lambdas/create-checkout-session`, `lambdas/push-patch-intake`
- `lambdas/_shared/push-patch-checkout/src/session-params.ts`: `buildPushPatchSessionParams` (mode `payment`), `buildLaneSessionParams` (GLP-1: `payment` or `subscription`)
- `lanes.ts`, `glp1-prices.json`, `push-patch-prices.json`, `rx-refill-prices.json`, `test-price.ts` ($2 test price, forces payment mode), `screening.ts` in the same package
- Session metadata carries contactId, intakeId, skuIds, lane, autoShip, screening answers, partnerRef, test_price and isDemo

**After checkout**
- `lambdas/_shared/order-handler-core/src/process-event.ts`: fulfils only `checkout.session.completed` and `checkout.session.async_payment_succeeded`
- `lambdas/push-patch-intake/src/finalize.ts`: moves the pending health form to the physician queue. **It requires `paidSession()`, so a saved-card session throws here today.**
- `order-handler-core/src/push-patch-refill.ts` (`invoice.paid`, `invoice.payment_failed`), `promo.ts`, `order-received-email.ts`
- Webhook Lambdas: `order-handler`, `stripe-events-retry`

**Physician decision (two doors; both need the change)**
- `lambdas/push-patch-decision` (physician's email link; GLP-1 dose picker in `glp1.ts`)
- `lambdas/push-patch-decide-admin` (admin app)
- Both use `lambdas/_shared/push-patch-decision-core/src/`: `decide.ts` (approve = `script-written`; decline = `refundStatus: 'pending'`), `fulfill.ts` (sends the order), `emails.ts`, `refill-auth.ts`

**Refunds, refills, reminders**
- `refund-encounter-admin`, `_shared/encounter-refund`, `push-patch-refill`, `push-patch-reminder` (`refund.ts`, `abandoned.ts`, `refill-reminders.ts`)

**Already built for charge on approval: reuse these first**
- `lambdas/consent-sign/src/` (`card.ts`, `cardFlow.ts`, `stripeSetup.ts`, `store.ts`): saves the card and writes `cardOnFile` on the patient record
- `lambdas/charge-on-approval/src/handler.ts`: admin-only; charges the saved card; idempotency key; handles failed cards
- Admin button: `apps/clientportal/src/lib/components/admin/PatientsAdmin.svelte` (~line 962) through `chargeEncounterAdmin` in `operations.ts` (~line 600)
- `lambdas/create-setup-intent`: live mode only, card only

## 7. Gaps and traps

- **Webhook:** a `setup`-mode checkout also completes with `checkout.session.completed`. Today's code treats that event as paid. It must tell "card saved" from "paid" or it could log a sale that never happened.
- **Sales tracking:** order emails, partner credit, promo counts and analytics currently key off checkout. They must move to the moment of charge.
- **Promo codes:** confirm in Stripe's docs, but expect setup mode not to take `discounts`, `allow_promotion_codes` or line items. Affected: REVIEW200, NOEXCUSES, the pull-up 50% codes, partner codes. The code must be checked at checkout, its final price saved, and the use counted at charge. Decide what happens if a code expires in between (recommended: honor the price shown).
- **Partner payouts:** HERITAGE earns $200 per order with no client discount. Credit must come from a cleared charge, never from a saved card.
- **Shipping address and phone:** both come from Checkout today. Confirm they can still be collected in setup mode.
- **`charge-on-approval` limits:** subscriptions are month/year only (GLP-1 is 28 days, Push Patch 6 weeks); it makes new prices instead of using the existing price ids; no promo or partner handling; it marks the encounter `fulfilled` at once, which would skip the Genesis order step. Extend it with care or share its charge function. Do not just call it as is.
- **Who triggers the charge:** the physician's click on Approve should charge automatically. The Lambda behind that email link will need Stripe access.
- **Admin refund** stays for mistakes and old orders. New declines must not create a `refundStatus: 'pending'` item.
- **Lambda size:** each stays under 100 lines and thin. Shared logic goes in `_shared`.
- **Two-charge risk:** `charge-on-approval` and the new automatic charge could both hit one encounter. The admin button must refuse a direct-buy encounter that is already charged.

**One option for the planner to weigh:** Checkout in `setup` mode plus a saved "order quote" (sku, price id, promo, partner, amount, auto-ship), then one shared `chargeApprovedOrder()` called by both decision doors.

## 8. Customer wording to change at the switch, not before

- `website/src/components/glp1/Glp1Landing.astro`: ~47, 57, 69, 108, 156 (telehealth consent), 165, 268
- `website/src/components/push-patch/PushPatchLanding.astro`: ~413, 414, 475–476, 545
- `website/src/pages/go/glp-1/thank-you.astro` and `go/push-patch/thank-you.astro`: "Payment received", refund lines
- Emails: `push-patch-decision-core/src/emails.ts`, `order-received-email.ts`, `push-patch-reminder/src/email.ts` and `refund-email.ts`, `email-sender/src/templates.ts:31`
- `website/src/pages/refund-policy.astro`: add a plain "if the physician says no" line
- `lambdas/_shared/legal-consents` (not read for this brief; attorney reviews any change)
- Chat FAQ (section 4), then re-index
- Partner pages and /pullup: check for pay-first wording

Draft line: "Your card is saved today and charged only if the physician approves your order. If not, you pay nothing."

Copy rules: "GLP-3 · Reta", never the drug name. "Dr. TJ" only. No advertised discounts. No "coming soon".

## 9. Test and rollout

1. Write tests first: approve and charge; decline with no charge; card fails then is updated; double click; Stripe event replay; promo; partner code; GLP-1 with and without auto-ship; old paid order approved or declined after the switch.
2. Run all of it in Stripe test mode, from checkout to the order email. Send test emails only to TJ's own addresses, on TJ's OK.
3. Put the new flow behind one on/off switch, per product, with an instant way back to pay-first.
4. Suggested order: GLP-1 one-time, GLP-1 auto-ship, then Push Patch (it has the promo and partner codes). Each step needs TJ's OK. Wording and code switch together.
5. Record checkout starts, completions, declines and failed cards before the switch and for 30 days after.

**Done when:** every direct-buy physician-approved product charges only on approval; no order can go out unpaid; no page, email or chat answer promises something else; old orders finish correctly; all tests pass; TJ has approved go-live.

## 10. What the big companies do (checked 2026-12-03)

- **MEDVi** (policy page read): pays at checkout, all sales final. A medical disqualification refunds only the unused part, minus services rendered.
- **Ro** (pricing page read): $39 membership first, refunded if not eligible. Medicine is a separate charge.
- **Hims** (search summary only; the page now returns 404): membership first, medicine reportedly charged only if prescribed.
- **FTC v. Hims** (filed July 29, 2026; five states joined Nov 10): alleges "Due Now – $0" followed by an immediate charge. Unproven. The complaint itself was not read.
- **Visa** reportedly put Hims in a dispute monitoring program with an $8 surcharge per dispute (Medical Daily, citing Bloomberg).

Why charge on approval won: one promise across the company, more comfort for the buyer, no refund wait or lost processing fees on declines, and half the machinery already exists. The cost: some cards will fail at approval, and cash arrives later.
