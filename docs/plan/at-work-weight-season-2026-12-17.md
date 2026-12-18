# Plan: At Work "% Lost" Weight Season

## Context
TJ approved a weight-loss competition for At Work on 2026-12-17. The rules:
- Rank people by % of body weight lost, never pounds per person.
- The headline is the company total ("Fidelity Title has lost 312 lbs together").
- No pace cap.
- Each season is 90 days and seasons repeat.
- Names are opt-in, the same as the steps board.
- There are three awards: Top % lost, Most consistent weigh-ins, and Held it off. Held it off is judged at day 180.
- After a weigh-in, a person who has stalled sees one quiet next step: the GLP-1 page or a free consult. It never appears on the board.

The race board stays exactly as it is. The weight season is a second card beside it.

## Decisions filled in by Claude (TJ can change any of them)
- **Data.** A new weekly weigh-in writes Adherence rows `YYYY-MM-DD#count-weight`, with value = lbs, 70–700, one decimal allowed. This is the same store the steps board reads.
  - The old Logbook `vitalsLog` weight field is left as it is.
- **Seasons.** 90-day blocks anchored to 2027-01-01:
  - S1 = Jan 1–Mar 31
  - S2 = Apr 1–Jun 29
  - and so on.
  - Everyone shares the same season, so January demos line up.
- **Person % lost.** (first weigh-in in the season − latest weigh-in up to today) ÷ first weigh-in.
  - It needs at least 2 weigh-ins at least 7 days apart. A gain shows as 0%, never as a negative number.
- **Company headline.** The net pounds lost by everyone in the company with at least 2 weigh-ins, shown as "X lbs together". Below 0, the line reads "Season under way".
  - It appears once 5 or more people have weighed in. This is MIN_PARTICIPANTS, reused.
  - Also shown: the company's average % lost.
- **Company ranking.** Companies in the same PEO are ranked by average % lost, with 5 or more participants each, as on the race board.
- **Awards** (opted-in people only, company ranked, never for family/spouse callers):
  - **Top % lost:** the highest % this season.
  - **Most consistent:** the most distinct weeks with a weigh-in this season.
  - **Held it off:** shown from day 180, which is the start of the season after next.
    - It goes to people whose latest weigh-in on or before day 180 is at or below their weight at the end of the season they lost in. They must have lost at least 1% in that season.
    - The board labels it with that season's name.
- **Board response** carries no weights. Each person shows only `{ name, pct }`, and the company shows only `{ lbsTogether, avgPct, rank }`.
- **Next step** (app only):
  - If a person has 3 or more weigh-ins over 21 days or more and the latest is not below the one from 3 weeks earlier, show one card:
    - "Stuck? Ask about our weight program" pointing to /go/glp-1
    - plus "Talk it through free" pointing to /consult
  - The card is limited to once per week, and it is shown to spouses too.
- **The HR report and the Monday email stay OFF and unchanged.**

## Tasks

### [P1] TEST: season math  [parallel]
model: sonnet
Create `lambdas/work-weight-season/src/season.test.ts` (Vitest) covering these functions:
- `seasonFor(dateISO)`: S1 = 2027-01-01..2027-03-31, S2 starts 2027-04-01, and every block is 90 days. Dates before 2027 map to a "preseason" block, 2026-10-03..2026-12-31.
- `personPct(rows)`: needs at least 2 weigh-ins at least 7 days apart. A gain gives 0, and the result is rounded to 1 decimal.
- `lbsTogether(people)`: the net total.
- `consistentWeeks(rows)`: distinct ISO weeks.
- `heldItOff(prevSeasonRows, laterRows, day180ISO)`: follows the rule in Decisions.
- Rows dated after today are ignored.
✓ DONE WHEN: `pnpm --dir lambdas/work-weight-season vitest run season.test.ts` runs and fails only because `season.ts` is missing.

### [P1] TEST: weigh-in count field  [parallel]
model: sonnet
In `apps/clientportal/src/lib/counts.test.ts`, add tests that:
- `parseCountInput('weight', '182.4')` returns 182.4.
- 69 and 701 are rejected.
- `countFieldsFor('work')` is unchanged, because the weigh-in is weekly, not daily.
- A new `WEIGH_IN_FIELD` exports actionId `count-weight`.
✓ DONE WHEN: the new tests fail and no existing tests fail.

### [P2] IMPL: season.ts + data.ts + handler.ts  [sequential after P1 season test]
model: sonnet
Build `lambdas/work-weight-season` by copying the work-challenge-board pattern: package.json, tsconfig, esbuild, the same JWT claims.sub identity, the orgLookup registry, usersInPeo (firstName + prefs), and the same opt-in `optedIn()`.
- Read `count-weight` rows for the season (and for the season two back, for Held it off).
- Return `{ season, company: { lbsTogether, avgPct, rank, participants }, leaders: {name,pct}[] (≤10, opted-in), awards: { top, consistent, heldItOff } } | null`.
- Never return a weight. Keep every file under 100 lines.
✓ DONE WHEN: `pnpm --dir lambdas/work-weight-season vitest run` exits 0, plus a handler test asserting that no response key contains a raw weight.

