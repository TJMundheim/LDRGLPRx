# Partner channel: PEOs, brokers and consultants

Owner: partner manager. No engineer or deploy is needed to add a client company. A PEO (or broker) brings many client companies. Each client is its own company with its own code and its own group totals.

## What a partner gets
- The free 90-day pilot for any client; every employee can join, spouses and partners free.
- Co-brand: the partner's logo beside ours, on the kit and cards.
- A one-page overview to hand to clients: `/work-one-pager` (printable). Partner pages: `/work/partners`, `/work/partners/peo`, `/work/partners/brokers`.
- A partner-level company board: companies under one partner can be ranked against each other in the challenge, without names or individual numbers.

## Add a PEO
**Self-serve is the default.** The PEO opens `https://www.my4mlife.com/work/partners/peo/start`, enters its name, contact and (optionally) a logo link, and gets a PEO link at once: `https://www.my4mlife.com/work/start?peo=<peoId>`. It hands that one link to every client company; each client signs up in about a minute and is tagged to the PEO automatically (same `peoId`). The PEO record is a registry item whose code is its own `peoId`. Nothing to run; an internal notification tells us each new PEO and client. Logo: the link the PEO gives is stored as `logoUrl`; for printed cards and kits, still collect a vector or high-resolution file and written permission. The manual steps below (`work-org.mjs`) are the **fallback**.

### Manual fallback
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
A PEO gets one monthly rollup across all its clients, group totals only (see the PEO rollup section in monthly-hr-report.md).
1. Ask the PEO who should receive it. Put that address on a client record: `--peo-report-email ops@acmepeo.com` at create, or a one-time update of `peoReportEmail` and `peoReportsEnabled` (true) on any WorkOrg item with the partner's `peoId`.
2. The email lists each client by name only with 10 or more people enrolled; smaller clients are combined into one line if the combined group is 10 or more, otherwise left out. Never send the partner anything from a group under 10.
3. Preview before the first send: `node infra/scripts/work-hr-report.mjs --peo acme-peo --live --out ./work-hr-reports`.
4. Each client's own HR report still goes to that client only. The partner never receives it.
Week-12 completion is not in the report yet (no data source); it appears automatically once one is added.

## Rules
- A partner never sees employee-level data. Same privacy promise as for any employer.
- The partner does not choose or see reward recipients.
- Partner commission or revenue share is not defined in the repo. Do not state terms in writing; send the question to the program owner.
