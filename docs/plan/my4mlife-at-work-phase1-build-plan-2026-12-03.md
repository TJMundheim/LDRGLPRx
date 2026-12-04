# Plan: My4MLife at Work — Phase 1 (PEO beta)

## Context
A free-to-employer workplace edition for TJ's PEO beta (75 client companies): company-code signup,
MindSpan, ConnectedMind step, Brain Risk Map, company-vs-company step challenge and an aggregate HR
report. Revenue comes from one data-triggered "next step" card on every surface
(product plan: docs/plan/my4mlife-at-work-product-plan-2026-12-03.md, Part 2b).
**Status: AWAITING TJ APPROVAL. Build nothing until TJ says go. Deploy nothing without TJ's OK.**

Repo rules that bind every task: commit straight to `main` (no branches, no worktrees, no PR);
never stage docs/launch/speaking/q1-2027/rollout-plan.md; pnpm only; Lambdas esbuild + under 100 lines;
deploys only through deploy scripts, only after TJ's OK; compounded GLP-1 (never "FDA-approved");
"GLP-3 · Reta"; no Amazon links in email; no "coming soon"; employer never sees an individual.

What exists (lookup 2026-12-03): assessment.astro (20 Qs, `selectTop3`, `CONNECTEDMIND_URL` line 315,
hidden ConnectedMind block + 988 line, `src` param only); audit-complete Lambda (Contact `source`,
`tags`, consent; `getRecommendedRx` for the email); app vitals (sys/dia/pulse/spo2/weight/waist,
baseline + 12 weeks), steps in counts.ts (individual only); CTA components `MiniTwoPaths`,
`RxConsultCTA`; PostHog on every page; no team/org/employer code anywhere; no /employers page.

## Tasks

### [P1] TEST: next-step picker  [parallel]
model: sonnet
Create `packages/next-step/src/pick.test.ts` (new pnpm workspace package `@my4mlife/next-step`, added to
pnpm-workspace.yaml). Assert `pickNextStep(input)` returns exactly ONE card `{id, title, body, href, surface}`
or a "keep it up" card. Cases: top factor gut → gut repair href; A1C 6.0 → /go/glp-1; waist above target → /go/glp-1;
BP 142/90 → /consult; sleep avg 5.8 h → sleep solution; energy/recovery answers → /go/push-patch;
environment lesson done → /solutions/environment; all healthy → keep-it-up card with no product href.
Assert no card text contains "FDA-approved", "retatrutide", "coming soon", discount wording (regex `/\d+%\s*off|\$\d+\s*off/i`), or an amazon.com href.
✓ DONE WHEN: `pnpm --filter @my4mlife/next-step test` runs and the new tests fail only for the missing implementation

### [P1] TEST: company-code capture on the assessment  [parallel]
model: sonnet
In website tests, assert a helper `readOrgCode(url, storage)` reads `org` (or path `/work/<code>`), lowercases it,
accepts only `[a-z0-9-]{2,32}`, keeps it in sessionStorage `my4m_org`, and that the audit-complete POST body
includes `org` when present and omits it when absent. Assert the existing `src` behavior is unchanged.
✓ DONE WHEN: `pnpm --filter website test` shows the new tests failing only for the missing helper

### [P1] TEST: audit-complete writes the org tag  [parallel]
model: sonnet
In `lambdas/audit-complete/src/handler.test.ts`, assert: a known org code (from a new `src/orgs.ts` registry:
code → company name, PEO id) writes `orgCode` + `peoId` to Contact and Users; an unknown code is ignored
(no write, no error); no org → today's behavior byte-for-byte; scores never land on Contact.
✓ DONE WHEN: `pnpm --filter audit-complete test` shows only the new tests failing

