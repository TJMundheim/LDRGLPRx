# Plan: My4MLife at Work — build it all (TJ 2026-12-05)

## Context
TJ answered the strategy memo (docs/plan/at-work-competitive-analysis-and-site-outline-2026-12-05.md) and said "Build it all." B2B full out: PEOs **and** direct employers. Free 90-day pilot, unlimited employees. Beta companies pay $0 per employee, **never published**. Spouses and partners always welcome. Co-brand with any PEO or employer. Full incentives. Keep everything already built. Deploys still need TJ's separate OK. Outreach stays draft-only until TJ says "send".

## Decisions applied (TJ 2026-12-05)
| Question | TJ's answer | How the site says it |
|---|---|---|
| Price | $0 per employee for beta; don't publish | "Free pilot." No dollar figure anywhere. |
| Pilot | 90 days, unlimited employees | "Free 90-day pilot. Every employee can join." |
| Family | Spouses always welcome | "Spouses and partners join free, any time." |
| Co-brand | Any PEO or employer | "Your logo beside ours" on partner + launch pages; launch kit takes a logo. |
| Market | PEOs + direct employers | Employer pages speak to any employer; partner pages for PEOs and brokers. |
| Incentives | Full incentives | Participation rewards: employer picks and funds the reward; My4MLife tracks milestones and delivers it, so the employer still never sees a name. (Default design; TJ can change.) |
| Competitors | Take every proven practice | All practices borrowed; copy written in our voice. |
| Marketing | B2B full out; keep DTC live, no B2C spend | Talks and books speak to business owners. |

## Waves
Wave A (parallel): A1 shared scaffolding · A2 B2B rollout kit (docs only) · A3 app additions plan.
Wave B (parallel, after A1): B1–B6 pages and employer tools, each agent owns its own files and test file.
Wave C (after B): backend (forms, monthly HR report, incentives ledger, team challenges), then review.

### [A1] Shared At Work scaffolding  [parallel]
model: sonnet
WorkLayout (logo bar + employer sub-nav + tagline band + fine print), `website/src/data/work.ts` (one source for privacy rules, pilot terms, program shape, differentiators, incentives), `WorkLeadForm.astro` (the pilot form, reusable, with an "interest" choice: pilot / help me decide / partner / talk / launch kit), refactor /work to use them. email-sender accepts `work-partner` and `work-talk`.
✓ DONE WHEN: `pnpm vitest run tests/work-*.test.ts` in website and email-sender tests exit 0.

### [A2] B2B rollout kit  [parallel]
model: sonnet
docs/launch/at-work-b2b/: target lists (PEOs, brokers, direct employers, business-owner rooms), 90-day rollout with weekly numbers, outreach drafts (PEO, broker, employer, booking a business-owner talk) — drafts only, business-owner talk re-angle outline.
✓ DONE WHEN: the folder holds README, targets, rollout, outreach drafts, talk outline.

### [A3] App additions plan  [parallel]
model: sonnet
Read apps/clientportal and its AppSync schema; write docs/plan/at-work-app-additions-2026-12-05.md: then-vs-now, milestone badges, incentive points, help-my-parent + spouse invite cards, team challenges, 2-minute lessons, opt-in texts; TDD tasks with files.
✓ DONE WHEN: the plan file exists with TEST/IMPL pairs naming real files.

### [B1] How it works, Program, MindSpan Score  [after A1]
### [B2] Reporting (live sample report), Trust Center, Science  [after A1]
### [B3] Launch (+ launch kit generator), Pilot (+ pilot planner + program calendar), Incentives  [after A1]
### [B4] Partners (PEO, brokers), Talks, Caregivers, FAQ, problem pages, Resources (playbook)  [after A1]
### [B5] Employee: welcome, family (spouse + parent), join update  [after A1]
### [B6] /work home made richer + cost-of-doing-nothing calculator  [after A1]
model: sonnet each. Each page has a vitest file asserting voice, banned strings, tagline, no price figure.
✓ DONE WHEN: each agent's tests pass and `pnpm build` in website exits 0.

### [C1] App additions build  [after A3]  model: sonnet
### [C2] Monthly HR report Lambda + deploy script (not deployed)  [after A1]  model: sonnet
### [C3] Incentives ledger + reward delivery queue  [after A3]  model: sonnet

### [REVIEW] Code review  [runs last]
model: opus
- [ ] website, email-sender, clientportal tests green; website build passes
- [ ] no price figure, banned strings, or competitor names on public pages
- [ ] employer/employee voice kept apart
- [ ] nothing deployed; nothing sent
✓ DONE WHEN: all checked, committed and pushed to main.

## Not buildable without a customer or vendor (planned, not faked)
SSO and HR-system import (needs the first customer's identity provider), SOC 2 (an audit, not code), device sync (rides the CYS iPhone app), Spanish (needs translation review), MindSpan at Work Index (needs enough companies). The site never claims these until they're real.

## Books on the back end (TJ 2026-12-05)
Every employee who joins gets *Still You*, the At Work employee book. Tie the books in on the back end:

- **[D1] Book delivery on join**
  - Sign-up (audit-complete, programTrack 'work') sends the welcome email with a private link to the *Still You* PDF, kept in s3://my4mlife-digital-fulfillment/ behind a signed link. The link is to a my4mlife.com page, never Amazon.
  - The app shows a "Your book" card.
  - A print copy comes through the company's bulk order (insert card + QR).
- **[D2] Lessons point to chapters:** each 2-minute lesson ends with "Read more: *Still You*, chapter N." Map this once the book is rewritten to match the site.
- **[D3] Other books:**
  - *Count Yourself Skinny* drives weeks 1–12, and its iPhone app is a tie-in.
  - *Begin with the End in Mind* is the year-round model and is offered at week 18.
  - *The Uninsured Decade* goes to the business owner and HR (employer side only).
- **Order:** website first, book follows. *Still You* is rewritten to match the finished site before D1 goes live. Until then, D1 ships the current draft only if Dr. TJ approves.
