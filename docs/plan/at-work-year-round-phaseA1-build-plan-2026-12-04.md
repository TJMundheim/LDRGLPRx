# Plan: At Work year-round, Phase A1 (week-12 fix + January's steps)

## Context
TJ approved on 2026-12-04: weekly forever, starting with the week-12 fix and the first month of steps.
Today the app clamps every member at "Week 12 of 12" (apps/clientportal/src/lib/program.ts, PROGRAM_WEEKS).
After this change, weeks 1–12 stay the on-ramp, unchanged. From week 13, the app shows **This week's one thing**,
picked by calendar month and personalized by the member's MindSpan top 3. A month with no steps yet shows a
"keep what you've built" card, never a dead end and never "coming soon".
Design: docs/plan/my4mlife-at-work-year-round-2026-12-04.md.
Not in A1: the Monday email sender and email preferences (Phase A2). Deploy nothing without TJ's OK.

## Tasks

### [P1] Content: month themes + January's four steps  [parallel]
model: opus
Write `apps/clientportal/src/lib/content/yearSteps.ts`, exporting `MONTH_THEMES` (all 12, from the design doc's
calendar) and `YEAR_STEPS` (January, 4 steps, CYS baby-step voice, adapted from CYS, BWEM and *Still You* Ch 5).
Write a TJ review copy at `docs/at-work/year-steps/2027-01-january.md`. No product names, no age range.
✓ DONE WHEN: both files exist and `pnpm --filter clientportal test` exits 0

### [P1] TEST: unclamped program week + year-step picker  [parallel]
model: sonnet
`program.test.ts`: `programWeekRaw` counts past 12, and `memberWeek` is unchanged (still clamps).
New `yearSteps.engine.test.ts`, using fixtures:
- Jan 2027 Mondays → steps 1–4 (a Sunday maps to its week's Monday);
- a 5th Monday → review card;
- a month with no steps → keep card;
- the top-3 factor's step comes first;
- copy rules across `YEAR_STEPS` (banned strings, no product names).
✓ DONE WHEN: the new tests fail only for missing exports

### [P2] IMPL: engine  [sequential after P1 TEST]
model: sonnet
Add `programWeekRaw` to program.ts. Write `src/lib/yearStepEngine.ts` (pure, no Date.now()).
✓ DONE WHEN: `pnpm --filter clientportal test` exits 0

### [P3] IMPL: MissionControl after week 12  [sequential after P1 content + P2]
model: sonnet
When the raw week is over 12:
- the header shows "Week N · {theme}", not "of 12";
- the Move card becomes **This week's one thing** (why / how / tonight, a tap to log `actionId`, done/target);
- the 12-week bars and Move ladder sit under "Your first 12 weeks".
Weeks 1–12 render exactly as today.
✓ DONE WHEN: `pnpm --filter clientportal test` and `pnpm --filter clientportal build` exit 0

### [REVIEW]  [sequential — runs last]
model: opus
- [ ] Tests green, `svelte-check` adds no new errors, build passes
- [ ] No dead imports, no secrets, no banned strings
- [ ] Weeks 1–12 unchanged
- [ ] Commit to main (no PR, repo rule)
✓ DONE WHEN: checklist green and pushed to origin/main

## Status (2026-12-04): BUILT, NOT DEPLOYED
- program.ts adds `programWeekRaw`; memberWeek still clamps.
- yearStepEngine.ts, content/yearSteps.ts (January's four steps plus 12 month themes), yearView.ts.
- MissionControl past week 12:
  - shows "This week's one thing";
  - the tap grid, counts, call check and Brain Risk Map use this week's Monday;
  - the retake card and the week-12 row are hidden.
- TJ's review copy of January: docs/at-work/year-steps/2027-01-january.md.
- **Deploy order (only with TJ's OK):**
  1. infra/clientportal (the recordAdherence allow-list now includes the step ids);
  2. then the clientportal app.

  If the app goes first, step taps fail with "unknown actionId".
- Every new month of steps needs its ids added to the allow-list. infra/clientportal/cdk/test/api.test.ts fails if one is missing.
- Not verified in a browser: the app needs a real login. Covered by unit tests on the view model plus the build.
- **Open:**
  - Phase A2: the Monday email sender and email preferences.
  - Assessment history plus a "Last time vs now" view (a retake currently overwrites the last result).
  - Pre-existing async onMount cleanup warning in MissionControl.