### [P2] IMPL: weigh-in field  [sequential after P1 weigh-in test]
model: sonnet
In `apps/clientportal/src/lib/counts.ts`:
- Add `WEIGH_IN_FIELD` (key 'weight', actionId 'count-weight', unit 'lbs', 70–700, decimal).
- Extend parseCountInput so it accepts 'weight'.
- Do not add the field to `countFieldsFor`.
✓ DONE WHEN: `pnpm --dir apps/clientportal vitest run src/lib/counts.test.ts` exits 0.

### [P3] TEST+IMPL: WeightSeasonCard + weekly weigh-in  [sequential after P2]
model: sonnet
Tests first, then `apps/clientportal/src/lib/workWeight.ts` (fetch plus view model, using the `/api/work/weight-season` path on the same API base as workChallenge.ts) and `components/WeightSeasonCard.svelte`. The card shows:
- the headline "{Company} has lost {X} lbs together"
- average %
- rank
- a "Weigh in this week" input that writes `count-weight` for today
- awards and a collapsible Top 10 (percent only)
- the opt-in hint "Want your name on the board? Turn it on in Settings."

Mount the card under CompanyChallengeCard for the work track only. Use the same states as the existing card for "not ranked yet" and errors. The layout must not overflow at 402px.
✓ DONE WHEN: the new component tests pass and `pnpm --dir apps/clientportal build` exits 0.

### [P3] TEST+IMPL: stalled next-step card  [sequential after P2]
model: sonnet
Tests first, then a pure `stalledWeighIn(rows, todayISO)` function and a small card component.
- The card links to /go/glp-1 ("Stuck? Ask about our weight program") and /consult ("Talk it through free").
- It is shown at most once a week (localStorage key).
- It never appears in the board response or in the HR report.
✓ DONE WHEN: the new tests pass.

### [P3] Deploy script + route  [sequential after P2 lambda]
model: sonnet
Write `lambdas/work-weight-season/infra/deploy.sh`, mirroring work-challenge-board's deploy.sh:
- the same role pattern
- a least-privilege IAM policy covering exactly the tables and indexes data.ts calls
- the `GET /api/work/weight-season` route on API v9svm8ds74 with the same JWT authorizer

Do not run it.
✓ DONE WHEN: `bash -n` passes on the script, and a written diff of the AWS calls in data.ts against the IAM actions shows a 1:1 match.

### [P3] Website privacy copy  [parallel]
model: haiku
Add one plain sentence to `website/src/pages/work/privacy.astro` (the "sees" list) and to the trust.astro FAQ:
- The weight season shows the company total and each opted-in person's percent, never anyone's weight.
- The employer never sees anyone's weight.

Follow all copy rules: no age ranges, never "coming soon", never "workbook".
✓ DONE WHEN: `pnpm --dir website build` exits 0, and grep finds the new sentence in both pages.

### [P4] Demo practice weigh-ins  [no-delegate: live data write needs TJ's OK, run by orchestrator]
After TJ says yes, write weekly `count-weight` rows for demo-practice-1..5. Weights run from Dec 2026 through Mar 2027, with mixed results:
- one person stalls
- one person gains
- the leader is about 6% down by March

Because only days up to today count, the board fills in week by week.
✓ DONE WHEN: a direct invoke as demo-practice-1 returns a ranked season with 3 awards.

### [REVIEW] Code Review  [sequential — runs last]
model: opus
- [ ] Tests green in the new lambda, the app and the website build
- [ ] No response or log line contains a raw weight
- [ ] Spouse/family callers get no names
- [ ] IAM matches the code calls
- [ ] Every lambda file is under 100 lines
- [ ] No unused imports
- [ ] No secrets committed
- [ ] No customer names in the repo
- [ ] Walked at 402px
- [ ] Commit to main, with no deploy until TJ says "Yes, deploy"

✓ DONE WHEN: every checklist item is checked and the work is committed to main (this repo uses no PRs).

## Result (built 2026-12-17, deployed 2026-12-18 except the HR report, step 5)
Built test-first by subagents, reviewed by Opus. Tests: weight-season 29/29, challenge-board 73/73, team-board 12/12, hr-report 24/24, race-weekly 12/12, points-scorer 9/9, cdk 163/163, app 757 pass + the 7 known flakes; app, lambda and website builds OK.

Review fixes:
- `count-weight` added to the recordAdherence resolver allow-list. Without it every weigh-in would have been rejected, so it needs the CDK deploy.
- The stalled check now compares against the latest weigh-in −21 days.
- The HR report daily % ignores `count-weight` (new `daily.ts`).
- Home "Update today's counts" ignores weigh-ins.
- WorkOrg IAM is Scan only.

Deploy order when TJ says yes:
1. `bash infra/clientportal/deploy.sh` (after `pnpm cdk diff`): resolver allow-list.
2. `bash lambdas/work-weight-season/infra/deploy.sh`: new route GET /api/work/weight-season.
3. `bash apps/clientportal/deploy.sh`
4. `bash website/deploy.sh`
5. Optional: `bash lambdas/work-hr-report-monthly/infra/deploy.sh` (the report is still OFF).
6. Then the practice weigh-ins (scratch script, 85 rows, Dec 3 2026 to Mar 26 2027).

Left as is:
- A weekly weigh-in counts as one of the daily actions for participation points.
- The company total is a whole-pound number (approved headline).
