# Plan: At Work challenge recognition — opt-in names + 3 monthly awards

## Context
TJ (2026-12-16) chose "Opt-in names + 3 awards" for the company challenge. Employees can turn on "Show my name on the challenge board" (off by default) under a name they choose; the app's company challenge card then shows a top 10 of opted-in coworkers and three monthly awards (Top, Most improved, Most consistent). Nobody who hasn't opted in is ever shown, and the privacy/trust pages are reworded to match. HR report and Monday race email stay OFF and unchanged. Main branch only, no PRs (CLAUDE.md); nothing deployed without TJ's OK; subagents never commit or deploy.

### Shared contract (every task must match it)
Challenge-board response gains `recognition`, present ONLY when `mine.status === 'ranked'`, built ONLY from opted-in members of the caller's own company (`orgCode`), never family accounts:
```
recognition: {
  leaders: { name: string; value: number }[];          // ≤10, active metric (texas = map miles, steps = steps/day, sleep/water = their daily average), desc, ties by name
  awards: {
    top:        { name: string; value: number } | null; // leaders[0]
    improved:   { name: string; pct: number }   | null; // count-steps daily average
    consistent: { name: string; days: number }  | null; // days with count-steps > 0 in the window
  };
} | null
```
- Opted in = Users `prefs.showOnBoard === true`; name = `prefs.boardName` (trimmed) else `firstName`; no name → skip the person.
- Most improved: this window's count-steps daily average vs previous calendar month's (needs ≥3 logged days last month and ≥5 this month). If last month has <3 days: needs ≥14 logged days this window, compare average of the last 7 logged days vs the first 7. `pct = round((cur − prev) / prev × 100)`; only pct > 0 qualifies; ties → higher cur, then name.
- Most consistent: most logged days; ties → higher metric value, then name.
- boardName sanitizing (resolver): trim, collapse spaces, keep only letters, spaces, `.`, `'`, `-`; max 24 chars; empty → unset.

## Tasks

### [P1] TEST: awards core  [parallel]
model: sonnet
Create `lambdas/work-challenge-board/src/awards.test.ts` (Vitest) for a pure module `src/awards.ts` exporting `buildRecognition(input)`. Input: opted-in people `{ id, name }[]`, this window's rows, previous month's rows (Row = `{ userId, dateActionId, value }`), window, metric (use `METRICS`/`personValue` from `board.ts`). Assert every rule in the Shared contract: top-10 cap and ordering, texas miles = total steps/200, non-opted people never appear, each award's thresholds and tie-breaks, the first-month 7-vs-7 rule, pct ≤ 0 → `improved: null`, empty input → `{ leaders: [], awards: { top: null, improved: null, consistent: null } }`. Do not write awards.ts.
✓ DONE WHEN: `cd lambdas/work-challenge-board && pnpm vitest run src/awards.test.ts` fails only because `./awards` is missing

### [P1] TEST: prefs resolver accepts showOnBoard + boardName  [parallel]
model: sonnet
Read `infra/clientportal/cdk/resolvers/upsertMyProfile.prefs.js` and its existing tests under `infra/clientportal/cdk/test/` (find the one covering prefs). Add tests: `showOnBoard` boolean passes through; non-boolean rejected/ignored the same way existing booleans are; `boardName` sanitized per the Shared contract ("  Mary  Jo!! " → "Mary Jo", 30 chars → 24, "<b>" → "b", "" → unset); unrelated prefs (smsOptIn etc.) behave exactly as before. Do not change the resolver.
✓ DONE WHEN: the new tests fail and every pre-existing test in that file still passes (`pnpm vitest run <file>` in infra/clientportal/cdk)

### [P1] TEST: app view model shows names + awards  [parallel]
model: sonnet
In `apps/clientportal/src/lib/workChallenge.test.ts` (create or extend), assert the view model in `src/lib/workChallenge.ts` maps the response's `recognition` (Shared contract) to: `leaders` with display values (texas "554 mi", steps "7,420 steps/day"), and award lines "Top: Mary J · 554 mi", "Most improved: Sam · +18%", "Most consistent: Ana · 16 days"; `recognition` missing/null or warming-up → no leaders, no awards; older responses without the field still parse. Do not change source.
✓ DONE WHEN: `cd apps/clientportal && pnpm vitest run src/lib/workChallenge.test.ts` shows only the new tests failing

