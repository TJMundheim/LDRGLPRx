# Charge on approval: shared contract (for every build task)

Plan: docs/plan/charge-on-approval-plan-2026-12-03.md. Stripe facts: docs/plan/charge-on-approval-stripe-findings.md.
All code must agree with this file. If a task needs to change it, report back instead of changing it.

## Setup-mode Checkout session (new flow)
- `mode:'setup'`, `currency:'usd'`, `payment_method_types:['card']` (Apple Pay / Google Pay appear as card wallets), `customer_creation:'always'` (or `customer` if known), `customer_email` if known.
- `shipping_address_collection:{allowed_countries:['US']}` (allowed in setup mode).
- NOT allowed in setup mode: `phone_number_collection`, `consent_collection`, `line_items`, `discounts`, `allow_promotion_codes`, `payment_intent_data`. Phone and marketing consent come from our own form.
- `custom_text.submit.message`: the exact amount and that it is charged only if the physician approves (e.g. "Your card is saved today. You'll be charged $450.00 only if the physician approves your order. If not, you pay nothing.").
- Metadata (strings): today's keys (contactId, intakeId, skuIds, lane, autoShip, screening keys, firstName, phone, partnerRef, isDemo) PLUS `kind:'approval-order'`, `paymentFlow:'charge-on-approval'`, `marketingConsent:'true'|'false'`, `walkthrough:'true'` (only via walkthrough token), and the quote via `toQuoteMetadata()` (`q_*` keys).
- Walkthrough: success/cancel URLs get `/walkthrough` inserted after the host (https://my4mlife.com/walkthrough/go/...).

## Encounter fields written by finalize (new flow only)
`paymentFlow:'charge-on-approval'`, `chargeStatus:'awaiting-approval'`, `stripeMode:'test'|'live'`, `stripeCustomerId`, `paymentMethodId` (from the session's SetupIntent), `quote` (OrderQuote object), `walkthrough?: true`. Legacy encounters have no `paymentFlow` and behave exactly as today.

## chargeStatus lifecycle
`awaiting-approval` → (approve) `charging` → `paid` | `failed`. `failed` → (card updated) `charging` → … ; `failed` + 7 days → `closed`. Decline: chargeStatus stays `awaiting-approval`→ set `not-charged`; state `declined`; NO refundStatus.
Fields: `chargeAttempt` (number, starts 1), `chargeFailedAt`, `chargeFailReason`, `cardFailRemindedDay1At`, `cardFailRemindedDay3At`, `chargeClosedAt`, `chargedAt`, `chargeInvoiceId` / `chargeSubscriptionId`, `chargedCents`, `promoHonored?: true`.

## Charging (Stripe)
- One-time: invoice item (`price` = quote.priceId) + invoice with `discounts:[{promotion_code}]` when the quote has one, `metadata.kind:'approval-charge'`, `collection_method:'charge_automatically'`, `auto_advance:false`; finalize; `invoices.pay(id,{payment_method, off_session:true})`. If invoice total > quote.amountCents → void, charge nothing. If Stripe rejects the promo → plain invoice item with `amount: quote.amountCents` (honor the shown price), `promoHonored:true`.
- GLP-1 auto-ship: `subscriptions.create({customer, items:[{price: quote.priceId}], default_payment_method, off_session:true, payment_behavior:'error_if_incomplete', metadata:{kind:'approval-charge', ...}})`.
- Subscription metadata MUST also carry what the existing refill handler needs for renewals: `contactId`, `encounterId`, `skuIds`, `lane`, and for GLP-1 `fulfillment:'manual'` + `product` (match what `order-handler-core/src/push-patch-refill.ts` reads; check it). The approval-charge invoice and subscription both carry `kind:'approval-charge'`.
- Idempotency key on every create: `approval:<encounterId>:<chargeAttempt>:<step>`.
- Failure codes: `card_declined` (any decline_code), `invoice_payment_intent_requires_action` (bank wants the customer to confirm) → both = failed.
- Stripe client mode = encounter `stripeMode` (`getStripeClient({ modeOverride })`).
- Webhook `invoice.paid` / `invoice.payment_failed` with `metadata.kind:'approval-charge'` (or subscription metadata kind approval-charge) are IGNORED by the refill handler (the charge is recorded synchronously by the charger). Subscription RENEWALS (billing_reason subscription_cycle) of an approval-charge subscription are refills and follow today's GLP-1 auto-ship refill path.

## Test mode (walkthrough)
When `stripeMode === 'test'`: physician review email → SSM `/my4mlife/provider/test-email` (TJ), subject prefixed `[TEST] `; Genesis order and GLP-1 "ACTION NEEDED" order email → TJ only, `[TEST] `. Customer emails go to the customer's own address (the walkthrough patient).

## Implemented APIs (push-patch-decision-core)
- `chargeApprovedOrder({ contactId, encounterId })` → `paid | failed | already | overquote` (src/charge.ts). A non-Stripe error leaves `chargeStatus:'charging'`; the daily reminder job reconciles any encounter stuck in `charging` > 15 min by reading `chargeInvoiceId`/`chargeSubscriptionId` from Stripe (paid → paid + recordSale + fulfil; open/none → failed).
- `recordSale(...)` (src/record-sale.ts, in progress).
- Customer emails (src/emails.ts), all `(to, firstName, sku, extra)`-style, plain text + html like today's:
  `sendApprovedCharged(to, firstName, sku, amountCents, { autoShip, intervalDays })`,
  `sendDeclinedNothingCharged(to, firstName, sku)`,
  `sendCardFailed(to, firstName, sku, amountCents, updateUrl)`,
  `sendCardFailReminder(to, firstName, sku, amountCents, updateUrl, day: 1 | 3)`,
  `sendChargeClosed(to, firstName, sku)`.
- Update-card link: `buildCardUpdateUrl(contactId, encounterId, now)` (src/card-update-link.ts, HMAC with the same secret as refill-link.ts, expires 8 days) → `https://<card-update function URL>/?t=<token>`; base URL from env `CARD_UPDATE_BASE_URL`.