### [P1] TEST: ConnectedMind step follows their linking guidelines  [parallel]
model: haiku
Website test on assessment.astro output: the ConnectedMind link is a plain `<a>` (no iframe/embed), its href equals
`CONNECTEDMIND_URL` exactly (nothing appended, not even `src` or `org`), opens in a new tab with `rel="noopener"`,
the 988 line sits beside it, and the block stays hidden while the URL is empty. No wording implies endorsement.
✓ DONE WHEN: `pnpm --filter website test` runs these tests (pass or fail recorded)

### [P2] IMPL: next-step picker  [sequential after P1 picker test]
model: sonnet
Build `packages/next-step/src/pick.ts`: pure function, no I/O. Input: MindSpan top-3 slugs, optional vitals
(A1C, LDL, sys/dia, waist, weight, sleep avg), finished lessons, surface name. Rules table from the product plan
Part 2b, as data (one array), first match wins, factor #1 before #2 and #3. Copy is educator voice: "Here's what helps
with this," one link. Charge-on-approval line on GLP-1 and Push Patch cards. Export the rules table for reuse.
✓ DONE WHEN: `pnpm --filter @my4mlife/next-step test` exits 0

### [P2] IMPL: company-code capture  [sequential after P1 capture test]
model: sonnet
Add `readOrgCode` to the assessment script (beside `eventSrc`, ~line 329), store `my4m_org`, send `org` in the
`/api/audit-complete` POST (~line 825). Add `website/src/pages/work/[code].astro` that sets the code and forwards to
the assessment with a workplace welcome line. Do not touch `src` handling.
✓ DONE WHEN: `pnpm --filter website test` exits 0 and `pnpm --filter website build` exits 0

### [P2] IMPL: audit-complete org tag  [sequential after P1 org test]
model: sonnet
Add `src/orgs.ts` (registry; beta codes filled when TJ sends the company list) and write `orgCode`/`peoId` with
additive attributes in `contact.ts` and `seedUserProfile`. Keep handler changes small; no new Lambda.
✓ DONE WHEN: `pnpm --filter audit-complete test` exits 0

### [P2] IMPL: ConnectedMind step  [sequential after P1 ConnectedMind test]
model: haiku
Fix whatever the P1 test caught (most of the block exists). Leave `CONNECTEDMIND_URL = ''` until Christian sends the link.
✓ DONE WHEN: `pnpm --filter website test` exits 0

### [P3] TEST: next-step card on results + tracking  [sequential after P2 picker]
model: sonnet
Website test: results view renders exactly one next-step card from `pickNextStep(top3)` below the score explanation
(never above it), and clicking it fires PostHog `next_step_click` with `{surface, cardId, org}` and no email/name.
A `next_step_shown` event fires once per view.
✓ DONE WHEN: new tests exist and fail only for the missing card

### [P3] IMPL: next-step card on results  [sequential after test above]
model: sonnet
New `website/src/components/NextStepCard.astro` (reuses MiniTwoPaths styling). Mount on assessment results.
Wire the two PostHog events.
✓ DONE WHEN: `pnpm --filter website test` exits 0

### [P3] TEST: app lab fields + Brain Risk Map  [sequential after P2 picker]
model: sonnet
Clientportal tests: schema gains A1C and LDL as baseline + end-of-week-12 values (labs are the one exception to the
weekly-identical rule; TJ to confirm); `brainRiskMap(member)` returns the 14 Lancet 2024 factors, each with status
known/unknown/flagged and at most ONE next-step card overall (from `pickNextStep`), healthy members get keep-it-up.
✓ DONE WHEN: `pnpm --filter clientportal test` shows only the new tests failing

### [P3] IMPL: app lab fields + Brain Risk Map  [sequential after test above]
model: sonnet
Add the fields to schema.ts and MissionControl measurement entry; add `BrainRiskMap.svelte` (plain list, educator
copy, one card at the bottom). Use `@my4mlife/next-step`. No product names in factor rows; the card carries the link.
✓ DONE WHEN: `pnpm --filter clientportal test` exits 0 and `pnpm --filter clientportal build` exits 0

