# Monthly HR report

Owner: report owner. Engineer on duty does the deploy and enable steps. Each month the HR contact of every enabled company gets a group-only report. It never has a name, an email or an individual score.

## The 10-person rule
- The report is suppressed for a company with fewer than 10 enrolled people. No email is sent.
- Any group inside the report under 10 is hidden. Challenge numbers are hidden for teams under 5.
- These rules are in `infra/scripts/work-hr-report-core.mjs` (`minGroup = 10`). Do not lower the number. Tests: `node --test infra/scripts/work-hr-report.test.mjs`.

## What is in the report
Enrolled count and participation against headcount, the average MindSpan Score and its change since last month, score bands, the leading focus areas, daily-count participation, challenge rank (when shown), and rewards earned and delivered as two numbers. Source for the numbers: Users table (orgCode, score, intake answers; no personal fields are fetched) and the WorkRewards counts.

## PEO rollup (one report across all of a PEO's clients)
A PEO that rolls the program out to many client companies gets ONE monthly email in addition to each client's own report. Same run, same switches: it is sent only when `SEND_ENABLED=true`, otherwise it is a dry run that writes `peo-<peoId>-<month>.html`. The schedule stays disabled until the program owner says go. The send is marked once per PEO and month (SentLog key `work-hr-report#peo:<peoId>#<month>`).
- Who gets it: set `peoReportEmail` and `peoReportsEnabled` (exactly true) on a WorkOrg item that has that `peoId`. At create time: `node infra/scripts/work-org.mjs create --code acme --company "Acme Co" --peo acme-peo --peo-report-email ops@acmepeo.com --apply`. If several clients carry a contact, the first valid one by company code is used. No contact means no PEO report.
- What is in it: companies live, people enrolled, share of covered headcount that joined, current average MindSpan (lower is better), like-for-like change (people with two or more assessments, pooled from members, never an average of averages), daily-count participation, week-12 completion where a source supplies it (not wired yet, so it stays hidden), and rewards earned and delivered.
- Per-client table: a client is listed by name only with 10 or more people enrolled. Smaller clients are grouped as "N smaller companies (combined)" only if the combined group is 10 or more; otherwise they are left out of the table (they still count in the totals, which are 10+ before anything is sent).
- Same privacy rules as the company report: nothing under 10 is shown, rewards need enrolled and earned both 10+, family and partner accounts are never counted. It includes every active client of that `peoId` even if that client has its own reports off, because the PEO sees group totals only, as for any partner. If any client's data fails to load, the PEO report is skipped for that month rather than sent with partial totals.
- Code: `infra/scripts/work-peo-rollup-core.mjs` (pure), `lambdas/work-hr-report-monthly/src/peo.ts` (send step). Tests: `node --test infra/scripts/work-peo-rollup.test.mjs`, `pnpm vitest run` in the lambda.
- Preview by hand: `node infra/scripts/work-hr-report.mjs --peo acme-peo --out ./work-hr-reports` (fixture dry run); add `--live` for a read-only look at real data. Never writes to AWS.

## Preview a report by hand (any time)
1. Fixture preview (no AWS): `node infra/scripts/work-hr-report.mjs --org acme --company "Acme Co" --headcount 120 --out ./work-hr-reports`
2. Live read, read-only: `node infra/scripts/work-hr-report.mjs --org acme --live --out ./work-hr-reports` (needs AWS access; run `pnpm install` in `lambdas/audit-complete` first). It never writes to AWS.
3. Open the HTML file. Check: no names, no emails, no group under 10, numbers that match the member count you expect.
4. Add `--detail participation` for a lighter version that shows participation only.

## Set up a company for monthly reports
The monthly Lambda reads one WorkOrg item per company with: `orgCode`, `hrEmail`, `headcount`, `reportsEnabled` (must be exactly true) and optional `reportDetail`. `work-reward-config.mjs` writes `hrEmail` and `headcount`. A setting for `reportsEnabled` has no script yet (not built): the engineer sets it with a one-time update to the WorkOrg item, after the account lead confirms in writing that the HR contact wants reports.

## Dry run and go live
1. Deploy: `bash lambdas/work-hr-report-monthly/infra/deploy.sh`. This creates the Lambda with `SEND_ENABLED=false` and the monthly schedule (1st of the month, 14:00 UTC) in a disabled state. In this mode the Lambda writes previews and sends nothing.
2. Run a dry run for a month and read each preview as in the checklist above. Dry-run code: `lambdas/work-hr-report-monthly/src/dryrun.ts`.
3. When two consecutive dry runs look right, the program owner approves going live. Engineer runs `SEND_ENABLED=true bash lambdas/work-hr-report-monthly/infra/deploy.sh`, then enables the schedule with the `aws events enable-rule` command printed at the end of the deploy.
4. A marker row in the SentLog table stops a second send for the same company and month.

## Each month
1. On the 1st, confirm the run happened (CloudWatch log for `my4mlife-work-hr-report-monthly`, last line shows counts sent, skipped, dry run).
2. A skipped company means reports are off, no valid HR email, fewer than 10 enrolled, or an error. Ask the account lead to follow up; do not work around the 10 rule.
3. The account lead uses the report on the day-30 and day-90 calls.
