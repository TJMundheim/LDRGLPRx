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