### [P1] Website privacy + trust copy  [parallel]
model: sonnet
Edit `website/src/pages/work/privacy.astro` and `website/src/pages/work/trust.astro` only. Keep "group totals" as the rule; add the one exception in plain words: names appear on the challenge board only for employees who turn on "Show my name," and coworkers then see that name, their challenge number and any award. Specifically: add a `sees` item ("On the challenge board, the names of coworkers who turn on 'Show my name,' with their challenge number and awards. It's off unless you turn it on."); change the intro "Group totals only. Nothing about any one person." → "Group totals only, except names people choose to show on the challenge board."; in trust.astro make the FAQ answer and meta description say "never a name, unless an employee turns on 'Show my name' for the challenge board" and adjust the hero h1 only if it would become false. No dashes as punctuation, no age ranges, keep the identity line. Run `pnpm build` in website.
✓ DONE WHEN: `cd website && pnpm build` exits 0 and `grep -c "Show my name" src/pages/work/privacy.astro src/pages/work/trust.astro` shows ≥1 in each

### [P2] IMPL: awards core  [sequential after P1 TEST: awards core]
model: sonnet
Write `lambdas/work-challenge-board/src/awards.ts` (pure, no I/O, <100 lines) exporting `buildRecognition` so the P1 tests pass. Reuse `METRICS`, `personValue`, `STEPS_ACTION` from `board.ts`; do not change board.ts behaviour.
✓ DONE WHEN: `cd lambdas/work-challenge-board && pnpm test` exits 0

### [P2] IMPL: schema + resolver  [sequential after P1 TEST: prefs resolver]
model: sonnet
Add `showOnBoard: Boolean` and `boardName: String` to both `type UserPrefs` and `input UserPrefsInput` in `infra/clientportal/appsync/schema.graphql` (comment: "Opt-in name on the company challenge board; off by default"). Update `upsertMyProfile.prefs.js` to accept and sanitize them per the contract. Regenerate/patch `apps/clientportal/src/lib/api/generated.ts` and `operations.ts` so the profile query/mutation carry both fields (follow how smsReminderHour is handled).
✓ DONE WHEN: `pnpm vitest run` in infra/clientportal/cdk exits 0 and `grep -c showOnBoard infra/clientportal/appsync/schema.graphql` = 2

### [P2] IMPL: app card + settings switch  [sequential after P1 TEST: app view model]
model: sonnet
Make the P1 view-model tests pass in `workChallenge.ts`. In `CompanyChallengeCard.svelte` (keep TexasRace as is) add, below the race/rank, a "This month's awards" block (3 lines, hide null awards) and a collapsible "Top 10" list; if the member is NOT opted in, one quiet line: "Want your name on the board? Turn it on in Settings." Add `ShowOnBoard.svelte` mounted in `SettingsView.svelte` next to `SmsReminders` for work-track members only: a switch "Show my name on the challenge board" (off by default), a "Name to show" field (default first name, max 24), helper "Coworkers in your company see this name, your challenge number and any award you win. Turn it off any time." Saves via the existing profile mutation. Add a component test. Check at 402px wide in a browser preview.
✓ DONE WHEN: `cd apps/clientportal && pnpm test && pnpm build` exits 0

### [P3] TEST+IMPL: wire recognition into the board Lambda  [sequential after P2 IMPL: awards core]
model: sonnet
First extend `src/handler.test.ts` (mocked data layer): ranked company → response has `recognition` from opted-in members of the caller's orgCode only; warming-up → `recognition: null`; other companies' members and family accounts never appear. Then implement: `data.ts` Users projection adds `firstName, prefs` (use ExpressionAttributeNames for `prefs`), add a previous-month window and fetch count-steps rows for opted-in members for both windows (reuse `metricRows`); `handler.ts` calls `buildRecognition`. Every file stays <100 lines. Don't touch deploy.sh or IAM (Users Scan/GetItem and Adherence Query are already allowed).
✓ DONE WHEN: `cd lambdas/work-challenge-board && pnpm test && pnpm build` exits 0, and `pnpm test` passes in lambdas/work-team-board, lambdas/work-hr-report-monthly, lambdas/work-race-weekly

### [REVIEW] Code Review  [sequential — runs last]
model: opus
- [ ] `pnpm test` + `pnpm build` green in work-challenge-board, work-team-board, work-hr-report-monthly, work-race-weekly, apps/clientportal, website, infra/clientportal/cdk
- [ ] No non-opted-in name can reach any response (read awards.ts + handler.ts against the contract)
- [ ] No unused imports or dead code; Lambda files <100 lines
- [ ] No secrets or env values committed; no customer names in repo
- [ ] Commit summary + deploy order written for TJ (no PR: main-only repo). Deploy order: AppSync schema/resolver (CDK script) → app → work-challenge-board (`CHALLENGE_METRIC=texas`) → website
✓ DONE WHEN: all checklist items checked and the commit summary is in this file under "## Result"

