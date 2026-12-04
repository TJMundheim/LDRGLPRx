# My4MLife at Work — year-round, baby steps (2026-12-04)

PLANNING ONLY. Nothing gets built until TJ says go. Deploy nothing without TJ's OK.

**TJ (2026-12-04):** for employees it is not a 12-week program that stops. It is a weekly and monthly drip of small
lifestyle changes over a year or more. Blend the 12 weeks with Count Yourself Skinny's simplicity and baby steps.
Reuse what we built, and build new pieces where needed. This covers the employee side of the site and app.

Extends: docs/plan/my4mlife-at-work-product-plan-2026-12-03.md (Phase 1 is built and not deployed).

## What the others do, and where they fall short

Year-round platforms run a similar playbook:
- **Year-round shape** (Wellable, CoreHealth, Personify Health, formerly Virgin Pulse):
  - a calendar of monthly themes;
  - challenges that last a few weeks and repeat;
  - a daily tip or habit nudge;
  - one health check a year;
  - points that reset every year.
- **The proven cadence: CDC's Diabetes Prevention Program.** It runs a full year: weekly sessions for six months, then monthly sessions. Omada and Noom use a one-year enrollment with a weekly lesson.

Where they fall short:
- **Generic content.** CoreHealth's own blog blames weak relevance when a launch fails.
- **They count logins, not health.** The Illinois workplace wellness trial, a controlled study of about 4,800 employees, saw 56% participation and no change in biometrics at 12 or 24 months.
- **Points fatigue.** People chase a yearly reward instead of building a habit.

**Our edge on all three:**
- Each person's weekly step is picked from their own MindSpan top three.
- We measure habits kept and numbers moved, not logins.
- No points. We count weeks kept and years kept.

Sources:
- Wellable continuous programs: wellable.co/wellness-platform/continuous-programs
- CDC National Diabetes Prevention Program: cdc.gov/diabetes-prevention/hcp/lifestyle-change-program/program-details.html
- Illinois workplace wellness trial: nber.org/papers/w24229
- Vitality points: vitality.co.uk/support/vitality-programme

## The shape: one small thing a week, for years

The CYS rule applies to everything: **keep last week's step and add one tiny thing.** Never two new things in one week. Never miss twice.

| Rhythm | What the employee gets | Time it takes |
|---|---|---|
| **Daily** | The five boxes from CYS (steps, light, water, sleep, an optional eating window), each one tap, plus the streak. Optional. | 10 seconds |
| **Weekly (Monday)** | **This week's one thing:** one baby step, why it protects your mind, how to do it. Email plus an app card. | 2 minutes to read |
| **Weekly (Wednesday)** | The weekly group session (the existing Zoom). Optional, always open. | 45 minutes, optional |
| **Weekly (Sunday)** | The **4M Weekly Check**: four taps, one per pillar (the same check as in the book). | 1 minute |
| **Monthly** | One **theme** for the month. Its four weekly steps follow the theme. Some months add a company challenge. | — |
| **Quarterly** | A 4-week **company challenge** (steps, sleep, water, strength) and a **MindSpan retake** with your trend line. | — |
| **Yearly** | **Your Year:** labs re-checked (A1C, cholesterol), an updated Brain Risk Map, an anniversary summary. | — |

**Months 1 to 3 = the first voyage.** The existing 12 weekly Moves stay exactly as built, as the on-ramp. Week 13
starts the year-round rhythm instead of hitting a dead end.

**How it tapers (DPP model):**
- **First 6 months:** a weekly step plus a gentle nudge to the group session.
- **Months 7 to 12:** the weekly step stays at 2 minutes, and the group session becomes "drop in anytime."
- **Year 2 on:** the same twelve monthly themes come back with "level two" steps, so it never repeats word for word.
- **Opt-in at any time:** a monthly summary only, for people who want fewer emails.

### Year 1 monthly theme calendar (draft for TJ)

Each month maps to the 4M, and to one Lancet risk factor where it fits. The "next step" column is the one card the
picker may show **only when the person's own data fits** (Part 2b rule).

| Month | Theme | Pillar | Sample baby steps | Next step, only when data fits |
|---|---|---|---|---|
| Jan | Fresh start: your why | Motivate | Name the face; write the 4-sentence why; pick your time slot | — |
| Feb | Heart month: know your pressure | Mitigate | Find your last BP; check it at a pharmacy; 5 minutes of slow breathing | BP ≥130/80 → free consult |
| Mar | Gut and brain | Mitigate | 32 chews; one more plant a day; protein first | Gut in top 3 → gut repair |
| Apr | Light and outdoors | Mitigate | 10 minutes of outdoor light; a lunch walk; screens off at 9 | Environment lesson done → environmental tools |
| May | Strength month | Muscle | 10 sit-to-stands; carry the groceries; 2 strength days | Plateau → strength protocol |
| Jun | Sleep | Mitigate | Same wake time; cool, dark room; last bite 3 hours before bed | Sleep under 7 h → sleep solution |
| Jul | Water and heat | Mitigate | Two glasses before noon; electrolytes on hot days | — |
| Aug | Air and water at home | Mitigate | Open windows for 10 minutes; check your water report | Environment lesson done → environmental tools |
| Sep | Know your numbers | Mitigate | A1C, cholesterol, waist-to-height | A1C ≥5.7 or waist → GLP-1 review |
| Oct | Brain month | Mind | Retake MindSpan; learn one new thing; call a friend | Top-3 factor #1 |
| Nov | Family and caregivers | Motivate | Invite a parent to the assessment; one hard conversation | — |
| Dec | Never miss twice (holidays) | Motivate | Shrink the day, not the streak; plan the Tuesday in February | Energy answers → Push Patch |