### [P3] TEST: company-vs-company step challenge  [sequential after P2 org tag]
model: sonnet
Tests for a thin Lambda `lambdas/work-challenge-board` (under 100 lines): given step rows tagged with orgCode for a
challenge window, returns companies ranked by average steps per participant; a company with fewer than 5 participants
shows as "warming up" with no number; no person-level data in the response; same PEO only.
✓ DONE WHEN: `pnpm --filter work-challenge-board test` shows only the new tests failing

### [P3] IMPL: step challenge board  [sequential after test above]
model: sonnet
Build the Lambda + `infra/deploy.sh` (not run). Steps already saved by counts.ts; copy orgCode onto the member
profile so rows can be grouped. App card "Your company: #4 of 22" plus the step-challenge next-step card on finish.
✓ DONE WHEN: `pnpm --filter work-challenge-board test` exits 0 and `pnpm --filter clientportal test` exits 0

### [P3] TEST: HR aggregate report  [sequential after P2 org tag]
model: sonnet
Tests for `infra/scripts/work-hr-report.mjs`: per org code, outputs participation, average MindSpan, band split,
top-3 factor heat map, challenge rank; any group under 10 people prints "Not enough participants yet"; output never
contains names, emails, or individual scores; purchases never appear.
✓ DONE WHEN: `node --test infra/scripts/work-hr-report.test.mjs` shows only the new tests failing

### [P3] IMPL: HR aggregate report  [sequential after test above]
model: sonnet
Build the script (dry-run default, `--org CODE`, writes an HTML file to a chosen folder). Ends with one company-level
next step: "Lunch-and-learn on your top risk with Dr. TJ."
✓ DONE WHEN: `node --test infra/scripts/work-hr-report.test.mjs` exits 0

### [P3] /work employer page + PEO one-pager  [parallel with other P3 tasks]
model: sonnet
`website/src/pages/work.astro`: the edge (one number, Brain Risk Map, structured program, clinical path, caregivers,
Dr. TJ kickoff), privacy line "Your employer never sees your data", pilot-call form → /consult-style capture with
source `work`. Plus a printable one-pager. Working name and NO price until TJ decides. Footer link.
✓ DONE WHEN: `pnpm --filter website build` exits 0 and TJ has approved the copy in chat

### [P3] Kickoff talk: workplace closing slide  [parallel]
model: sonnet
In docs/talk, add a workplace variant closing slide: QR to `/work/<code>?src=talk-<code>`. Rebuild with the existing
build script. "No pitch from the stage."
✓ DONE WHEN: the rebuilt deck file exists and shows the new slide

### [P4] Deploy (only after TJ's OK)  [sequential after all P3]
model: sonnet  [no-delegate: needs TJ's in-chat OK first]
Order: audit-complete deploy.sh → website deploy → clientportal deploy → work-challenge-board deploy.sh.
Smoke: `/work/test-co` assessment run writes orgCode on a test contact; results show one card; PostHog events land.
✓ DONE WHEN: smoke checks pass and no Lambda errors in the 15 minutes after deploy

### [REVIEW] Code review  [sequential — runs last]
model: opus
- [ ] `pnpm lint` passes
- [ ] All tests green (website, clientportal, audit-complete, next-step, work-challenge-board, report script)
- [ ] No unused imports or dead code introduced
- [ ] No secrets or env values committed
- [ ] No banned strings (FDA-approved, retatrutide, coming soon, Amazon links in email)
- [ ] Commit message on `main` written with summary and test plan (repo rule: no PR)
✓ DONE WHEN: all checklist items checked and the commit is pushed to origin/main

## What TJ must supply or decide before build
1. Go-ahead on this plan.
2. Beta company codes (names of the first companies, or let the PEO pick codes).
3. Labs as baseline + week-12 only (exception to the weekly rule)? Recommended yes.
4. /work page copy approval (working name, no price shown until decided).