## Result

Review 2026-12-16. Nothing committed or deployed.

### Checklist
- [x] Tests and builds pass in all 7 packages (table below).
- [x] A non-opted-in name can't reach any response. `optedIn()` in handler.ts keeps only people where `orgCode === caller's orgCode`, there's no `familyTag`, `prefs.showOnBoard === true` and they have a name. `buildRecognition` filters every row by that id set. `prevRows` and the extra count-steps fetch use only the opted-in ids. `recognition` is null unless `mine.status === 'ranked'` (5+ people logging). The output carries names and values only, no ids.
- [x] No unused imports or dead code. Lambda source files: awards 74, board 89, data 54, handler 54, texas 9 lines (all under 100).
- [x] No secrets or env values. Test fixtures use made-up names only.
- [x] Deploy order is below.

### Findings, fixed in the review
1. **Privacy: family accounts saw coworker names.** The company card renders for anyone with an orgCode, and that includes spouses. The opt-in promise says "Coworkers in your company see this name." handler.ts now builds recognition only when the caller has no `familyTag`. Test added.
2. **Deploy safety: a schema gap would have broken every profile load and save.** `showOnBoard boardName` had been added to `PROFILE_FIELDS`, which is used by `getMyProfile` and returned by `upsertMyProfile`. They had also been added to `getMySmsPrefs`, which would have broken SMS settings too. The existing comment warns against exactly this. Both are reverted. A new `getMyBoardPrefs` query (firstName, familyTag, prefs{showOnBoard boardName}) is used only by ShowOnBoard and CompanyChallengeCard, and both catch errors. An app shipped before the schema now only loses the board switch.
3. **Wrong units for sleep and water.** In the app, leaders and awards showed "steps/day" for every metric except texas. They now show "7.5 hours/night" and "8 glasses/day". Test added.
4. **ShowOnBoard edge cases.**
   - An emptied name field sent `boardName: ''`. The resolver drops that, so the old name stayed on the board. Save now falls back to the first name.
   - Family accounts got a switch that could never work. It is now hidden for them.
   - The "Turn it on in Settings" hint is hidden for family accounts.
   - Tests added.
5. **Hardening.** handler.ts reads boardName and firstName only when they are strings, so an odd stored value can't cause a 500. Test added.
6. **Missing test.** `prevMonthWindow` had none. Added: Dec→Nov, Jan 2027→Dec 2026, and a mid-month start →Feb 2028 (leap year).
7. **Website contradictions.** "No names, ever" on /work became "No names in reports". On /work/partners/peo, "It never shows a person" became "It shows a person's name only if that employee turns on "Show my name."". In data/work.ts (the "exactly what your company sees" differentiator), "never a name" became "no names unless an employee turns on "Show my name" for the challenge board". There are no em or en dashes in any changed line.
8. **Component test.** CompanyChallengeCard had none for the new block. Added tests for: awards lines, null award hidden, Top 10 collapsed then opens, the hint for non-opted members, no hint for family, and no awards without recognition.

### Checked and OK (not changed)
- **Award rules match the contract:**
  - Top is leaders[0].
  - Most improved: last month needs ≥3 logged days and this month ≥5. Otherwise this window needs ≥14 days, comparing the last 7 logged days with the first 7. Only pct > 0 counts. Ties go to the higher current average, then name.
  - Most consistent: most count-steps days > 0. Ties go to the higher metric value, then name.
  - Texas uses total steps / 200.
  - Leaders: top 10, sorted descending, ties by name.
  - All dates are UTC. The previous month is the whole calendar month before the window's start month, and January rolls back to December of the prior year.
- **Resolver is valid APPSYNC_JS.** It uses for-of over an array (`split('')`), a top-level helper function (as drawingEntrants.js does), `typeof`, `let`, `toLowerCase`/`toUpperCase`/`substring`/`endsWith`. It has no while, continue, try, throw, C-style for or regex. The existing "no rejected statements" test covers the file.
  - Sanitizing follows the contract: trim, collapse whitespace, letters plus `. ' -` only, max 24, empty means not written.
  - A non-boolean showOnBoard is ignored. Other prefs and smsOptInAt behave as before.
- **Lambda data and IAM.**
  - Works when Users rows lack prefs or firstName: the person is simply not opted in or is skipped.
  - The Users Scan now projects `firstName, #p` (prefs). IAM in lambdas/work-challenge-board/infra/deploy.sh is unchanged and still enough: Users GetItem+Scan, Adherence Query, WorkOrg Scan. No new AWS calls.
