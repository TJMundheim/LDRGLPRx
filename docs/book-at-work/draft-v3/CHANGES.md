# *Still You* draft v3: what changed from v2 (2026-12-07)

Rule applied: the live website and app are the source of truth; the book follows. v2 (docs/book-at-work/draft-v2/) is untouched. Chapter numbers are unchanged, so lesson-chapter-map.md only changed in its titles and notes.

Sources read: website/src/data/work.ts; website/src/pages/work/{welcome,join,family,privacy,program,mindspan-score,how-it-works,caregivers,launch,talks,incentives,faq}.astro; website/src/pages/shift-work.astro; website/src/pages/assessment.astro; apps/clientportal/src/lib/{program,counts,mindspan,workday,strength,teamBoard}.ts; content/{lessons,yearSteps,workOnRamp}.ts; components/{MissionControl,VoiceLog,StrengthCard,WorkdayPicker}.svelte; lambdas/audit-complete/src/{workWelcome,workRetake}.ts.

Length: about 53,200 words including editor comments (v2: about 52,200). Nothing was trimmed.

## Changes, old -> new, with the source that drove each

| Where | v2 | v3 | Source |
|---|---|---|---|
| What you get; Ch 1 boxes; Ch 14 (two scripts); Ch 3 Marcus; Start Monday #1 | Assessment "about ten minutes" / "ten-minute assessment" | "about 7 minutes" (and "a quiet seven minutes" in Ch 16) | assessment.astro; join.astro ("about 7 minutes") |
| What you get | (no phone note) | "Do it on your phone... Your phone number is optional." | join.astro; assessment.astro (phone optional for work) |
| What your company sees; Ch 14; Your privacy | "If fewer than 10 people... your company sees nothing at all." | "Small companies get the same full report as large ones. Health averages appear once 3 people have results. Inside a larger company, any office or team under 10 people is folded into the company total." Challenge hidden under 5 kept. | privacy.astro; work.ts PRIVACY_RULES |
| What your company sees; Year Ahead; Your privacy; Ch 16; every "Logbook" mention (about 14 places) | "your Logbook" (go with you, belongs to you, write it in the Logbook) | "your notebook" or "the pages at the back of this book"; "your results and your history" go with you | privacy.astro (list has no Logbook); workWelcome.ts ("consumer Logbook" left out on purpose) |
| How this fits | Lessons end "Read more: Still You, chapter N." | "Read more in your book, Still You." The back table gives the chapter. | lessons.ts LESSON_READ_MORE |
| How this fits (new) | (none) | One score, MindSpan Score 0-100, lower is better, changes only on retake (week 18, then quarterly); "Your number" on the home screen; log in "My counts" or "Tell the app" (type or say, check, confirm); group session optional, always open, "We'll email you the day and time." | MissionControl.svelte; VoiceLog.svelte; workWelcome.ts; mindspan.ts |
| How this fits; Ch 6 | Bridge weeks: "sit-to-stands" / "Ten sit-to-stands" | "the chair-stand retest"; bridge carries habits "into the book Begin with the End in Mind" | workOnRamp.ts week 15; program.astro (Q6) |
| How this fits | "Tonight's count... in under ten minutes" | "in just a few minutes" | (grep hygiene; assessment is now 7) |
| Ch 1 "In the program" | MindSpan Score, a band, "a Brain Risk Map" | adds "of the 14 factors" and the four bands with cut-offs (Sharp 15 or lower; Early drift to 35; Time for a plan to 60; Act now above); "risk picture, not a diagnosis" | mindspan.ts mindspanBand; mindspan-score.astro |
| Ch 14 | Family links at /work/family | adds "Tap Copy link there, and send it" (the page has Copy link and Share buttons) | family.astro |
| Ch 5 box | "Put the same name and why in the app" | "Tap Name the face once you've written it" | program.ts week 13 gridLabel; workOnRamp.ts |
| Ch 6 | Voyage list only | Adds the six daily count names and units and the two tap rows; "Tell the app"; "It's the only score in the program, and lower is better." | counts.ts; workday.ts; VoiceLog.svelte |
| Ch 6 | "Each lesson ends by pointing you to the chapter" | "Each lesson ends with a nudge to read more in this book." | lessons.ts |
| Ch 7 box | "Log your average chews, and each day's drinks number, in My counts." | "Chews per bite"; drinks under "Alcohol today" | counts.ts |
| Ch 8 box | "Log overnight hours, sleep and '3 hours before bed' in My counts." | "Last bite to first" (hours) and "Sleep last night" in My counts; tap "3 hours before bed" | counts.ts; program.ts (cys-3-hours is a tap row) |
| Ch 8 | (none) | Points to Ch 9 for how the app adapts to shift work | workday.ts |
| Ch 9 | Walk "twenty to thirty minutes"; "Total cost: about twenty-five minutes" | "ten to thirty minutes. Slow is fine."; "Total cost: one walk" | lesson week 3; workOnRamp.ts week 3 |
| Ch 9 Box 4 | Count: "nights of at least 7 hours, counted per week" | Count: "hours of sleep last night", logged each morning under "Sleep last night"; aim for seven or more | counts.ts |
| Ch 9 (new section) | (none) | "Tell the app when your day starts": the private question "When does your workday start?", five answers, adapted light and walk wording, shift tips, and the shift-work gear page (my4mlife.com/shift-work). No product names. | workday.ts; WorkdayPicker.svelte; shift-work.astro |
| Ch 9 box | Week 3 = walk | Week 3 also starts strength snacks and the 30-second chair stand | lesson week 3; strength.ts |
| Ch 11 | "in the Logbook" | "in a notebook" | (Logbook rule above) |
| Ch 12 (rewritten middle) | "Ten sit-to-stands" section; five moves = squat, hinge, push, pull, carry; "Do each move... about twenty minutes"; floor test with sit-to-stand; week 15 = ten sit-to-stands, "tap Sit-to-stands" | New "The strength snack" (5-8 minutes, 2-3 days a week, pick the rung with 8-10 good reps, "Start on the easy rung. Pain means stop."); new "The 30-second chair stand" (baseline week 3, retest week 15, app shows change); five moves = squat, push, pull, carry, balance, added in the app's order (squat wk 3-4, push 5-6, pull 7-8, carry 9-10, balance 11, all five wk 12) with the app's rungs; week 12 check-in; hinge removed; floor get-up kept as the book's own optional extra | strength.ts; StrengthCard.svelte; lessons weeks 3, 5, 7, 9, 11, 12, 15; workOnRamp.ts week 15 |
| Ch 12 box | Week 15 is 10 sit-to-stands | Week 15 is the chair-stand retest; tap "I did a strength snack today" | StrengthCard.svelte; workOnRamp.ts |
| Ch 13 | "The program asks you three questions at the end of every week"; box: "Each week the app asks three more" | Reframed as questions you ask yourself on Sunday. The app has no such prompt. | searched apps/clientportal/src: none |
| Ch 13, 14, 16, Year Ahead | "weekly live group session", "One evening that week" (implied a time) | "weekly group session", "optional, always open", "We'll email you the day and time"; the Elena scene no longer sets an evening | workWelcome.ts; talks.astro |
| Ch 14 | Challenge = companies only | Adds teams inside a company (start one or join with a code; shows once it has warmed up) | teamBoard.ts |
| Ch 14 | "Your company... If fewer than 10 people have joined, it sees nothing at all." | The 3 / 10 / 5 rule | privacy.astro |
| Ch 16 | "Block ten minutes."; bands only "from Sharp to Act now"; "The weekly lesson keeps coming." | "Set aside a quiet seven minutes"; the four bands with cut-offs; new results appear in the app next to the first ones and the email "Your MindSpan retest: your new results"; from week 19 each step has a short why and how, group session optional and always open | assessment.astro; mindspan.ts; workRetake.ts; yearSteps.ts |
| Ch 16 Monday | "Ten sit-to-stands" | "Two strength snacks a week" | strength.ts |
| Start Monday | #3 "Walk twenty minutes fasted at first light"; #8 "Stand up from a chair ten times" | #3 "ten to thirty minutes within an hour of waking, ideally before breakfast"; #8 the 30-second chair stand, write the number down | lesson week 3; workOnRamp.ts |
| Your 18 weeks | Intro "ends with 'Read more.'"; week 3 plain; week 15 "10 sit-to-stands" | Matching intro; week 3 notes strength snacks and chair stand; week 15 "The chair-stand retest" | lessons.ts; workOnRamp.ts |
| My Starting Line / My Week 18 Line | "Sit-to-stands, no hands" | "30-second chair stand (number of stands)" | strength.ts |
| Sources note | "ten sit-to-stands" in the list of rules of thumb | "strength snacks" | Ch 12 |
| Copyright page | v2 comment | v3 comment | |

