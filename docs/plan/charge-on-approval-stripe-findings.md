# Charge-on-approval: Stripe TEST-mode findings (2026-12-03)

Test mode only, API version 2025-02-24.acacia, `all-stripe-keys` test secret. Script was in the scratchpad (not the repo). Nothing deployed or committed. Test prices used: push-patch-nad-ghk `price_1UWKRSBSbDAyoIVypg1TPI0x` ($700), GLP-1 sema 28-day `price_1Uf54WBSbDAyoIVyiHBbRNum` ($375, interval day x28).

## 1. Checkout `mode:'setup'` params: PARTIAL (2 of the fields are rejected)
`currency:'usd'` is REQUIRED in setup mode (missing -> `parameter_missing`, "Missing required param: currency.").
- `shipping_address_collection {allowed_countries:['US']}`: YES
- `phone_number_collection {enabled:true}`: NO. `invalid_request_error`: "You can only enable phone number collection in payment and subscription mode."
- `custom_text.submit.message`: YES
- `consent_collection {promotions:'auto'}`: NO. "You cannot set `consent_collection.promotions` in `setup` mode." (not a dashboard-terms issue; it is never allowed in setup mode)
- `customer_creation:'always'`: YES (setup mode accepts it; session.customer is null until completion)
- `customer:<id>`: YES (session.customer set). `customer_email`: YES.
- `metadata`: YES
- Combined shipping + phone + custom_text + customer_creation + metadata fails only because of phone.
- Consequence: collect phone (and promo-marketing consent) on our own page BEFORE creating the session, or from the shipping step; pass it via metadata / customer.phone.
- Payment methods: with no `payment_method_types`, session lists `["card","klarna","link","cashapp","amazon_pay"]` (default config `pmc_1TYqkTBSbDAyoIVy3X1mOpcq`). `payment_method_types:['card']` is accepted (list becomes `["card"]`, config null). Recommend `['card']` so only reusable card (+ wallets on card) is saved; Klarna/Cash App/Amazon Pay would otherwise appear.

## 2. Wallets (Apple Pay / Google Pay) in setup-mode Checkout: PARTIAL (API-determinable parts only)
- Default payment method configuration: Apple Pay `on`, Google Pay `off` (display_preference). Card `on`, Link `on`.
- `paymentMethodDomains.list`: only `checkout.stripe.com` (apple_pay active, google_pay active). `my4mlife.com` is NOT registered. Not needed for Stripe-hosted Checkout (it uses checkout.stripe.com); only needed for embedded/Elements on our own domain.
- Google Pay `off` in the default config: turn on in dashboard (Settings > Payment methods) if wanted; Google Pay in Checkout generally also shows under card when enabled.
- Actual on-screen display of Apple Pay / Google Pay in a setup-mode session: verify in browser rehearsal. Note a wallet saves a card-type PM (device PAN) that can usually be reused off-session, but confirm in the rehearsal.

## 3. Off-session invoice with promotion code: YES
- Existing active test promo: `HERITAGE` ($50 off). Created a test coupon ($250 off, once) + promo code `COATEST<digits>` for the spike.
- Flow worked: customer + `pm_card_visa` attached and set as `invoice_settings.default_payment_method`; `invoiceItems.create({customer, price})`; `invoices.create({customer, collection_method:'charge_automatically', auto_advance:false, pending_invoice_items_behavior:'include', metadata:{kind:'approval-charge'}, discounts:[{promotion_code}]})` -> draft, subtotal 70000, discount 25000, total 45000.
- `finalizeInvoice` then `invoices.pay(id, {payment_method, off_session:true})` -> status `paid`, amount_paid 45000, discount 25000, metadata kind=approval-charge preserved. Idempotency keys used on every create/pay.

## 4. Subscription (GLP-1 28-day price) off-session: YES
- `subscriptions.create({customer, items:[{price}], default_payment_method, off_session:true, payment_behavior:'error_if_incomplete'})` -> subscription `active`, first invoice `paid`, 37500 total/paid. Price recurring: interval=day, interval_count=28. Cancelled afterwards (OK).

## 5. Failures: YES (all catchable, invoice stays open and is retryable)
- Card 4000000000000341 (`pm_card_chargeCustomerFail`): attaches fine. `invoices.pay` throws `StripeCardError`, code `card_declined`, decline_code `generic_decline`, "Your card was declined." Invoice left `open`, PaymentIntent `requires_payment_method`, attempt_count 1, last_payment_error.code `card_declined`. Paying the same invoice with a freshly attached `pm_card_visa` -> `paid` (70000). YES.
- `pm_card_chargeDeclined` (always-decline card): fails at ATTACH time (`StripeCardError card_declined`), so it can never be saved; in real Checkout setup mode this card is rejected at submit.
- Card 4000002760003184 (`pm_card_authenticationRequired`): attaches fine. `invoices.pay` with `off_session:true` throws `StripeCardError`, code `invoice_payment_intent_requires_action` ("The invoice payment requires additional action. Retrieve the invoice's PaymentIntent, then use client_secret and next_action..."), NOT `authentication_required`. Invoice left `open`, PaymentIntent `requires_action` (next_action `use_stripe_sdk`), attempt_count 0. Swapping to `pm_card_visa` and paying again -> `paid` (70000). YES.
- Handler should catch by `err.code`: `card_declined` and `invoice_payment_intent_requires_action` (also check `invoice.payment_intent.status`). Both leave the invoice open for retry/void. Test invoices were paid or voided in cleanup.

## 6. Invoice item with fixed `amount` (no price): YES
- `invoiceItems.create({customer, amount:12345, currency:'usd', description})` then invoice create -> total 12345. Test invoice voided. Works as the "honor the quoted price" fallback.

## Cleanup
No subscriptions left active; spike invoices paid or voided. Test customers, coupon `COATEST spike`, and promo `COATEST<digits>` left in test mode.
