# *Still You* v3: lesson → chapter map

Chapter numbers are unchanged from v2. They refer to docs/book-at-work/draft-v3/_MASTER.md. The same map is printed for readers in the book's back matter ("Your 18 weeks").

The 18 lessons are approved and live in the app (apps/clientportal/src/lib/content/lessons.ts, generated from docs/at-work/lessons/lessons.json). Every lesson ends with the same line, `LESSON_READ_MORE`: **"Read more in your book, Still You."** The app does not print a chapter number, so this table is how a reader finds the chapter.

| Week | Lesson (as it appears in the app) | Pillar | Chapter |
|---|---|---|---|
| 1 | The 32: Slow Down on Purpose | Mitigate | 7. Count to 32 |
| 2 | The Space: Give Your Body a Night Off | Mitigate | 8. The Space |
| 3 | The Walk: One Appointment With Yourself (also starts strength snacks and the 30-second chair stand) | Muscle | 9. One Walk, Five Boxes (and 12) |
| 4 | Never Miss Twice | Motivate | 13. The Tuesday in February |
| 5 | Stretch to 14 (adds the push) | Mitigate | 8. The Space (and 12) |
| 6 | The 3-Hour Rule | Mitigate | 8. The Space |
| 7 | Taste, and the Honest Number (adds the pull) | Mind | 7. Count to 32 (and 12) |
| 8 | Two Months Strong: 5,000 Steps | Muscle | 9. One Walk, Five Boxes |
| 9 | The 16 Experiment (adds the carry) | Mitigate | 8. The Space (and 12) |
| 10 | Someone Else | Motivate | 14. Your Team |
| 11 | The Maintenance Question (adds balance) | Motivate | 13. The Tuesday in February (and 12) |
| 12 | Finish Loud: Seven for Seven (strength check-in) | Mind | 16. Six Weeks, Six Months, Six Years |
| 13 | Name the Face | Motivate | 5. The Face |
| 14 | Find Your Numbers | Mitigate | 10. Know Your Numbers |
| 15 | The Chair-Stand Retest (v2 called it "10 Sit-to-Stands"; site now says "The 30-second chair-stand retest") | Muscle | 12. Strong Body, Sharp Mind |
| 16 | Protein First | Mitigate | 12. Strong Body, Sharp Mind |
| 17 | Stop One Thing | Mitigate | 11. Stop Hurting Yourself First |
| 18 | Retake MindSpan: See Where You Stand | Mind | 16. Six Weeks, Six Months, Six Years |

## Chapters no lesson points to (read-first chapters)

| Chapter | Why no lesson | Where it's used instead |
|---|---|---|
| 1. The Word You Forgot | Motivation opener, read before week 1 | Welcome email / "Your book" card: "Start with chapter 1." |
| 2. Written in Midlife | The odds and the 14 factors | Brain Risk Map help text could link here |
| 3. The Second Patient | Family money + caregiver path | /work/family page could cite it |
| 4. Excuses Don't Get a Vote | Randall's chapter | Kickoff talk follow-up (the kickoff talk is optional) |
| 6. Begin with the End in Mind | The 4M tool + the voyage map | Week 19 on: year-round steps point here (book's back table says so) |
| 15. When Habits Aren't Enough | Physician-led path | Next-step card that ends at the care coordinator call |

## Notes
- v2 proposed a `readMore` field with a chapter number per lesson. The shipped lessons use one fixed line instead, so v3 prints the chapter in the book's back table only.
- RESOLVED 2026-12-07: the site's /work/program now says "The 30-second chair-stand retest" for week 15, matching the app's lesson, the week-15 card and the lesson JSON. The book's back table agrees ("The chair-stand retest").
- If chapters are renumbered later, update this file and the book's "Your 18 weeks" table together.
- The book's "Your 18 weeks" table prints weeks 3, 5, 7, 9 and 11 as "Chapters N and 12" (same pairs as the Chapter column above, checked 2026-12-07); all other rows match one-to-one.
