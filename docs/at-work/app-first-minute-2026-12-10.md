# At Work app: the first minute (2026-12-10)

TJ walked the employee path and said: "I like it. I'm not blown away... it looks kind of sterile and clinical."
Goal: make the first screen of the work track warm, personal and motivating, with no new backend work.

## 1. Audit: what a brand-new employee saw (track `work`, week 1, nothing logged)

In order, top to bottom on a 402px phone (`MissionControl.svelte`, simple home):

1. **Header:** "Good morning, Pat." (serif) and a small grey caps line "THURSDAY, DECEMBER 10 · WEEK 1". No color, no picture, no sense of where week 1 sits in the journey.
2. **"TODAY"** (tiny grey letter-spaced caps): the workday question, "When does your workday start?", with five buttons. It had no card styling at all. It uses MissionControl's scoped `.zoomcard` class, and that class never reaches a child component, so it rendered as loose text.
3. **"MY COUNTS":** six empty boxes (steps, chews, overnight, water, sleep, drinks), Save, then a "Your week so far" panel full of zeros and dashes.
4. **"THIS WEEK":** the Move banner ("Week 1 · The Move", 0/4 ring), then a white card with focus, why, how and tonight, then the two-minute lesson (12px grey kicker, plain body).
5. **"YOUR NUMBER":** MindSpan "—" until the assessment loads.
6. Company challenge, Then vs Now, milestones (all empty dashed boxes), points, help your parent, invite spouse, team challenge.
7. **More** (collapsed).

**What feels sterile**
- Everything is the same white card with a thin grey border on an off-white page. Nothing leads the eye.
- Section heads are 11px grey uppercase with wide letter-spacing, the look of a lab report.
- There is no image, no color, and no "welcome". The first words are a form question and the next thing is a grid of empty inputs.
- Nothing marks progress on day 1. The first progress numbers (0 days, —, —) read as failure.

**What is confusing**
- There is no single "do this first" action. The workday question, the counts form and the Move card all compete.
- The week's move appears only in the third block, below the counts form, so a new user logs numbers before learning why.
- "Week 1" gives no sense of length (18 weeks to the retest).

## 2. What changed

**New `WorkHero` at the top of the work home** (`components/WorkHero.svelte`, view model in `lib/workHome.ts`):
- **Week band:** a color gradient by pillar (Mitigate teal, Muscle green, Motivate plum, Mind navy-gold) with a warm gold glow, a large faint week number, "WEEK 1 OF 18" and the week's name in big serif type ("The 32").
- **Photo slot:** tries `/images/weeks/week-NN.jpg` for weeks 1-18. The gradient always sits underneath. The photo fades in only after it loads, and the `<img>` is removed if it fails, so a missing photo never shows a broken-image icon. The photo is decorative (`alt=""`), lazy-loaded, 804×320 intrinsic (2× for 402px) and `object-fit: cover`. Past week 18 the hero makes no photo request.
- Greeting (`h1.head`) and date line (`p.sub`, unchanged text).
- **Week 1 with nothing logged:** "Welcome aboard. One small habit this week, and logging it takes about a minute a day."
- **"THIS WEEK"** in one tinted line, taken from the Move title ("Chew each bite 32 times, fork down between bites.").
- **ONE gold CTA:** "Log today's first count", which becomes "Log today's counts" and then "Update today's counts". Tapping it scrolls to My counts and puts the cursor in that week's box (week 1: chews).
- **Progress:** 18 small ticks (done, now, ahead) plus a streak: "Start your streak today", then "N-day streak". The streak counts days in a row with anything logged. If today isn't logged yet, yesterday's streak still counts. Preferences are excluded.

**Warmer hierarchy (work and family simple home only)**
- Section heads "Today / This week / Your number" keep the same words but are now 19px serif in sentence case with a thin gold rule.
- The Move banner has a soft gold tint. Focus and how-to copy went from 11.5px grey to 14px ink.
- **Lesson card:** gold left rule, serif title, gold kicker, 15px body, a 44px "Mark as read" button.
- The workday question now has its own card style.

**Unchanged:** data and API calls, auth, section order and the existing test contracts (headings, workday card at the top of Today, counts outside More). The consumer/Protégé home is untouched: the hero only renders when `simple && track === 'work'`, and family members on the standard track keep the plain header. The identity line stays where it is (sign-in screen). No age range, prices, "coming soon" or "workbook" appear.

**Tests**
- `lib/workHome.test.ts` (new, 16 tests).
- `components/WorkHero.test.ts` (new, 5 tests), covering the image fallback, decorative, lazy and sized attributes, and no photo past week 18.
- `MissionControl.workhome.test.ts` (+3): hero first with a single CTA, the CTA focuses the chews box, and standard and family-on-standard users get no hero.
- All 10 touched suites pass (101 tests). svelte-check shows nothing new in touched files; the two MissionControl diagnostics are pre-existing.

**Preview:** a 402px static render of week 1 (new) and week 3 (4-day streak):
`/private/tmp/claude-501/s/650913585358/scratchpad/app-first-minute/index.html` (screenshot `preview.png` in the same folder).

## 3. Before / after

| | Before | After |
|---|---|---|
| First thing seen | Grey date caps, then a form question | Color band "WEEK 1 OF 18 · The 32", greeting, welcome line |
| Week's move | Third block, below the counts form | One line in the hero, above everything |
| First action | Unclear: workday question, 6 inputs, Move card | One gold button: "Log today's first count", which jumps to the chews box |
| Progress on day 1 | Zeros and dashes | Week tick 1 of 18 + "Start your streak today" |
| Section heads | 11px grey caps | 19px serif with a gold rule |
| Lesson | Plain grey text block | Reading card with gold rule and serif title |
| Photos | None possible | Drop `week-NN.jpg` into `apps/clientportal/public/images/weeks/` and it shows, with no code change |

## 4. Next (needs photos, backend or TJ copy review)

1. **Photos:** 18 week images from TJ (Artlist/Imagen; midlife, both sexes; no alcohol imagery), landscape, about 1600×640, under 200KB each, in `public/images/weeks/week-01.jpg` … `week-18.jpg`. The PWA precache glob already includes `jpg`.
2. **A face:** a small round photo of Dr. TJ or the team with a one-line weekly note in the hero ("From Dr. TJ"), written per week. This needs copy approval.
3. **Collapse the long lesson** to its first two paragraphs with "Read the rest". At 402px the week 1 and week 3 lessons each fill a full screen.
4. **Milestones shelf:** on day 1 it is nine empty dashed boxes, which reads as a to-do list of failure. Show only the next milestone until the first one is earned (this is BadgeShelf, not in this pass).
5. **Celebrate the first save:** after the first count is saved, swap the hero CTA for "Day 1 done. See you tomorrow." with a small check animation. This is client-only but needs a copy decision.
6. **Move the workday question below My counts** for week 1, or ask it after the first save. Today it sits between the hero and the counts. It was kept in place because an existing test and a prior decision pin it to the top of Today.
7. **Team presence in the hero:** "12 coworkers logged today" from the company board. This needs a lightweight backend count, and the challenge cards are owned elsewhere.
8. **Dead code:** `TodayView.svelte` and `WeekBanner.svelte` (the old 4-week banner) are not imported anywhere. Delete them in a cleanup pass.
