# My4MLife at Work — the employee lane (2026-12-04)

PLANNING ONLY. Nothing gets built until TJ approves the 12 weeks and the email below. Deploy nothing without TJ's OK.

**TJ (2026-12-04), asked:** "Are we separating employee members from regular individual cohorts?" Today, no: only the
company tag differs. **TJ said "Yes, plan it"** to the recommendation: one platform and one community, with an
employee lane only where it matters.

## The rule

| Shared by everyone (no change) | Employee lane (new) |
|---|---|
| The account (theirs, goes with them) | **Weeks 1–12:** a baby-step on-ramp, with nothing that needs a purchase |
| MindSpan, Brain Risk Map, the five-box counts | **Daily row:** the morning walk, not "Gut protocol" |
| The weekly group session | **Welcome email:** their company, the privacy promise, their first step |
| Year-round weekly steps from week 13 | **No consumer nurture emails** (see the finding below) |
| Next-step cards when the person's data fits | |

**How the app knows:** a new `programTrack` field on the profile, `'work'` or `'standard'`.
- It is set once, at first signup: `'work'` when the signup carried a valid company code, otherwise `'standard'`.
- It never changes after that, so leaving the job does not move someone mid-program.
- It is not the company tag. The tag (orgCode) can change or go away; the track stays.
- It gates nothing. An employee can still reach every product, consult and page. It only picks which 12 weeks and which welcome email they get.
- An existing individual member who later joins through a company keeps the standard track. They are already part of the way in.

## Finding while planning: the consumer nurture emails go to employees

audit-complete queues the nurture emails 15 minutes after every signup, employees included. The current copy is stale for
everyone, not only employees:
- It says "Most men get results like this," which was superseded on 2026-09-22 (both sexes).
- It sells a "$199 Comprehensive Consult" and "order the matching supplement." Coordinator mode allows one CTA, the free
  call.

**For employees:** this plan skips the nurture queue on the work track. The Monday weekly step is their follow-up.
**For everyone else:** a separate task (proposed alongside this plan) rewrites the three nurture emails for TJ to approve.

## The employee on-ramp: 12 baby steps (draft for TJ)

The CYS rule: **keep last week's step and add one tiny thing.** The order follows TJ's 4M journey: start at Motivate,
end at Mind. Nothing needs a product. The eating window stays optional and is never a step. Every step is something a
person can do at a desk job, on a night shift, or with bad knees.

| Week | Pillar | This week's one thing | How it counts | Why it protects your mind (one line) |
|---|---|---|---|---|
| 1 | Motivate | **Name the face.** Write down who you're doing this for. | Once | People with a strong purpose have about 2.4x lower Alzheimer's risk. |
| 2 | Motivate | **Pick your daily slot,** then walk 10 minutes in it. | 5 of 7 days | One appointment with yourself beats willpower. |
| 3 | Mitigate | **Two glasses of water before noon.** | 5 of 7 days (water count 2 or more) | A slightly dry brain works noticeably slower. |
| 4 | Mitigate | **Find your numbers.** Last BP and A1C, or check BP at a pharmacy. | Once | You cannot protect what you never measured. |
| 5 | Mitigate | **Same wake time every day,** and log your sleep. | 5 of 7 days | Sleep is when the brain clears out its waste. |
| 6 | Mitigate | **Chew to 32.** | 5 of 7 days (chews logged) | Slower eating means fuller sooner and steadier sugar. |
| 7 | Muscle | **10 sit-to-stands.** | 3 days | Leg strength is one of the best predictors of staying sharp. |
| 8 | Muscle | **Beat yesterday by 500 steps.** | 5 of 7 days (steps logged) | The least active gain the most from each extra step. |
| 9 | Mitigate | **Protein first** at your first meal. | 5 of 7 days | Protein keeps the muscle that protects your brain. |
| 10 | Mitigate | **Stop one thing** that's hurting you. Name it, skip it. | 5 of 7 days | Eliminate the insulting behavior. |
| 11 | Motivate | **Bring one person.** Invite a coworker or join the company challenge. | Once | People who do it with others finish far more often. |
| 12 | Mind | **Retake MindSpan** and see your then vs now. | Once | Proof that it's working, in your own numbers. |

Week 13 on: the year-round weekly step, the same for everyone (already built, not deployed).

