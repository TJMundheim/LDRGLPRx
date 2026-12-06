# KPIs an investor will ask about

Owner: account lead (collects), report owner (verifies). Status key: **Live** = data exists today; **Partial** = data exists but needs a script or manual count; **Not instrumented** = nothing records it yet. Never publish an individual-level number; every KPI is a count or a rate over a group.

| KPI | Definition | Where the data comes from | Status |
|---|---|---|---|
| Companies live | Companies that have opened their registration window and have 1 or more members | `lambdas/audit-complete/src/orgs.ts` (registered) compared with Users rows that have an `orgCode`; pipeline tracker stage `launched` | Partial: count by hand from Users and the tracker |
| Covered lives | Sum of company headcounts for live companies, plus registered spouses and partners reported separately | `headcount` on the WorkOrg item (set by `work-reward-config.mjs`) and the HR report | Partial: headcount only for companies with a WorkOrg item |
| Registration rate | Enrolled employees divided by headcount, per company, at day 7, 30 and 90 | HR report `participation` (enrolled / headcount) from `infra/scripts/work-hr-report.mjs` | Live (needs headcount set) |
| 30-day and 90-day active rate | Share of enrolled members with a daily count on at least 10 days in the month; also at 90 days | The monthly Lambda already computes daily-count participation (10 or more days in the window); the 90-day version needs a longer window | 30-day: Live in the HR report. 90-day: Not instrumented |
| Week-12 completion | Share of enrolled members who finish week 12 of the on-ramp (12 weeks of counts) | Adherence table, lessons and count records | Not instrumented (no completion flag) |
| MindSpan trend | Change in the company's average MindSpan Score from baseline to week 18 and each quarter. Lower is better | AssessmentHistory rows (baseline backfill script: `infra/scripts/work-assessment-backfill.mjs`) and the HR report average | Partial: monthly average is live; retake-based change per company needs a report |
| Physician-path follow-through rate | Of members who start the physician path, the share who complete the free care-coordinator call. Company-level only, and only for groups of 10 or more. The employer never sees this | Care-coordinator system; no link back to employer reports by design | Not instrumented (and must stay hidden from employers) |
| Pilot-to-paid conversion | Companies that continue past the free 90 days divided by companies that finished a pilot | Pipeline tracker stages `day-90 report` and `paid/expanded` | Partial: by hand from the tracker |
| Renewal rate | Paying companies that renew divided by those up for renewal | Not applicable yet; no paying companies | Not instrumented |
| Cost to launch a company | Hours of staff time plus direct costs (cards, printing, presenter travel) for one launch from signed pilot to day 1 | Time log kept by the launch partner against each company; print invoices | Not instrumented: start a simple time log now |

## How to keep the numbers honest
1. Record each KPI monthly in one table, by company, using the HR report for the rates it already gives.
2. Use only counts and rates. No names. Nothing for any group under 10.
3. Where a KPI is Not instrumented, say so to anyone who asks. Do not estimate it.
4. No dollar figure, ROI or "pays for itself" claims. Report what happened.
5. Keep a one-line note of how each number was produced so a buyer's analyst can repeat it.

## Gaps to close first (in this order)
1. Store `reportsEnabled` and headcount for every live company.
2. Add a week-12 completion count and a 90-day active rate to the HR report.
3. Add a per-company MindSpan change (baseline to retake).
4. Start the launch time log.
5. Decide how follow-through is measured without letting any employer see it.