## Checked and left as is (v2 already matched)
Week numbers and titles for all 18 weeks (program.ts, program.astro); nine-count list; the pilot/family/rewards lines; "Your company opened a door" gift page; the nine-line "What you get" list (welcome.astro); weekly retake schedule; care coordinator path (free call, then independent physician if wanted); family rule (spouses and partners free, own link; parent separate); no "launch partner", "Protocol Score", "ring" or "Dr. TJ's AI" anywhere in v2 or v3; no prices; no medicine named; no "FDA".

## Things worth knowing
- The generic word "protocol" (lowercase) still appears in Ch 13 and 14 ("The protocol bends. It does not break." is a BWEM line). It is not the retired "Protocol Score".
- "Ten minutes" still appears in v3 only for a walk, morning light, a habit minimum, a character's story, and two source notes. None refers to the assessment.
- Week 13's purpose statistic stays at 2.4 times (the app's week-13 card and January step say 2.4; lesson 13 says "about two and a half").

## Still open for Dr. TJ
1. **Personal note** ("with help from a physician I trusted"), **Fort Worth** on the About page, **Randall's permission** and the 16 [VERIFY] page checks, **ISBN**: unchanged, still open.
2. **RESOLVED 2026-12-07. Week 15 name mismatch on the site.** The site now says "The 30-second chair-stand retest". (Original note:) /work/program lists week 15 as "10 Sit-to-Stands" (lesson and move). The app's lesson, the week-15 card and lessons.json say "The Chair-Stand Retest". The book follows the app. One of the two should change.
3. **RESOLVED 2026-12-07. Lesson 18 now says "Block seven minutes".** (Original note: lesson 18 said "Block ten minutes tomorrow to retake MindSpan"** (lessons.ts, and workOnRamp.ts week 18). The assessment takes about 7 minutes. The book says seven. Fix the lesson copy.
4. **Logbook.** The At Work welcome email leaves the consumer Logbook out on purpose, so v3 replaced "Logbook" with "your notebook" and the back pages. Say if you want the Logbook back.
5. **Three Sunday questions.** v2 said the app asks them. It does not. v3 makes them the reader's own habit. Build the prompt, or leave it.
6. **Ch 12 now follows the strength-snack ladders**, so the five moves are squat, push, pull, carry, balance (no hinge). Read that chapter once.
7. **Amazon page.** The shift-work page carries gear products. The book points to it but names none. Confirm that is fine.
8. **Copyright page** still says "Doctor of Chiropractic" (the one disclaimer exception). Unchanged from v2.

## Review fixes 2026-12-07
1. Fallback address: no reader instruction sends anyone to type my4mlife.com/work/welcome bare. "What you get", Tonight's count (Ch 1), Start Monday and the back-matter line now say scan the card code or "type the web address printed under it"; Ch 14 coworker lines say "the code on the company card". STYLE.md updated.
2. Drinks count: "Alcohol today" has been in My counts since day one; week 7 is when you start using it (Ch 7, Ch 11 box, Year Ahead lines).
3. Step ladder: 2,500 = app goal weeks 1-4; 5,000 = goal from week 5, focus of week 8; 8,000 = goal from week 10.
4. Group session: "optional and always open" in What you get; Ch 11 box; heading "The weekly group session" (no "live").
5. Light anchor: "ten to thirty minutes outside".
6. Elena: strength snack, eight minutes on her push rung.
7. James: missed one strength snack (traveled, let it slide).
8. Ch 12: "One kitchen rule goes with the strength snacks".
9. Numbers table instruction uses the real column names (Starting line, Week 18).
10. Privacy line: "Your employer never sees your data. It sees group totals only."
11. Your 18 weeks table: weeks 3, 5, 7, 9, 11 now "Chapters N and 12"; all rows checked against lesson-chapter-map.md and they agree.
12. Mitigate: "one of the four words from Chapter 6".
13. Counts: from week 6 a third tap row, "3 hours before bed".
14. Dr. TJ is not a coach: Ray (Ch 5 question, Ch 11 story) and Renee now go to "his coach" / "her coach". Left as is: Teresa (~2232) and Tasha (~1445) and ~3085 "told me", not in scope.
15. Week 18 line: "When you started, you wrote one sentence..."
16. Motivate check: "Did I read my why?"