**Overlap to note:** January's year-round steps (name the face, write your why, keep your daily slot) repeat weeks 1–2.
An employee who signs up in October reaches week 13 in January and would see them again. The fix is in the build:
the year-round picker skips a step whose on-ramp twin the person already completed, and shows the next one.

**Week 12 depends on assessment history.** The retake works today, but "then vs now" needs the dated assessment record
and comparison view (planned, awaiting TJ's go). Without it, week 12 says "Retake MindSpan" and shows the new score only.

## The employee welcome email (draft for TJ)

**Subject:** Welcome to My4MLife at Work: your results and your first step

1. **Welcome, [first name].** [Company] is offering My4MLife at Work to you, free.
2. **Private and yours.** "Your employer never sees your results. They see only group totals for 10 or more people. Your
   account is yours, and it goes with you if you change jobs." Link: /work/privacy.
3. **Your MindSpan results:** the score, your top 3 and the breakdown (the same cards as today).
4. **Your first step this week: name the face.** One line on why, one line on how.
5. **Open the app** (the one button).
6. **Your welcome book: *Begin with the End in Mind*** (PDF download link, the same signed link and covers the consumer
   email uses). **TJ 2026-12-04: every employee gets it in the welcome email.**
7. **The weekly group session:** optional, always open; the time is in the app (no weekday named, per the 2026-11-04 no-fixed-day rule).
8. **One next step, only when the data fits.** If the score points at something a physician should look at, one line:
   "Want to talk it through? Book a free call with a care coordinator." Otherwise nothing.
9. Close: "Begin with the end in mind." and the identity/dignity line.

**Left out on purpose:** the product "stack" card, the Rx card, and the consumer Logbook (it carries the product
protocol). The *Still You* book goes in once it is printed and downloadable (no "coming soon").

## Decisions for TJ

1. **The 12 weeks above:** approve, or change the order or any step.
2. **The welcome email above:** approve. ~~Include the *Begin with the End in Mind* PDF?~~ **DECIDED (TJ 2026-12-04): yes.**
3. **An existing member who joins through a company keeps the standard track** (recommended), or switches to the work track?
4. ~~**Skip the consumer nurture emails for employees.**~~ **DECIDED (TJ 2026-12-04): skip them.** Employees get the welcome
   email, then the weekly Monday email in place of the three follow-ups.

---

# Plan: My4MLife at Work employee lane (build, after TJ approves)

## Context
Employees and individual members share one app, one community and the year-round steps. Today an employee also gets the
product-led consumer on-ramp (week 1 = gut protocol), the consumer welcome email and the stale consumer nurture emails.
This build adds a `programTrack` on the profile and gives the work track its own 12 baby-step weeks, daily row, welcome
email and no nurture. It deploys infra first (resolver, schema), then the lambda, then the app.

## Tasks

### [P1] TEST: audit-complete writes programTrack once  [parallel]
model: sonnet
In `lambdas/audit-complete/src/handler.test.ts` (or the seedUserProfile test file), assert the profile UpdateExpression
contains `#programTrack = if_not_exists(#programTrack, :programTrack)`; `:programTrack` is `'work'` when `resolveOrg`
returns an org and `'standard'` when it returns null. Also assert that a work signup sends no nurture SQS message and a
standard signup still does.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` fails only on these new assertions

### [P2] IMPL: programTrack + nurture skip in audit-complete  [sequential after P1]
model: sonnet
In `seedUserProfile` add `programTrack` with `if_not_exists`, following the existing `#createdAt` pattern. In the handler,
pass `org ? 'work' : 'standard'`, and skip the `NURTURE_QUEUE_URL` send when `org` is set. The file is already over 100
lines; add no other logic to it.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` exits 0

### [P1] TEST: work welcome email builder  [parallel]
model: sonnet
New `lambdas/audit-complete/src/workWelcome.test.ts` for `buildWorkWelcomeHtml({firstName, company, top3, breakdown,
totalScore, band, src, nextStep, bookUrl})`. Assert the output contains the company name (escaped), "Your employer never
sees your results", a /work/privacy link, "name the face", one app.my4mlife.com button, the *Begin with the End in Mind*
download link (bookUrl) and "Begin with the end in mind". With an empty bookUrl the book card is left out. Assert it
does NOT contain "stack", "Rx", "Logbook", "$" or "coming soon". Assert the coordinator line appears only when `nextStep`
is true.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test workWelcome` fails because the module is missing

### [P2] IMPL: workWelcome.ts + wire it  [sequential after P1 workWelcome TEST]
model: sonnet
Create `lambdas/audit-complete/src/workWelcome.ts` (under 100 lines) with the email TJ approved. Export the existing
top3, breakdown, book-card and event-block builders from handler.ts or move them to a shared module; do not copy them.
Pass `getBookDownloadUrl()` as bookUrl. In
`sendResultsEmail`, when `org` is set use the work subject and `buildWorkWelcomeHtml`; `nextStep = getRecommendedRx(...)
!== null`.
✓ DONE WHEN: `pnpm --filter @ldrglprx/audit-complete test` exits 0

### [P1] TEST: work Moves, track selection and year-step skip  [parallel]
model: sonnet
In `apps/clientportal/src/lib/program.test.ts`: `movesFor('work')` returns 12 Moves in the approved order, none with
actionId `biome-ns-ultra` or `eating-window`; `movesFor('standard')` and `movesFor(undefined)` return today's `MOVES`
unchanged. `movesCompleted` and `programPercent` give the same results as today for the standard track (snapshot
existing cases) and count the work Moves for the work track. Count-based Moves (water ≥2, chews, steps, sleep) count a
day only when a value was logged and meets the threshold. In `yearStepEngine.test.ts`: a step whose `onRampTwin` was
completed is skipped for that member.
✓ DONE WHEN: `pnpm --filter clientportal test program yearStepEngine` fails only on the new cases

### [P2] IMPL: WORK_MOVES + track-aware program engine  [sequential after P1 Moves TEST]
model: sonnet
In `program.ts` add `WORK_MOVES` (approved weeks), a `ProgramTrack` type and `movesFor(track)`. Thread an optional
`track` through `moveForWeek`, `movesCompleted`, the slot totals and the percent math (work daily slot =
`morning-routine`; no gut or eating-window slots). Default stays standard, so every existing caller is unchanged. Add
`onRampTwin` to the January YearSteps it duplicates, and the skip to `yearStepForWeek`. New one-off ids use the
`work-` prefix.
✓ DONE WHEN: `pnpm --filter clientportal test` shows no failures beyond the 7 known flaky tests

### [P1] TEST: allow-list covers every work Move id  [parallel]
model: haiku
In `infra/clientportal/cdk/test/api.test.ts`, extend the yearSteps guard: read the actionIds of `WORK_MOVES` from
program.ts and assert each is in `ALLOWED_ACTIONS`.
✓ DONE WHEN: `pnpm --filter @ldrglprx/clientportal-cdk test api` fails on the missing `work-` ids

### [P2] IMPL: allow-list + programTrack in the profile schema  [sequential after P1 allow-list TEST]
model: haiku
Add the new `work-` ids to `ALLOWED_ACTIONS` in `recordAdherence.js`. Add `programTrack: String` to the UserProfile type in
the AppSync schema, next to `orgCode`. Regenerate `apps/clientportal/src/lib/api/generated.ts` with the repo's codegen
script.
✓ DONE WHEN: `pnpm --filter @ldrglprx/clientportal-cdk test` exits 0 and generated.ts contains `programTrack`

### [P3] TEST: MissionControl shows the work lane  [sequential after P2]
model: sonnet
Component test: with `programTrack: 'work'`, week 1 shows "Name the face", the daily row reads "Morning walk", and
neither "Gut protocol" nor "eating window" appears anywhere on the dashboard. With `'standard'` or no field the dashboard
renders as today. Past week 12, both tracks show the year-round card.
✓ DONE WHEN: the new MissionControl test fails only on the work-track assertions

### [P4] IMPL: MissionControl + streak use the track  [sequential after P3]
model: sonnet
Extend `getMyOrgCode` in `operations.ts` to also fetch `programTrack` (same fail-alone query). In MissionControl, derive
`track` and pass it to the program and mindspan functions. Swap the tape rows and `ROLLING_IDS` for the work track. Give
`mindspan.ts` a work set of expected ids and a streak id (`morning-routine`). Hide the product-led Month 1 week tabs
(renderer.ts w1–w4) for the work track. Show each work Move's why and how from a new `content/workOnRamp.ts`.
✓ DONE WHEN: `pnpm --filter clientportal test` shows no failures beyond the 7 known flaky tests

### [P4] Content: workOnRamp.ts copy  [parallel with P4 IMPL]
model: sonnet
Write `apps/clientportal/src/lib/content/workOnRamp.ts`: for each of the 12 approved weeks, `why` (2–3 sentences),
`how` (2–3 bullets) and `tonight` (one line), CYS voice, drawn from CYS, BWEM and *Still You*. No product, drug or brand
names, no age range, both sexes, no alcohol imagery. Mirror the copy in `docs/at-work/on-ramp/work-on-ramp.md` for TJ.
✓ DONE WHEN: both files exist and `grep -iE "biome|supplement|glp|stack|retatrutide"` on them returns nothing

### [REVIEW] Code review  [sequential — runs last]
model: opus
- [ ] `pnpm lint` and type checks pass for clientportal, audit-complete and clientportal-cdk
- [ ] All tests green except the 7 known flaky clientportal tests
- [ ] A standard member's dashboard, scoring and welcome email are byte-for-byte unchanged (snapshot)
- [ ] programTrack gates nothing: an employee can still reach every page, product and consult
- [ ] No unused imports or dead code; no secrets committed
- [ ] Deploy order written in docs/HANDOFF.md: resolver and schema, then audit-complete, then the app. Not deployed.
- [ ] Commit to main (repo rule: no branches or PRs) with a summary and test plan in the message
✓ DONE WHEN: every box is checked and the commit is pushed to main

---

## REVISION (TJ 2026-12-05): weeks 1–12 = Count Yourself Skinny, then Begin with the End in Mind

**TJ:** "The employee protocol should really mirror Count Yourself Skinny for the first 12 weeks... then they can move
forward to the more aspirational model of Begin with the End in Mind." "I want them doing all the minimal things every
day. Counting their chews and counting their steps." CYS does not count drinks, so add one. "Don't throw away what
you've already done. It will be beneficial ongoing."

**The employee journey now:**

| Weeks | What | Source |
|---|---|---|
| Before week 1 | Starting line: one sentence, "Who am I doing this for?" | CYS "Your Starting Line" |
| 1–12 | **Count Yourself Skinny.** All the daily counts, every day, plus each week's CYS focus | CYS 12-Week Count Log |
| 13–18 | **The bridge into Begin with the End in Mind:** one 4M step a week | The baby steps built 2026-12-04 (kept) |
| 19 on | The year-round weekly step, the same for everyone | Year-round plan |

**Daily counts, every day of weeks 1–12** (CYS log rows, plus drinks):
- Morning walk (tap)
- 32 chews, fork down (count: average chews per bite; the box is hit at 32)
- Overnight hours (count; target rises 12 → 14 → 16 like the log)
- Steps (count; target 2,500 → 5,000 → 8,000 like the log)
- 10 minutes of morning light (tap)
- 2 glasses of water before noon (count; hit at 2)
- 7+ hours of sleep (count; hit at 7)
- 3 hours before bed, from week 6 (tap)
- **Drinks today (new; not in CYS):** an honest count, no target, no scolding. Any logged number counts as logged.

**Weekly focus (the CYS log, one Move a week):** 1 the 32 · 2 the space (12 overnight hours) · 3 the walk · 4 protect
the streak · 5 stretch to 14 · 6 the 3-hour rule · 7 taste · 8 two months strong · 9 the 16 experiment (2–3 days) ·
10 someone else (invite one person) · 11 the maintenance question (pick the counts you keep forever) · 12 finish loud
(seven for seven).

**What's kept from the 2026-12-04 baby steps:**
- Weeks 13–18, the bridge: name the face, find your numbers, 10 sit-to-stands, protein first, stop one thing,
  retake MindSpan.
- Bring one person becomes CYS week 10.
- The walk, water, wake-time, chew and +500-step copy becomes the "why" text behind the daily counts.

**Welcome email first step:** "This week: the 32. Chew each bite 32 times, fork down between bites." Plus the starting
line: "Before you start, write one sentence: who are you doing this for?"
