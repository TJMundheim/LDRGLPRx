# Partner channel: PEOs, brokers and consultants

Owner: partner manager. No engineer or deploy is needed to add a client company. A PEO (or broker) brings many client companies. Each client is its own company with its own code and its own group totals.

## What a partner gets
- The free 90-day pilot for any client; every employee can join, spouses and partners free.
- Co-brand: the partner's logo beside ours, on the kit and cards.
- A one-page overview to hand to clients: `/work-one-pager` (printable). Partner pages: `/work/partners`, `/work/partners/peo`, `/work/partners/brokers`.
- A partner-level company board: companies under one partner can be ranked against each other in the challenge, without names or individual numbers.

## Add a PEO
1. Agree the pilot in writing. Pick a short partner id, lowercase letters, digits and hyphens. Example: `acme-peo`.
2. Get the logo (vector or high-resolution PNG) and written permission to use it.
3. Log the partner in the pipeline tracker (`docs/launch/at-work-b2b/pipeline-tracker.csv`).
4. Pick the first client company and follow onboard-a-company.md. In step 3, pass the partner id with `--peo`:
   `node infra/scripts/work-org.mjs create --code acmebakery --company "Acme Bakery" --peo acme-peo --apply` (run it without `--apply` first to preview).
   Every client of the same PEO uses the same `peoId`. Company codes stay unique per company.
5. No deploy. The company is live in about 5 minutes. For a PEO with many clients, repeat the command per client; `node infra/scripts/work-org.mjs list` shows the registry.

## Add the next client company
Repeat onboard-a-company.md with the same `peoId`. The partner can introduce clients by sharing the client's own join link; each employee is tagged to one company only.

## How the company board works
- `lambdas/work-challenge-board` (GET `/api/work/challenge-board`) ranks companies that share a `peoId` on step counts for a date window.
- A company needs at least 5 people on its team to show. Smaller companies show a status, never numbers.
- The board shows company names and ranks only. No person ever appears.
- The monthly HR report includes the company's rank when it is shown.

## Partner reporting
Not built yet: a partner-wide report across all clients. For now, send each client's HR report to that client only, and give the partner a hand-built list of numbers: clients launched, registration rates and nothing about individuals. Never send the partner anything from a company under 10.

## Rules
- A partner never sees employee-level data. Same privacy promise as for any employer.
- The partner does not choose or see reward recipients.
- Partner commission or revenue share is not defined in the repo. Do not state terms in writing; send the question to the program owner.
