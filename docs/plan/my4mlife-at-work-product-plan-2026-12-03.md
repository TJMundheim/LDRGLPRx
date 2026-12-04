# My4MLife at Work — product plan (2026-12-03)

Working name. PLANNING ONLY: nothing gets built until TJ says go.
Builds on: docs/plan/corporate-wellness-vertical-draft.md,
docs/plan/employer-edition-brainstorm-2026-08-05.md, docs/employer-brief/draft/_MASTER.md.
First customer: a PEO CEO with 75 client companies, open to a beta.

## The idea in one line

Everyone else tracks activity. We track what the activity protects: your mind.
Every familiar wellness feature feeds one number, the MindSpan Score, and when a
number is off there is a physician-led path to fix it, not a "see your doctor" message.

## Part 1: Table stakes (what HR expects to see)

| Feature HR expects | What we have today | Gap |
|---|---|---|
| Health risk assessment | MindSpan 20-question assessment + score | Neutral-voice workplace variant, company code |
| Mental-health screen | ConnectedMind (link-only, private report) | Christian's dedicated link (comes last) |
| Step tracking | App logs daily steps, 10k-step action | Apple Health / Google Fit sync |
| Biometrics | App: weight, waist, BP, pulse, oxygen; baseline + weekly | Lab values (A1C, cholesterol) as entry fields |
| Labs | Screening ladder defined (free / insurance-covered / cash-pay) | Lab-ordering partner for at-home or walk-in A1C + lipids |
| Challenges and games | Daily actions, streak-style logging | Team step challenge, company leaderboard (opt-in), badges |
| Education library | Book, Logbook, Monday Zoom, talk deck | Workplace edition of book + Logbook |
| Rewards | None | Employer-funded points or rewards (not our discounts) |
| HR dashboard | None | Aggregate-only report, hidden below ~10 people |
| Privacy | Consent stages, PHI kept off contact lists | Plain-language "your employer never sees your data" page |

## Part 2: The edge (why we are not a wannabe)

1. **One outcome number.** Competitors report participation ("62% logged steps").
   We report the company's average MindSpan Score moving over time. HR gets a
   brain-health trend, not a login count.
2. **Every metric is a brain metric.** The 2024 Lancet Commission names 14
   modifiable risk factors behind roughly 45% of dementia cases: high blood
   pressure, diabetes, high LDL cholesterol, inactivity, obesity, smoking,
   excess alcohol, depression, social isolation, hearing loss, vision loss,
   head injury, air pollution, less education. Steps, BP, A1C and cholesterol
   are already on that list. We show each employee a "Brain Risk Map": the same
   numbers every program tracks, explained as what they mean for their mind.
3. **Structured beats self-guided.** US POINTER (JAMA 2025): a structured
   program beat a self-guided one. Competitors hand out an app. We run a
   12-week voyage with a weekly Zoom, a Logbook and a baseline plus identical
   weekly measurements.
4. **A clinical path behind every number.** High A1C or weight → GLP-1 review.
   Gut, sleep, testosterone, ED → existing Rx lanes. Charged only on physician
   approval. This is also the revenue engine (employer pays little; employees buy).
5. **Caregivers.** Many midlife employees are caring for an aging parent. A
   caregiver track (education + "help your parent start too") is something
   step-challenge platforms don't offer, and it cuts absenteeism.
6. **Dr. TJ in the room.** Kickoff lunch-and-learn from the existing talk deck
   ("No pitch from the stage."). Platforms send a login email; we send a person.

## Part 2b: Back-end monetization (TJ 2026-12-03)

Employers pay little or nothing up front, so employee purchases fund the program.
TJ: every action and every educational tool carries a subtle guide back to the
support tools (GLP-1s, peptides, gut repair, environmental changes); be a little
aggressive about getting them there when appropriate, without looking like selling.

**The rule: one earned next step.** Every surface ends with ONE "your next step"
card, picked by the employee's own data. No banners, no several offers at once,
no countdowns, no discount bait.