- **Other lambdas.** work-team-board, work-hr-report-monthly and work-race-weekly import shared code. Their tests and builds pass and their outputs are unchanged. hr-report now loads firstName and prefs into memory but never outputs them. None needs a redeploy for this feature.

### Not fixed (for TJ / follow-up)
- **Free-text names.** boardName can be any 24 letters, so an employee could type a coworker's name or a rude word. There is no moderation or report path. Decide whether that matters before the first client.
- **Small inference risk.** The company average, plus the values of the people who opted in, narrows down what everyone else logged. The participant count is not in the response, so it can't be solved exactly. It is weakest at exactly 5 loggers with 4 opted in.
- **Welcome email wording.** lambdas/audit-complete/src/workWelcome.ts says "They see only group totals, never a name". That is still true of employer reports, but it could add "unless you choose to show your name on the challenge board". It's a lambda deploy, so not changed here. work-one-pager ("HR gets group totals only. No names, ever.") is about the HR report and is still true.
- **Leader values are unrounded floats in JSON.** The app rounds them for display. Cosmetic.
- **Not walked at 402px in a browser by the reviewer.** It needs a signed-in At Work account on a ranked company. Walk it after deploy, using the demo company: the demo practice people have no prefs, so turn on "Show my name" on a test account to see a name.

### Test results (2026-12-16, after the fixes)
| Package | Command | Result |
|---|---|---|
| lambdas/work-challenge-board | `pnpm test && pnpm build` (+ `pnpm exec tsc --noEmit`) | 67/67 pass, build OK, tsc clean |
| lambdas/work-team-board | `pnpm test` (+ build) | 11/11, build OK |
| lambdas/work-hr-report-monthly | `pnpm test` (+ build) | 22/22, build OK |
| lambdas/work-race-weekly | `pnpm test` (+ build) | 12/12, build OK |
| infra/clientportal/cdk | `pnpm vitest run` | 159/159 pass |
| apps/clientportal | `pnpm test && pnpm build` | 731 pass, 7 fail (the known baseline: client.test.ts ×4, triggers.test.ts ×2, AuthGate.test.ts ×1), build OK; svelte-check shows no errors in changed files |
| website | `pnpm build` | OK |

### Commit summary (TJ's OK needed; never stage the two unrelated docs)
"At Work challenge: opt-in names + 3 monthly awards (Top, Most improved, Most consistent). Off by default, own company only, never family, shown only once a company has 5+ loggers. Privacy/trust/peo/work copy updated."
Files: lambdas/work-challenge-board/src/{awards.ts,awards.test.ts,board.ts,board.test.ts,data.ts,handler.ts,handler.recognition.test.ts}, infra/clientportal/appsync/schema.graphql, infra/clientportal/cdk/resolvers/upsertMyProfile.js, infra/clientportal/cdk/test/api.test.ts, apps/clientportal/src/lib/{workChallenge.ts,workChallenge.test.ts,api/generated.ts,api/operations.ts,components/CompanyChallengeCard.svelte,components/CompanyChallengeCard.test.ts,components/SettingsView.svelte,components/ShowOnBoard.svelte,components/ShowOnBoard.test.ts}, website/src/data/work.ts, website/src/pages/work.astro, website/src/pages/work/{privacy,trust}.astro, website/src/pages/work/partners/peo.astro, docs/plan/at-work-recognition-2026-12-16.md.
Do NOT stage: docs/launch/speaking/q1-2027/rollout-plan.md, docs/plan/at-work-number-one-2027.md.

### Deploy order (only on TJ's OK)
1. **AppSync schema + resolver first.** The app's new `getMyBoardPrefs` query and the `showOnBoard`/`boardName` mutation input fail GraphQL validation until this is live.
   - `bash infra/clientportal/deploy.sh` runs `pnpm cdk deploy --all --require-approval never` in infra/clientportal/cdk. Note that it deploys every stack in that CDK app.
   - Run `cd infra/clientportal/cdk && pnpm cdk diff` first, and confirm the only changes are the schema (UserPrefs/UserPrefsInput +2 fields) and the upsertProfileMergeFn code.
2. **App:** `bash apps/clientportal/deploy.sh`.
3. **Board Lambda:** `CHALLENGE_METRIC=texas bash lambdas/work-challenge-board/infra/deploy.sh`. Always pass texas, because the script defaults to steps. IAM is unchanged.
   - Steps 2 and 3 can safely swap, since older apps ignore `recognition`.
   - Afterwards, read CloudWatch for the first live call: `/aws/lambda/my4mlife-work-challenge-board`.
4. **Website:** `bash website/deploy.sh`. The copy describes names, so it goes live once the feature is live.

work-team-board, work-hr-report-monthly and work-race-weekly don't need a redeploy.