**Personalization:** the theme is the same for everyone (so teams talk about it), but the step order inside the month
leads with whatever is in the person's MindSpan top three. Someone whose top factor is sleep gets a sleep step every
month, matched to that month's theme.

## Raving fans who stay

- **Week streak, not points.** "47 weeks kept." Never miss twice: one missed week does not break it.
- **Anniversaries.** At 6 months and 1 year, "Your Year": where you started, your MindSpan trend, the habits you kept. Easy to share.
- **Crew.** Your team in the company challenge, plus an optional buddy.
- **Family.** November invites a parent or spouse to a free account.
- **It goes with you.** The account survives a job change (Part 2c). The weekly step simply keeps arriving.

## What we measure (internal)

- Weeks active at 3, 6, 12 and 24 months.
- Habits kept from the 4M Weekly Check.
- MindSpan trend and Brain Risk Map numbers.
- Next-step card shown → clicked → ordered.
- Not logins.

## Reuse vs build

**Reuse (already built):**
- The 12 Moves and the date-based week engine: apps/clientportal/src/lib/program.ts.
- Today view, five-box counts, streaks and MindSpan series: TodayView, counts.ts, mindspan.ts. None of them assume 12 weeks.
- Scheduled sends: the reminder-dispatcher Lambda, its EventBridge timer and the EventReminders table. The email-sender (Mailgun) delivers.
- The next-step picker (@my4mlife/next-step): add a "month theme" input.
- The company challenge board: its metric is already configurable to steps, sleep or water.
- The HR aggregate report script.
- The CYS iPhone app, for people who want the five boxes on their phone.

**Build new:**
1. **Fix the week-12 dead end.** Today the app stops at "Week 12 of 12" forever, with the member stuck on "Retake the assessment." This affects current members too, not just At Work. Unclamp the week, keep the first 12 Moves as the on-ramp, and from week 13 show this week's step from the library.
2. **The baby-step library (content, the biggest piece).**
   - 52 Year 1 steps, written CYS-style.
   - Each step is tagged with its pillar, month theme and Lancet factor.
   - Each step has three parts: a 2-minute "why it protects your mind," then "how," then "tonight's count."
   - I draft from CYS, BWEM and *Still You*, and TJ approves one month at a time.
3. **Weekly step sender.** A small Monday Lambda. It picks each member's step for the week and sends the email plus the app card, with the one next-step card when the person's data fits.
4. **Email preferences and unsubscribe.** A long drip needs them (CAN-SPAM), plus a "monthly summary only" option. No health data in any SMS.
5. **Sunday 4M Weekly Check in the app.** Four taps, saved weekly.
6. **Challenge calendar per company.** Today the challenge window is one setting for everyone. Make it a calendar: one 4-week challenge a quarter, per PEO or company.
7. **MindSpan retake history** with a quarterly prompt, plus labs beyond "baseline and week 12" (yearly).
8. **"Your Year" summary** at 6 and 12 months.
9. **Later:** link the CYS iPhone app to the My4MLife account, along with Apple Health step sync (already in Phase 2).

**Build order:**
- **Phase A, before the beta goes live,** so no employee ever hits a dead end: build items 1, 2 (the first 26 steps), 3 and 4.
- **Phase B, during the beta:** build items 5, 6 and 7, and the second 26 steps.
- **Phase C, around the beta's 6-month mark:** build item 8, Year 2 "level two" steps and the CYS app link.

## Decisions for TJ
1. ~~**Cadence.**~~ **DECIDED (TJ 2026-12-04): weekly forever.** Was recommended: the weekly step forever (2 minutes), with a "monthly summary only" opt-in. The alternative is a DPP taper: weekly for 6 months, monthly after.
2. **Month theme calendar** above: approve, or reorder.
3. **Names.** Recommended: "This week's one thing" and "the 4M Weekly Check." Should the Odyssey voyage words (first voyage, legs) carry into the year?
4. ~~**MindSpan retake.**~~ **DECIDED (TJ 2026-12-04): every quarter.** GAP FOUND 2026-12-04: a retake OVERWRITES the last result
   (audit-complete writes auditTop3 / intakeAnswers / mindspanScore / mindspanBand onto the user profile with a plain SET; no
   history is kept anywhere), and there is no side-by-side "last time vs now" view. Needed: save every completed assessment as a
   dated record (never on Contact), then a then-vs-now view in the app (score, band, each area, top 3).
5. **Rewards in the beta:** none (recommended). Week streaks and anniversaries instead of points.
6. **The step library:** I draft the 52 steps and you approve a month at a time?
7. **The *Still You* book** (one line): its "After week 12" pages and Ch 15 would change to "the year ahead," a small edit once this is approved.

**Employee lane (2026-12-04):** TJ asked whether employees are separated from individual members. Plan in docs/plan/at-work-employee-lane-2026-12-04.md: shared community, a work-track on-ramp, welcome email and no consumer nurture.
