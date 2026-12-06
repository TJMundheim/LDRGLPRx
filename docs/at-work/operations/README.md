# My4MLife at Work: operations runbooks

Written 2026-12-05. These pages let a hired team run the program end to end without the founder. Every step names a file or command that exists in this repo. Where something is not built yet, the page says so.

## The rule that never changes
Employers see group totals only. Small companies get the same full report; health averages appear once 3 people have results; inside a larger company any office or team under 10 is folded into the company total. Challenge numbers are hidden for teams under 5. Employees own their accounts and keep them if they change jobs. The employer never sees or deletes an employee account and never learns who took a physician step. Health data with AI runs inside AWS only. If any step in these pages seems to break one of these rules, stop and ask the program owner.

## Roles
| Role | What they own | Main runbooks |
|---|---|---|
| Account lead | The relationship with each company: pilot agreement, launch date, day-30 and day-90 calls, the pipeline | onboard-a-company, kpis |
| Launch partner | The named person for one company's launch: kit, kickoff date, registration window, first-week questions | onboard-a-company, run-the-kickoff-talk |
| Presenter | Gives the kickoff talk, live or recorded | run-the-kickoff-talk |
| Care coordinator | Takes the free calls from employees who choose the physician path; follows through | kpis (follow-through), plus the clinical runbooks outside this folder |
| Reward fulfillment | Delivers earned rewards and marks them delivered | fulfill-rewards |
| Report owner | The monthly HR report: dry run, enable, check the 10-person rule | monthly-hr-report |
| Partner manager | PEOs, brokers and consultants and their client companies | partner-peo-channel |
| Engineer on duty | Deploys, the company registry, scripts | all "Engineer" steps |

One person can hold several roles in a small team. The founder may help launch the first few companies but holds none of these roles permanently.

## Runbooks
1. onboard-a-company.md
2. run-the-kickoff-talk.md
3. fulfill-rewards.md
4. monthly-hr-report.md
5. partner-peo-channel.md
6. kpis.md

## Where things live
- Company registry: WorkOrg table, managed with `infra/scripts/work-org.mjs` (fallback constant: `lambdas/audit-complete/src/orgs.ts`)
- Insert cards: `docs/at-work/insert-card/` (`make_card.py`)
- Reward settings script: `infra/scripts/work-reward-config.mjs`
- HR report script and its monthly Lambda: `infra/scripts/work-hr-report.mjs`, `lambdas/work-hr-report-monthly/`
- Nightly points Lambda: `lambdas/work-points-scorer/`
- Challenge boards: `lambdas/work-challenge-board/`, `lambdas/work-team-board/`
- Family links and SMS reminders: `lambdas/work-family-link/`, `lambdas/work-sms-reminders/`
- Website pages: `website/src/pages/work/` (join page: `/work/join?org=CODE`)
- Plans and background: `docs/plan/at-work-*.md`, `docs/launch/at-work-b2b/`
- 18-week content: `docs/at-work/on-ramp/work-on-ramp.md`, `docs/at-work/lessons/`

## House rules for anyone writing to a company
- Say "free pilot." Never print a dollar figure in outward copy.
- Say "No pitch from the stage" for talks.
- Rewards are for taking part, never for health results.
- Do not name specific products, drugs or supplements in At Work material. The physician path is "a licensed physician through our contracted telemedicine practice" and "a free call with a care coordinator."
- Never promise that the program prevents any disease. Education and risk reduction only.
- Do not copy secrets or employee details into tickets, chat or email.

## Deploy rule
Every deploy goes through the script that lives beside the thing it deploys (for example `lambdas/<name>/infra/deploy.sh`, `website/deploy.sh`, `apps/clientportal/deploy.sh`). No console clicking, no one-line CLI deploys. Scripts that turn on a schedule create it disabled; enabling it is a separate, written-down step.
