# Plan: My4MLife at Work, employee-app additions (task A3, 2026-12-05)

PLANNING ONLY. Nothing here is built, committed or deployed. Every deploy waits for Dr. TJ's OK. Work happens on `main` in the primary checkout (no branches, no worktrees). Tests: `pnpm vitest run` per package; the clientportal baseline has ~7-8 known flaky tests (ignore, do not chase). Lambdas stay under 100 lines per file, esbuild only, thin. Deploys only via scripts in `infra/` or beside the resource.

Owner decisions applied (2026-12-05): build everything; full participation incentives (employer picks and funds the reward, My4MLife tracks and delivers it, the employer never sees a name); points come from taking part, never from health results; spouses and partners always welcome and never counted in company totals or the company challenge; employer sees group totals only (nothing under 10; challenge numbers hidden under 5); employees own their accounts; no health data in any text message or HR email; PHI-touching AI only through AWS Bedrock.

> **Orchestrator amendments (2026-12-05, from Dr. TJ's decisions). These override the text below.**
> 1. **No attorney gate.** Dr. TJ's attorney cleared the program ("full incentives"). Remove every "attorney review" gate. Turning on rewards for an org still needs Dr. TJ's OK, like every enable step.
> 2. **The HR report shows group outcomes.** `reportDetail` defaults to `'full'`: group MindSpan average and trend, bands and top factors, as group totals only, with nothing for any group under 10. That is the product ("we measure the mind, not the logins"). The rule "no health data in HR emails" means no *individual* data. `'participation'` stays available as a per-org switch.
> 3. **The family link contract has two entry points.** Both lead to the same result: the work program track, with **no** `orgCode` and **no** `peoId`, so the person is never in company totals, challenges or rewards.
>    - (a) The website (B5, built): `/work/join?rel=partner` (no org code at all; /work/family builds this link) stores sessionStorage `my4m_rel='partner'` and forwards `rel=partner` to /assessment. P37/P38 add `relCode()` beside `orgCode()` in website/src/pages/assessment.astro and send `rel` in the POST. audit-complete: when `rel==='partner'`, ignore `org` for tagging but set the work track.
>    - (b) The app: the `fam=<code>` invite from the WorkFamily table, as designed. `fam` wins over `org`.
> 4. **Spouses are always welcome.** No employer-funded reward by default (open item 4 stands).
> 5. **Lessons:** the content is drafted in docs/at-work/lessons/lessons.json (18 lessons). P46 loads it from that file. The `approved` flag stays false until Dr. TJ reads the lessons.

## 1. What exists today (verified in the repo)

- **Track and tag:** `programTrack` ('work' or 'standard', set once with `if_not_exists`) and `orgCode`/`peoId` (plain SET, tag only) are written to `Users` by `lambdas/audit-complete/src/handler.ts` (490 lines, over the limit already; add logic only in new files). `orgs.ts` holds the registry (`test-co`, `loman`). Work track = valid org AND a brand-new account.
- **Retake overwrites.** `seedUserProfile` writes `auditTop3`, `intakeAnswers`, `mindspanScore`, `mindspanBand` over the old values. No dated history exists, so then-vs-now needs a new `AssessmentHistory` table.
- **Counts and adherence:** `Adherence` table (PK `userId`, SK `YYYY-MM-DD#actionId`), written only through the AppSync `recordAdherence` resolver (`infra/clientportal/cdk/resolvers/recordAdherence.js`, an allow-list: unknown ids are rejected, future dates blocked). Count ids: `count-steps|chews|water|sleep|overnight|drinks`. Work members count six a day (`counts.ts` `countFieldsFor('work')`).
- **Program:** `apps/clientportal/src/lib/program.ts` (`WORK_MOVES` weeks 1-12 = Count Yourself Skinny, `WORK_BRIDGE` weeks 13-18, year-round from 19, `programWeekRaw`, `memberWeek`), `yearStepEngine.ts`, `yearView.ts`, `content/workOnRamp.ts`, `content/yearSteps.ts`.
- **Dashboard:** `MissionControl.svelte` (814 lines) loads profile + all adherence since signup, derives `track`, mounts `CountsCard`, `BrainRiskMap`, `CompanyChallengeCard`. `SettingsView.svelte` and `admin/AdminDashboard.svelte` are mounted from `App.svelte` (873 lines).
- **Company challenge:** `lambdas/work-challenge-board` (JWT route `GET /api/work/challenge-board` on API `v9svm8ds74`); `board.ts` ranks companies in one PEO, hides under 5; `data.ts` scans `Users` by `peoId` and queries `Adherence`. Client: `workChallenge.ts` + `CompanyChallengeCard.svelte`.
- **HR report:** `infra/scripts/work-hr-report.mjs` + `work-hr-report-core.mjs` (`buildOrgReport`, `renderOrgReportHtml`, min group 10, subgroup hiding, filters `u.orgCode === orgCode`), sample `docs/at-work/samples/hr-report-sample.html`, fixtures in `infra/scripts/fixtures/work-hr-report/`. It runs by hand only; no schedule, no HR contact stored anywhere.
- **Spouse exclusion is already structural:** the HR report filters on `orgCode`, the board on `peoId`. A family member who has neither field is excluded automatically. The plan keeps that property and adds tests that lock it.
- **Text messages today:** `lambdas/nurture-worker` sends SNS `PublishCommand` to `Contact.phone` with no opt-in check and no STOP handling; `reminder-dispatcher` and `inbound-handler` are email only (SES). `UserPrefs` in the schema already has `smsOptIn` and `timezone`. The HANDOFF lists the SMS origination phone number as still pending (blocker, outside the repo). No consent-text or timestamp for work texts exists.
- **Shared package pattern:** `lambdas/_shared/next-step` is consumed by the app as `@my4mlife/next-step` (workspace dependency). New shared rules follow it.
- **Scheduled-Lambda pattern:** `lambdas/daily-digest/infra/deploy.sh` (esbuild zip, IAM role, `events put-rule`, `put-targets`). New tables follow `infra/dynamodb/deploy.sh` (idempotent, `--plan` flag).

## 2. Design in one page

**New DynamoDB tables** (all created by one idempotent script, `infra/dynamodb/deploy-work-tables.sh`, then imported into CDK with `fromTableName` like `Adherence`):

| Table | Keys | Item shape |
|---|---|---|
| `AssessmentHistory` | PK `userId`, SK `takenAt` (ISO) | `{userId, takenAt, score, band, top3 (JSON ids), factorScores (JSON), source:'assessment'}`. Employee-owned; never read by any HR path. |
| `WorkOrg` | PK `orgCode` | `{orgCode, hrEmail, headcount, reportsEnabled, reportDetail:'participation'\|'full', reward:{active, startsAt, endsAt, perMemberCap, milestones:[{key, kind:'points'\|'weeks', threshold, rewardLabel}]}, updatedAt, updatedBy}`. Written only by Dr. TJ's config script. This is "stored per org code". |
| `WorkPoints` | PK `userId`, SK `eventKey` | `{userId, eventKey, kind, points, earnedAt, orgCode}`. Idempotent: written with `attribute_not_exists(eventKey)`. |
| `WorkRewards` | PK `rewardId` = `orgCode#userId#milestoneKey`; GSI `byStatus` (`status`, `earnedAt`); GSI `byOrg` (`orgCode`, `status`); GSI `byUser` (`userId`, `earnedAt`), used by `listMyWorkRewards` | `{rewardId, userId, orgCode, milestoneKey, rewardLabel, status:'earned'\|'fulfilled'\|'cancelled', earnedAt, deliverTo, firstName, fulfilledAt, fulfilledBy, note}`. The reward-earned queue the coordinator works. Conditional put = at most one per member per milestone. |
| `WorkFamily` | PK `code`; GSI `byInviter` (`inviterId`) | `{code, inviterId, kind:'spouse'\|'parent', createdAt}`. The invite link carries `code`, never the org tag. |
| `WorkTeams` | PK `orgCode`, SK `team#<teamId>` or `member#<teamId>#<userId>` | team: `{name, joinCode, createdBy, createdAt}`; member: `{userId, joinedAt}`. One team per member. |

**Event keys for points** (participation only; the scorer never reads a measured value except to confirm a row exists):

| Event | `eventKey` | Points |
|---|---|---|
| Assessment completed (first) | `assessment#first` | 50 |
| Quarterly retake | `retake#<takenAt>` | 50 |
| A day counted (3 or more count rows that date, row written within 2 days of its date) | `day#YYYY-MM-DD` | 5 |
| A week completed (5 or more counted days in the Monday-Sunday week) | `week#YYYY-Www` | 25 |
| Lesson read | `lesson#NN` | 5 |
| Challenge taken part in (3 or more days of the metric in the window; never rank) | `challenge#<windowStart>` | 20 |

Milestones for a reward are `kind:'points'` (total reached) or `kind:'weeks'` (weeks completed reached). Spouses and partners have no `orgCode`, so no ledger rows and no employer-funded reward (they still get badges, lessons, retake cards). Reward enabling for any org is gated on attorney review (EEOC/ADA/HIPAA/GINA; Part 10 of the strategy memo). Building is not gated.

**Shared rules package** `lambdas/_shared/work-points` (`@my4mlife/work-points`): pure functions `dayKept`, `weeksCompleted`, `pointEvents`, `milestonesReached`, `badgesFor`-support. Used by the scorer Lambda and the app, so the screen and the ledger can never disagree.

**HTTP routes** (JWT, same API `v9svm8ds74`, pattern of challenge-board): `GET /api/work/family-link`, `GET /api/work/team-board`, `POST /api/work/team`. Everything else goes through AppSync.

**Employer-visible outputs** stay on the existing report path: group totals only, min 10, no names, no points per person, no team data.

## 3. Shared files: one task at a time

| File | Edited by | Rule |
|---|---|---|
| `infra/clientportal/appsync/schema.graphql`, `cdk/resolvers/*`, `cdk/lib/api-stack.ts`, `cdk/test/api.test.ts`, `apps/clientportal/src/lib/api/generated.ts` | **P3/P4 only** | The whole schema batch (every type, query, mutation, UserPrefs and UserProfile field, every new allow-list id) is designed up front. A later task that needs a change waits and amends through P4's owner. |
| `apps/clientportal/src/lib/api/operations.ts` | **P9/P10 only** | All new client calls added once. |
| `apps/clientportal/src/App.svelte` | **nobody** | No feature needs it. Cards mount inside `MissionControl`, `SettingsView` and `AdminDashboard`, which fetch their own data. |
| `apps/clientportal/src/lib/components/MissionControl.svelte`, `SettingsView.svelte`, `admin/AdminDashboard.svelte`, new `WorkExtras.svelte` | **P9/P10 only** | The scaffold adds one mount line to each and creates every card as a stub file. Feature tasks then replace only their own stub, so features never collide. |
| `apps/clientportal/src/lib/program.ts`, `counts.ts`, `mindspan.ts`, `yearStepEngine.ts`, `workChallenge.ts` | **none** | Read-only for this plan. Anything new goes in new files (`badges.ts`, `thenVsNow.ts`, `lessons`). If a task finds it must edit one, stop and ask. |
| `lambdas/audit-complete/src/handler.ts` | **P7/P8 only** | One seam edit: reads `parsed.fam`, calls `signupExtras.ts`. F1 and F4 then fill separate modules (`assessmentHistory.ts`, `family.ts`). |
| `infra/scripts/work-hr-report-core.mjs`, `work-hr-report.mjs` | **P29/P30**, then read-only | P55/P56 (monthly report) must run after it. |
| `apps/clientportal/package.json`, root `pnpm-lock.yaml` | **P5/P6 only** | Workspace dependency added once. |
| `website/src/pages/work/join.astro`, `pages/assessment.astro`, `lib/orgCode.ts` | **B5 first, then P37/P38** | B5 already owns the join update; P37/P38 start after B5 is merged. |

## 4. Order of work

- **Wave 0 (parallel, disjoint files):** tables script (P1-P2) ∥ schema batch (P3-P4) ∥ shared rules package (P5-P6) ∥ audit-complete seam (P7-P8). Then the app scaffold (P9-P10) after P4 and P6.
- **Wave 1 (all parallel, each in its own files, after Wave 0):**
  - F1 then-vs-now (P11-P16)
  - F2 badges (P17-P20)
  - F3 points, rewards queue, admin panel (P21-P28); F3 HR aggregate (P29-P30)
  - F4 family (P31-P36)
  - F5 teams (P39-P44)
  - F6 lessons (P45-P48)
  - F7 texts (P49-P54)
  - Content drafting of the 18 lessons runs separately in parallel and never blocks code.
- **Wave 2 (after named dependencies):** F4 website forward (P37-P38) after B5; F8 monthly HR report (P55-P56) after P29/P30; review (P57) last.
- **Deploy order (each step only on Dr. TJ's OK, and in this order or the live resolver rejects new ids/fields):**
  1. `infra/dynamodb/deploy-work-tables.sh` (tables and GSIs).
  2. `infra/clientportal/deploy.sh` (schema, resolvers, allow-list).
  3. Lambdas, each with its own `infra/deploy.sh`: `audit-complete`, `work-points-scorer`, `work-family-link`, `work-team-board`, `work-sms-reminders`, `work-hr-report-monthly`. Schedules (scorer nightly, SMS hourly, HR monthly) deploy **DISABLED**; the SMS and HR Lambdas deploy with `SEND_ENABLED=false`.
  4. `apps/clientportal/deploy.sh` (the PWA).
  5. Website (`website/deploy.sh`) for the family-link forwarding.
  6. Enabling, each a separate OK: rewards for one org (after attorney review), the nightly scorer rule, SMS (after the origination number is registered), the monthly HR rule (after Dr. TJ reads one dry-run report).

## 5. Tasks

### Foundation (Wave 0)

### [P1] TEST: work tables script plan
model: haiku
Add `infra/dynamodb/deploy-work-tables.test.sh`. It runs `infra/dynamodb/deploy-work-tables.sh --plan` and greps that the output names `AssessmentHistory`, `WorkOrg`, `WorkPoints`, `WorkRewards` (GSIs `byStatus`, `byOrg`), `WorkFamily` (GSI `byInviter`) and `WorkTeams`, with the key schemas from section 2. It must also assert the plan makes no AWS call (no `aws ` line is executed in plan mode).
✓ DONE WHEN: `bash infra/dynamodb/deploy-work-tables.test.sh` fails only because the script does not exist.

### [P2] IMPL: infra/dynamodb/deploy-work-tables.sh
model: sonnet
Create the idempotent script, modeled on `infra/dynamodb/deploy.sh` (same region, profile, `--plan` flag, `log`, skip if table exists). PAY_PER_REQUEST, point-in-time recovery on `AssessmentHistory`, `WorkPoints`, `WorkRewards`. Add the three GSIs from section 2. No data written. Do not run it against AWS; only `--plan`.
✓ DONE WHEN: `bash infra/dynamodb/deploy-work-tables.test.sh` exits 0.

### [P3] TEST: schema, allow-list and admin guards
model: sonnet
Extend `infra/clientportal/cdk/test/api.test.ts`: the schema contains `listMyAssessments`, `listMyWorkPoints`, `listMyWorkRewards`, `listWorkRewardQueue`, `fulfillWorkReward`, `UserPrefs.smsOptInAt`, `UserPrefs.smsReminderHour`, `UserProfile.familyTag`, `UserProfile.familyKind`; the two reward-queue operations carry `@aws_auth(cognito_groups: ["Admins"])` and their resolvers call an `isAdmin` check; `recordAdherence.js` allows `lesson-01` to `lesson-18`; the resolvers for the employee reads key on `ctx.identity.sub` only (no `userId` argument exists on them).
✓ DONE WHEN: `pnpm --filter @ldrglprx/clientportal-cdk test api` fails only on these new assertions.

### [P4] IMPL: schema batch, resolvers, CDK, generated types
model: sonnet
Edit `infra/clientportal/appsync/schema.graphql` (types `AssessmentRecord`, `WorkPointEvent`, `WorkRewardMine`, `WorkRewardAdmin`, the queries and `fulfillWorkReward` mutation, the new `UserPrefs`/`UserProfile` fields, mirrored in `UserPrefsInput`). Add resolvers under `cdk/resolvers/` (`listMyAssessments.js`, `listMyWorkPoints.js`, `listMyWorkRewards.js`, `listWorkRewardQueue.js`, `fulfillWorkReward.js`) and wire data sources in `cdk/lib/api-stack.ts` with `fromTableName` in `data-stack.ts`. Add `lesson-01..18` to `recordAdherence.js`. Run `pnpm --filter clientportal codegen` to refresh `generated.ts`. Do not deploy.
✓ DONE WHEN: `pnpm --filter @ldrglprx/clientportal-cdk test` exits 0 and `generated.ts` contains `listMyAssessments`.

### [P5] TEST: shared participation rules
model: sonnet
New `lambdas/_shared/work-points/src/rules.test.ts`. Cases: a day with 2 count rows is not kept, 3 is; a row written more than 2 days after its date does not count; a future-dated or duplicate row counts once; `weeksCompleted` needs 5 kept days in a Monday-Sunday week; `pointEvents` returns the table in section 2 with the exact `eventKey` strings; the result never changes when the row `value`s change (values are ignored); `milestonesReached` handles `points` and `weeks` kinds and respects `perMemberCap`.
✓ DONE WHEN: `pnpm --filter @my4mlife/work-points test` fails because the module is missing.

### [P6] IMPL: @my4mlife/work-points package
model: sonnet
Create `lambdas/_shared/work-points/` (copy the layout of `lambdas/_shared/next-step`: `package.json`, `tsconfig.json`, `src/rules.ts`, `src/index.ts`). Pure functions only, no I/O, no `Date.now()`. Add `"@my4mlife/work-points": "workspace:*"` to `apps/clientportal/package.json`, run `pnpm install` at the root so `pnpm-lock.yaml` updates, and confirm the app can import it.
✓ DONE WHEN: `pnpm --filter @my4mlife/work-points test` exits 0 and `pnpm --filter clientportal exec tsc --noEmit -p .` shows no new errors from the import.

### [P7] TEST: audit-complete seams change nothing by default
model: sonnet
In `lambdas/audit-complete/src/handler.test.ts` add: with no `fam` in the body the `UpdateExpression` and the SQS/nurture behavior are byte-for-byte as today (snapshot the existing expression); with a `fam` value, `resolveFamily` is called before `seedUserProfile`; `signupExtras` is called once after a successful seed with `{sub, takenAt, score, band, top3, factorScores}`; a failure inside `signupExtras` never fails the signup response.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test handler` fails only on the new assertions.

### [P8] IMPL: audit-complete seam and stub modules
model: sonnet
In `handler.ts` make the single seam edit: read `parsed.fam`; call `resolveFamily` (new `family.ts`, stub returns null); call `recordSignupExtras` (new `signupExtras.ts`, stub does nothing) inside try/catch after the seed. Create both stubs, each under 100 lines. Do not change org, track or email logic. Later tasks fill `family.ts` (P31) and `assessmentHistory.ts` (P11).
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` exits 0.

### [P9] TEST: app scaffold renders nothing for ordinary members
model: sonnet
Add `apps/clientportal/src/lib/components/WorkExtras.test.ts` and extend `MissionControl.work.test.ts`: for a standard member with no org, `WorkExtras` renders no extra cards and makes no network call for points, teams or family links; for a work member it mounts the stub cards without errors; `SettingsView` and `AdminDashboard` each still render. No visible change to the standard dashboard (snapshot).
✓ DONE WHEN: `pnpm --filter clientportal test WorkExtras MissionControl` fails only on the new assertions.

### [P10] IMPL: app scaffold, operations, stub cards
model: sonnet
Create `lib/components/WorkExtras.svelte` plus empty stub files: `ThenVsNowCard.svelte`, `RetakeReminderCard.svelte`, `BadgeShelf.svelte`, `PointsCard.svelte`, `HelpParentCard.svelte`, `SpouseInviteCard.svelte`, `TeamChallengeCard.svelte`, `LessonCard.svelte`, `SmsReminders.svelte`, `admin/WorkRewardsPanel.svelte`. Add one mount line each in `MissionControl.svelte` (WorkExtras and LessonCard), `SettingsView.svelte` (SmsReminders) and `admin/AdminDashboard.svelte` (WorkRewardsPanel). Add the new client calls to `lib/api/operations.ts`. After this task nobody edits those four files again.
✓ DONE WHEN: `pnpm --filter clientportal test` shows no failures beyond the known flaky ones.

### F1. Then-vs-now (dated MindSpan retakes; quarterly retake reminder card)

### [P11] TEST: assessment history writer
model: sonnet
New `lambdas/audit-complete/src/assessmentHistory.test.ts`. Each completed assessment appends exactly one `AssessmentHistory` item keyed `(userId, takenAt)` with score, band, top3 ids and factor scores; a retake appends a second item and leaves the first; the item holds no email or phone; a DynamoDB error is swallowed (logged without the payload). Also test `backfillFromUsers(users)` (used by the one-off script) writes one row per user that has `auditCompletedAt` and none that lack it, without overwriting an existing row.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test assessmentHistory` fails because the module is missing.

### [P12] IMPL: assessmentHistory.ts and backfill script
model: sonnet
Create `lambdas/audit-complete/src/assessmentHistory.ts` (under 100 lines) with `appendAssessment` and `backfillFromUsers`, called from `signupExtras.ts`. Add `infra/scripts/work-assessment-backfill.mjs` (dry run by default, `--apply` to write) that seeds one baseline row per existing member from `Users.auditCompletedAt` and `mindspanScore`. Add `PutItem` on `AssessmentHistory` to the audit-complete IAM policy in its deploy script.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` exits 0 and `node infra/scripts/work-assessment-backfill.mjs --help` exits 0.

### [P13] TEST: then-vs-now and retake-due logic
model: sonnet
New `apps/clientportal/src/lib/thenVsNow.test.ts`. `compareAssessments(history)` returns first, latest and previous with score change, band change and a per-factor change list (improved, same, worse, by id), and says "not enough yet" with fewer than 2 rows. `retakeDue(history, now)` is true 90 days after the latest row (or after signup if none), false before; `dismissUntil` hides the card for 7 days. Copy rules: no age range, both sexes, no diagnosis words, no product names.
✓ DONE WHEN: `pnpm --filter clientportal test thenVsNow` fails because the module is missing.

### [P14] IMPL: thenVsNow.ts
model: sonnet
Create `apps/clientportal/src/lib/thenVsNow.ts`: the two pure functions plus a small `localStorage`-backed dismiss helper that takes the storage as an argument. Reuse `riskLoadFromScores` from `mindspan.ts` (import only). Do not edit `mindspan.ts`.
✓ DONE WHEN: `pnpm --filter clientportal test thenVsNow` exits 0.

### [P15] TEST: ThenVsNowCard and RetakeReminderCard
model: sonnet
Component tests: with two history rows the card shows "Then", "Now" and the change in plain words; with one row it shows the baseline and "retake in 90 days"; with none it renders nothing. The reminder card appears only when `retakeDue`, links to the assessment retake (`siteHref`), is dismissible for 7 days, and shows no score. Standard-track members get both cards too.
✓ DONE WHEN: `pnpm --filter clientportal test ThenVsNowCard RetakeReminderCard` fails only on missing behavior.

### [P16] IMPL: the two cards and week-12 hook
model: sonnet
Fill the stubs `ThenVsNowCard.svelte` and `RetakeReminderCard.svelte`; each fetches via `listMyAssessments` from `operations.ts`. The week-12 move already says "Retake MindSpan"; the card is what shows the result. Fail alone: any API error renders nothing.
✓ DONE WHEN: `pnpm --filter clientportal test ThenVsNowCard RetakeReminderCard` exits 0.

### F2. Milestone badges (week 4, 12, 18, 52; streaks), private by default

### [P17] TEST: badges logic
model: sonnet
New `apps/clientportal/src/lib/badges.test.ts` using `@my4mlife/work-points`. Badges: `week-4`, `week-12`, `week-18`, `week-52` (earned when that many program weeks are completed, never skipped by a calendar gap shortcut); streaks `streak-7`, `streak-14`, `streak-30`, `streak-60`, `streak-100` (consecutive kept days). A missed day resets the current streak but never removes an earned badge. Values are ignored (a day of 100 steps counts like 10,000).
✓ DONE WHEN: `pnpm --filter clientportal test badges` fails because the module is missing.

### [P18] IMPL: badges.ts
model: sonnet
Create `apps/clientportal/src/lib/badges.ts` with the badge table (id, label, one-line plain-words meaning, no health claims) and `badgesFor(entries, createdAt, now)` built on `@my4mlife/work-points`. Pure, no I/O.
✓ DONE WHEN: `pnpm --filter clientportal test badges` exits 0.

### [P19] TEST: BadgeShelf is private
model: sonnet
Component test: earned badges render; unearned show as faint outlines with the next one named; the component calls no network function and no analytics event (spy on `fetch` and PostHog); there is no share button, link or copy action; the text never contains "company", "team" or a rank. Standard and work tracks both render it.
✓ DONE WHEN: `pnpm --filter clientportal test BadgeShelf` fails only on missing behavior.

### [P20] IMPL: BadgeShelf.svelte
model: sonnet
Fill the stub. It receives `entries`, `createdAt` and `now` from `WorkExtras` (already mounted), computes locally, and stores nothing. Badge state is never sent to the server, so there is nothing for an employer path to read.
✓ DONE WHEN: `pnpm --filter clientportal test BadgeShelf` exits 0.

### F3. Incentive points, reward ledger, admin queue, HR aggregate

### [P21] TEST: points scorer idempotency and scope
model: sonnet
New `lambdas/work-points-scorer/src/handler.test.ts` (mock DynamoDB). Cases: running twice writes each `eventKey` once; only users whose `orgCode` has an active `WorkOrg.reward` are scored; a user with `familyTag` and no `orgCode` is never scored; reaching a milestone puts one `WorkRewards` row (`status:'earned'`, `deliverTo` copied from `primaryEmail`); a second run adds no second row; `perMemberCap` stops at the cap; changing a row's `value` changes nothing; a `WorkRewards` write failure leaves the points rows in place and the next run retries.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-points-scorer test` fails because the package is missing.

### [P22] IMPL: work-points-scorer Lambda and deploy script
model: sonnet
New `lambdas/work-points-scorer/` (esbuild, files `handler.ts`, `data.ts`, each under 100 lines; rules come from `@my4mlife/work-points`). Nightly: read active `WorkOrg` rows, query those orgs' members by `orgCode`, read their `Adherence` and `AssessmentHistory`, write `WorkPoints`, then `WorkRewards`. `infra/deploy.sh` follows `lambdas/daily-digest/infra/deploy.sh`: least-privilege role (read `Users`, `Adherence`, `AssessmentHistory`, `WorkOrg`; write `WorkPoints`, `WorkRewards`), EventBridge rule created **DISABLED**. Not run.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-points-scorer test` exits 0 and `bash -n lambdas/work-points-scorer/infra/deploy.sh` exits 0.

### [P23] TEST: reward configuration script
model: sonnet
New `infra/scripts/work-reward-config.test.mjs`. `work-reward-config.mjs --org loman --reward "Gift card" --milestone points:500 --starts 2027-01-01 --ends 2027-03-31 --hr hr@example.com --headcount 120` prints the item it would write (dry run default) and rejects: unknown org, an end date before the start, a milestone that is not `points:N` or `weeks:N`, no `--cap`. `--apply` is the only path that writes. The printed item never contains an employee field.
✓ DONE WHEN: `node --test infra/scripts/work-reward-config.test.mjs` fails because the script is missing.

### [P24] IMPL: infra/scripts/work-reward-config.mjs
model: sonnet
Create the script (dry run by default; `--apply` writes the `WorkOrg` item; `--off` sets `reward.active=false`). It validates the org against `lambdas/audit-complete/src/orgs.ts` and prints "attorney review required before enabling" when `--apply` turns rewards on. This is how the employer's chosen, employer-funded reward is stored per org code; the employer never edits the table.
✓ DONE WHEN: `node --test infra/scripts/work-reward-config.test.mjs` exits 0.

### [P25] TEST: reward queue admin panel
model: sonnet
Component test for `admin/WorkRewardsPanel.svelte` with mocked `listWorkRewardQueue`/`fulfillWorkReward`: pending rewards list company, first name, reward label and earned date; "Mark delivered" calls `fulfillWorkReward` with a note and the row moves to done; an empty queue shows a plain message; the panel is only reachable inside the existing admin view (renders nothing without admin props). Resolver test (in P3's file) already covers the Admins guard.
✓ DONE WHEN: `pnpm --filter clientportal test WorkRewardsPanel` fails only on missing behavior.

### [P26] IMPL: WorkRewardsPanel.svelte
model: sonnet
Fill the stub, styled like `admin/PushPatchPanel.svelte`. Dr. TJ's coordinator delivers the reward by email to `deliverTo` outside the app, then marks it delivered. The panel never shows points, scores or counts for the member.
✓ DONE WHEN: `pnpm --filter clientportal test WorkRewardsPanel` exits 0.

### [P27] TEST: PointsCard
model: sonnet
Component test: for an org member with an active reward it shows total points, how the points are earned (participation only), the next milestone and the reward label, and any earned or delivered reward in the member's own words; with no active reward, no ledger rows or a family member it renders nothing (no "coming soon"). Copy never says "score", "risk", "result" or a rank; no employer name beyond the member's own company.
✓ DONE WHEN: `pnpm --filter clientportal test PointsCard` fails only on missing behavior.

### [P28] IMPL: PointsCard.svelte
model: sonnet
Fill the stub using `listMyWorkPoints` and `listMyWorkRewards`; sum points on the client. Fail alone.
✓ DONE WHEN: `pnpm --filter clientportal test PointsCard` exits 0.

### [P29] TEST: HR aggregate shows reward totals only
model: sonnet
Extend `infra/scripts/work-hr-report.test.mjs`: with `rewards:{earned, delivered}` input, `buildOrgReport` adds a `rewards` section only when enrolled is 10 or more AND earned is 10 or more (otherwise "Fewer than 10"); no field in the report, in its HTML or in the JSON carries a name, email, user id or points per person; a fixture with spouse rows (`familyTag`, no `orgCode`) gives the same enrolled count as without them.
✓ DONE WHEN: `node --test infra/scripts/work-hr-report.test.mjs` fails only on the new assertions.

### [P30] IMPL: rewards totals in the HR report
model: sonnet
In `work-hr-report-core.mjs` add the `rewards` section and its HTML block ("Participation rewards earned: N", "delivered: N"); in `work-hr-report.mjs` add `--live` counts from the `WorkRewards` GSI `byOrg` (counts only, no item fields fetched beyond `status`). Update `docs/at-work/samples/hr-report-sample.html` with fake numbers, labeled.
✓ DONE WHEN: `node --test infra/scripts/work-hr-report.test.mjs` exits 0.

### F4. Help my parent card and spouse/partner invite card

### [P31] TEST: family tag, kept out of company totals
model: sonnet
New `lambdas/audit-complete/src/family.test.ts`. A valid `fam` code: spouse kind gives the new account `programTrack:'work'`, `familyTag`, `familyKind:'spouse'` and NO `orgCode`/`peoId`; parent kind gives `programTrack:'standard'`, `familyKind:'parent'`. When both `fam` and `org` arrive, `org` is ignored (family wins). An unknown code is ignored silently and never logged. An existing org member who follows a family link keeps their org. Add a test that runs `buildOrgReport` and `rankCompanies` over a fixture with spouses and proves they add 0 to enrolled counts and to the board.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test family` fails because the logic is missing.

### [P32] IMPL: family.ts
model: sonnet
Fill `lambdas/audit-complete/src/family.ts` (under 100 lines): `resolveFamily(raw)` validates `/^[a-z0-9]{8,12}$/`, looks up `WorkFamily`, returns `{code, kind}` or null; `handler.ts`'s seam (P8) uses it to blank the org and set the track args. Add `GetItem` on `WorkFamily` to the audit-complete IAM policy.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` exits 0.

### [P33] TEST: work-family-link Lambda
model: sonnet
New `lambdas/work-family-link/src/handler.test.ts`. `GET /api/work/family-link?kind=spouse|parent` needs a JWT `sub` (401 otherwise); returns `{url}` of the form `https://www.my4mlife.com/work/join?fam=CODE` (no org code, no company name, no email in the URL); the same member and kind always gets the same code; a bad `kind` is 400; at most 3 codes per member.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-family-link test` fails because the package is missing.

### [P34] IMPL: work-family-link Lambda and deploy script
model: sonnet
New `lambdas/work-family-link/` (esbuild; `handler.ts` plus `store.ts`, each under 100 lines) with `infra/deploy.sh` copying `lambdas/work-challenge-board/infra/deploy.sh` (JWT route `GET /api/work/family-link`, role with `Query`/`PutItem` on `WorkFamily`). Not run.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-family-link test` exits 0 and `bash -n lambdas/work-family-link/infra/deploy.sh` exits 0.

### [P35] TEST: HelpParentCard and SpouseInviteCard
model: sonnet
Component tests: the spouse card shows a copy-link button and the line "Spouses and partners join free. They are counted separately and never in your company's numbers."; the parent card shows the conversation script (short, kind, no diagnosis words), a copy-link button, and "what to watch for" in plain words; both fetch their link once on tap; a failed fetch shows a retry message. Both appear for work and standard members and for family members; the cards contain no employer name.
✓ DONE WHEN: `pnpm --filter clientportal test HelpParentCard SpouseInviteCard` fails only on missing behavior.

### [P36] IMPL: HelpParentCard.svelte and SpouseInviteCard.svelte
model: sonnet
Fill both stubs. Add a small `lib/familyLink.ts` (new file) that calls `GET /api/work/family-link` the way `workChallenge.ts` does (Bearer token, same API base). Script copy mirrors `/work/family`, supplied by B5; use placeholder lines marked for Dr. TJ's review until then.
✓ DONE WHEN: `pnpm --filter clientportal test HelpParentCard SpouseInviteCard` exits 0.

### [P37] TEST: website forwards the family code
model: sonnet
In the website tests, add: `/work/join?fam=CODE` stores and forwards `fam` (validated `/^[a-z0-9]{8,12}$/`) to `/assessment`, and the assessment submit includes `fam`; when `fam` is present the stored `my4m_org` is not forwarded; `tests/org-code.test.ts` still passes. Start only after B5 is merged.
✓ DONE WHEN: `pnpm --filter website exec vitest run tests/org-code.test.ts tests/work-family-forward.test.ts` fails only on the new test.

### [P38] IMPL: forward fam in join, assessment, familyCode.ts
model: sonnet
Create `website/src/lib/familyCode.ts`; make the minimal edits in `pages/work/join.astro` and `pages/assessment.astro` (inline script mirror, as `orgCode.ts` documents). No copy changes.
✓ DONE WHEN: `pnpm --filter website exec vitest run tests/work-family-forward.test.ts tests/org-code.test.ts` exits 0.

### F5. Team challenges inside one company

### [P39] TEST: team board rules
model: sonnet
New `lambdas/work-team-board/src/teams.test.ts` (pure). A team's average appears only when 5 or more of its members logged at least one day in the window; fewer shows "warming up" with no number and no count; teams rank only if 2 or more are ranked; the response never contains a user id, name or email; a member sees only their own company's teams; a member with no `orgCode` (family) gets an empty board; one team per member; a team below 5 members cannot be ranked even if one person logs a lot.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-team-board test teams` fails because the module is missing.

### [P40] IMPL: teams.ts pure board
model: sonnet
Create `lambdas/work-team-board/src/teams.ts` (under 100 lines) with `buildTeamBoard(rows, members, teams, win, metric)`, reusing `METRICS`, `Window` and `parseMetric` from `../../work-challenge-board/src/board` (import, do not copy).
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-team-board test teams` exits 0.

### [P41] TEST: team handler and membership
model: sonnet
`handler.test.ts`: `POST /api/work/team` with `{action:'create'|'join'|'leave'}` requires a JWT and an org member; create returns a join code; join by code works once per member; a family member gets 403; `GET /api/work/team-board` returns the pure board for the member's own company only and caches `private, max-age=60`; unknown fields in the body are ignored.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-team-board test handler` fails because the handler is missing.

### [P42] IMPL: work-team-board Lambda and deploy script
model: sonnet
New `lambdas/work-team-board/` (`handler.ts` routing, `store.ts` for `WorkTeams`, and `teams.ts`; each under 100 lines) reading metric rows through `../../work-challenge-board/src/data` (`metricRows`). `infra/deploy.sh` wires both routes with the JWT authorizer, same pattern as the challenge-board deploy. Not run. `work-challenge-board` is not edited.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-team-board test` exits 0 and `bash -n lambdas/work-team-board/infra/deploy.sh` exits 0.

### [P43] TEST: TeamChallengeCard
model: sonnet
Component test: no team shows "Start a team or join one with a code"; with a team under 5 it shows "Your team is warming up" and no figure; with 5 or more it shows the team's average and rank among teams; leave works; the card renders nothing for family members or when there is no `orgCode`; copy never names a person.
✓ DONE WHEN: `pnpm --filter clientportal test TeamChallengeCard` fails only on missing behavior.

### [P44] IMPL: TeamChallengeCard.svelte and teamBoard.ts
model: sonnet
Fill the stub; add `lib/teamBoard.ts` (new) modeled on `workChallenge.ts` (Bearer token, fail-alone, null on error). It sits beside, never inside, `CompanyChallengeCard`.
✓ DONE WHEN: `pnpm --filter clientportal test TeamChallengeCard` exits 0.

### F6. Two-minute lesson under each weekly focus

### [P45] TEST: lesson data file shape
model: haiku
New `apps/clientportal/src/lib/content/lessons.test.ts`: `LESSONS` has exactly 18 entries with weeks 1 to 18 once each; each has `pillar`, `title`, `body` (about 250 to 350 words, about two minutes), `tryIt` (one line) and `approved:boolean`; none matches `/biome|supplement|glp|stack|retatrutide|\$|age \d|men only/i`; weeks 1 to 12 titles follow the Count Yourself Skinny focus order in the employee-lane plan and weeks 13 to 18 follow the bridge order; the Motivate-first, Mind-last order holds.
✓ DONE WHEN: `pnpm --filter clientportal test lessons` fails because the file is missing.

### [P46] IMPL: content/lessons.ts with draft placeholders
model: sonnet
Create `apps/clientportal/src/lib/content/lessons.ts` with the 18-entry typed array. Bodies are marked `approved:false` placeholders until Dr. TJ's reviewed copy arrives (content is drafted separately and merged by replacing text only). Unapproved lessons are never shown in production.
✓ DONE WHEN: `pnpm --filter clientportal test lessons` exits 0.

### [P47] TEST: LessonCard
model: sonnet
Component test: the card shows the lesson for the member's current program week (weeks 1 to 18) only when `approved`; "Mark as read" calls `recordAdherence` with `lesson-NN`; once read it shows "Read" and not the button; after week 18 no lesson shows; no card for unapproved lessons or standard-track members.
✓ DONE WHEN: `pnpm --filter clientportal test LessonCard` fails only on missing behavior.

### [P48] IMPL: LessonCard.svelte
model: sonnet
Fill the stub (mounted once under the weekly focus by P10). Read state comes from the `entries` already loaded by `MissionControl`.
✓ DONE WHEN: `pnpm --filter clientportal test LessonCard` exits 0.

### F7. Opt-in text reminders

Findings first: existing SMS code (`nurture-worker`) has no opt-in or STOP check and the origination number is still a pending TJ blocker, so this feature builds with sending OFF and a consent record, and goes live only after the number is registered.

### [P49] TEST: reminder text rules
model: sonnet
New `lambdas/work-sms-reminders/src/compose.test.ts`. The only messages are two fixed templates (daily counts nudge; quarterly check-in nudge), each at most 160 characters, each ending "Reply STOP to opt out." and starting "My4MLife:". Assert none contains a digit string longer than the app host, nor any of: score, MindSpan, risk, sleep, steps, water, drinks, alcohol, weight, lab, glp, rx, company, work, reward, name. The message takes no variable except the link.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-sms-reminders test compose` fails because the module is missing.

### [P50] IMPL: compose.ts
model: haiku
Create `lambdas/work-sms-reminders/src/compose.ts` with the two templates and `SMS_COPY_VERSION`.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-sms-reminders test compose` exits 0.

### [P51] TEST: reminder dispatch consent and quiet hours
model: sonnet
`handler.test.ts`: sends only to users with `prefs.smsOptIn === true` AND `smsOptInAt` set AND a phone in E.164; skips anyone SNS reports opted out (`CheckIfPhoneNumberIsOptedOut`); at most one text a day per user; only at the user's chosen hour in their `prefs.timezone`, never before 8 am or after 8 pm local; does nothing when `SEND_ENABLED` is not `true` (logs a count only); never reads `Adherence`, scores or profile health fields; no phone number appears in any log line.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-sms-reminders test handler` fails because the handler is missing.

### [P52] IMPL: work-sms-reminders Lambda and deploy script
model: sonnet
New `lambdas/work-sms-reminders/` (`handler.ts`, `compose.ts`, `data.ts`, each under 100 lines) using `@aws-sdk/client-sns`. Hourly scan of `Users` with `prefs.smsOptIn`, a `SendLog` guard attribute on the user for the one-a-day rule. `infra/deploy.sh` deploys with `SEND_ENABLED=false` and the hourly rule **DISABLED**; the script prints "register the origination number first" before the enabling step. Not run.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-sms-reminders test` exits 0 and `bash -n lambdas/work-sms-reminders/infra/deploy.sh` exits 0.

### [P53] TEST: SmsReminders settings control
model: sonnet
Component test: the checkbox is unchecked by default; the consent text is shown in full beside it (frequency of at most one a day, "Msg and data rates may apply", "Reply STOP to cancel, HELP for help", no health information is ever sent); saving writes `prefs.smsOptIn`, `smsOptInAt` (server-time) and `smsReminderHour` and the timezone from the browser; turning it off writes `smsOptIn:false`; with no phone on file it asks for one and validates E.164; the control shows for work, standard and family members alike.
✓ DONE WHEN: `pnpm --filter clientportal test SmsReminders` fails only on missing behavior.

### [P54] IMPL: SmsReminders.svelte
model: sonnet
Fill the stub (mounted once by P10) using `upsertMyProfile` (`prefs` input from P4). Consent text lives in one exported constant with a version string stored beside the timestamp, and is reviewed by Dr. TJ's attorney before SMS is enabled.
✓ DONE WHEN: `pnpm --filter clientportal test SmsReminders` exits 0.

### F8. Monthly HR report emailed to the HR contact

### [P55] TEST: monthly report Lambda
model: sonnet
New `lambdas/work-hr-report-monthly/src/handler.test.ts`. For each `WorkOrg` with `reportsEnabled` and an `hrEmail`: builds the report with the existing `buildOrgReport` (min group 10); an org under 10 members sends nothing; with `reportDetail:'participation'` (default) the email body has enrolled count, participation percent, challenge standing and reward totals but no score, band or factor; `'full'` adds the group figures; the Lambda is read-only (no write call to any table other than a `SentLog` marker); a month already sent is skipped; with `SEND_ENABLED` not `true` it writes a dry-run summary to the log and sends nothing; the body has no member names or emails.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-hr-report-monthly test` fails because the package is missing.

### [P56] IMPL: work-hr-report-monthly Lambda and deploy script
model: sonnet
New `lambdas/work-hr-report-monthly/` (`handler.ts`, `data.ts`; each under 100 lines). It imports `buildOrgReport` and `renderOrgReportHtml` from `../../../infra/scripts/work-hr-report-core.mjs` (esbuild bundles it; do not copy) and sends through `my4mlife-email-sender` with `kind:'info'`, as `reminder-dispatcher` does. `infra/deploy.sh` with `SEND_ENABLED=false` and the monthly rule `cron(0 14 1 * ? *)` created **DISABLED**. Not run, nothing sent.
✓ DONE WHEN: `pnpm --filter @ldrglprx/work-hr-report-monthly test` exits 0 and `bash -n lambdas/work-hr-report-monthly/infra/deploy.sh` exits 0.

### [P57] REVIEW: whole set
model: opus
Read the diff of every task above, not the summaries. Check: (1) no employer-reachable path returns a user id, email, name, per-person points or reward; (2) spouses never enter `buildOrgReport`, `rankCompanies`, the team board, the scorer or reward totals; (3) all group outputs hide under 10 and challenge or team numbers hide under 5; (4) no text or HR email carries a health value; (5) new lambdas are under 100 lines per file with scoped IAM; (6) a standard member's dashboard is unchanged (snapshot); (7) nothing is deployed, enabled or sent; (8) deploy order from section 4 is in `docs/HANDOFF.md`.
✓ DONE WHEN: all eight items are checked in a reply and the work is committed and pushed to `main`.

## 6. Phase 3: needs a customer or vendor first (planned, not faked)

| Item | What blocks it |
|---|---|
| HR login with group dashboards, and an HR-analyst AI that sees only group totals | Needs a paying or committed HR customer to define the views and a login model (separate Cognito pool or group). The AI must read only the same group aggregates the report uses, run through AWS Bedrock, with no member-level tools. |
| SSO (SAML/OIDC) | Needs the first customer's identity provider and a named IT contact. |
| HR-system import (Workday, ADP, BambooHR) | Needs a customer's HRIS credentials and a signed data agreement; a roster CSV for invites is the interim path. |
| Device sync | Rides the Count Yourself Skinny iPhone app (same `count-*` ids with `source` set, already designed in `counts.ts`); needs that app live. |

The site and app claim none of these until they exist.

## 7. Open items for Dr. TJ (defaults applied so nothing blocks)

1. **HR email content.** The guardrail says no health data in HR emails; the sample report shows group average score and bands. Default built: the email body carries participation numbers only, and `reportDetail:'full'` is a per-org switch Dr. TJ flips after reading one dry-run.
2. **Reward totals shown to HR only at 10 or more earned** (otherwise "Fewer than 10"), so a small count cannot point at a person.
3. **Parents** who join by a help-my-parent link get the standard track; **spouses** get the work program. Neither is tagged to any company.
4. **Spouses get no employer-funded reward** (they have no company tag). They still get badges, lessons and retake cards. Say so if the employer should be able to extend a reward to families.
5. **Attorney review before any org's rewards are switched on** (EEOC, ADA, HIPAA wellness rules, GINA); building is not gated.
6. **Texts need the origination number registered** (the open SMS-phone blocker) and the consent text approved before the SMS rule is enabled.
7. **Lesson text** is drafted separately; lessons stay hidden until marked `approved`.

## 8. Addendum 2026-12-05: companies without a deploy

The company registry is now the `WorkOrg` table (PK `orgCode`: `company`, `peoId`, `active`), read by `lambdas/audit-complete/src/orgLookup.ts` with a 5-minute per-container cache; the `ORGS` constant in `orgs.ts` stays as the fallback (so `loman` and `test-co` need no migration). Inactive records are rejected even if `ORGS` lists the code; a lookup failure falls back to `ORGS` and never blocks signup. The challenge board, team board and monthly HR report load the same registry (`loadOrgRegistry`, needs `dynamodb:Scan` on `WorkOrg`, added to their deploy scripts; these three lambdas and audit-complete need one redeploy to pick this up). Coordinators add a company with `node infra/scripts/work-org.mjs create ... --apply`; see `docs/at-work/operations/onboard-a-company.md`. Known follow-up: `infra/scripts/work-reward-config.mjs` still validates `--org` against `orgs.ts` only, so it rejects companies created with `work-org.mjs` until it reads `WorkOrg` too.