| Surface | Trigger (employee's own data) | Next step it points to |
|---|---|---|
| MindSpan results | Top-3 factors | The matching solution for factor #1, then #2, #3 |
| Brain Risk Map: A1C, weight, waist | A1C ≥ 5.7, or waist/weight above target | GLP-1 (/go/glp-1), charged only on approval |
| Brain Risk Map: BP | Above 130/80 | Free consult |
| Gut / mood / brain fog answers | Gut factor in top 3 | Gut repair kit |
| Sleep (counts + assessment) | Sleep under 7 h average | Sleep solution |
| Energy, recovery, skin | Assessment answers | Push Patch (peptides) |
| Environment lessons | Any environment lesson finished | Environmental tools (light, air, water) |
| Step challenge | Plateau or finish | Strength / movement protocol, then the factor-matched product |
| Weekly Zoom + emails | Week's topic | That topic's tool, linking to a my4mlife.com page (never Amazon in email) |
| HR report | Company-level heat map | "Lunch-and-learn on the top risk" (Dr. TJ) |

**How it stays subtle:**
- The card reads like the educator talking: "Here's what helps with this," then
  one link. It sits after the useful content, never in front of it.
- It only appears when the data says it fits. Someone with healthy numbers sees
  a "keep it up" card instead. That restraint is what makes the cards trusted.
- The path is short: straight to the order page or the free consult, with
  "charged only if the physician approves" where it applies.
- Privacy is a selling point: the employer never sees who bought what.

**What we measure (internal only):** card shown → clicked → ordered, by
surface and by company code, so we learn which surfaces earn revenue.

## Part 2c: The account belongs to the employee (TJ 2026-12-03)

Any employee who signs up gets **personal access that they keep even after
they leave the company.**
- The company code is a tag on the person's account. It is not an access gate.
  Leaving the company never locks, deletes or downgrades the account, history,
  Logbook or results.
- On leaving, the person simply drops out of that company's aggregate numbers
  and challenge team. Anything the employer paid for, such as rewards, stops.
  The free program and everything they built stays theirs.
- The employer can never delete or see an employee's account. Removing someone
  from a roster only removes the company tag.
- If the person joins another participating company, their tag moves there.
- Selling point: "It's yours. It goes with you." This is also back-end revenue
  that outlives the employer contract.
- Build note: no feature may check "is this person still employed" before
  showing them their own data. Roster import (Phase 3) must only add or remove
  tags, never accounts.

## Part 3: Build plan

**2026-12-04 (TJ):** employees get a year-round weekly and monthly drip of baby steps, not a 12-week stop.
See docs/plan/my4mlife-at-work-year-round-2026-12-04.md (theme calendar, reuse vs build, Phases A–C).

### Phase 1: PEO beta (target: ready in ~30–45 days of TJ's go, mostly reuse)
1. `/work` (or `/employers`) page for companies + one page the PEO can hand to its clients.
2. Company-code signup → workplace MindSpan → results.
3. ConnectedMind step on results, built to their guidelines now: plain link, URL
   untouched, no framing or embedding, 988 crisis line beside it. Hidden until
   Christian sends the link (one-line switch).
4. App: add A1C + cholesterol entry fields and the Brain Risk Map view.
5. One company step challenge: team totals, opt-in leaderboard.
6. HR report: monthly aggregate (participation, average MindSpan, risk-factor
   heat map), nothing shown below ~10 people. First one assembled by hand.
7. Kickoff talk for each beta company.

### Phase 2: after the beta proves engagement
- Apple Health / Google Fit step sync (the iOS app already exists for Count Yourself Skinny).
- Lab-ordering partner (A1C + lipids), results flow into the Brain Risk Map.
- Rewards: employer-funded points.
- More challenges (sleep week, hydration, walking meetings).
- Live HR login.

### Phase 3: scale
- Roster import, single sign-on, security certification (SOC 2), multi-PEO admin, broker channel.

## Open decisions for TJ
- Name (working: My4MLife at Work).
- Price per employee per month: $0 wedge vs $3–6.
- Co-brand vs the PEO's own brand.
- Employee pricing vs the no-discount rule.
- Who funds rewards (employer vs none in beta).
- Lab partner (at-home kit vs walk-in lab).
