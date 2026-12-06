# *Still You* v2: lesson → chapter map (D2)

Each 2-minute lesson (docs/at-work/lessons/lessons-weeks-1-18.md, machine copy lessons.json) ends with the line in the last column. Chapter numbers refer to docs/book-at-work/draft-v2/_MASTER.md. The same table is printed for readers in the book's back matter ("Your 18 weeks").

| Week | Lesson | Pillar | Chapter | Line to append |
|---|---|---|---|---|
| 1 | The 32: Slow Down on Purpose | Mitigate | 7. Count to 32 | Read more: *Still You*, chapter 7. |
| 2 | The Space: Give Your Body a Night Off | Mitigate | 8. The Space | Read more: *Still You*, chapter 8. |
| 3 | The Walk: One Appointment With Yourself | Muscle | 9. One Walk, Five Boxes | Read more: *Still You*, chapter 9. |
| 4 | Never Miss Twice | Motivate | 13. The Tuesday in February | Read more: *Still You*, chapter 13. |
| 5 | Stretch to 14 | Mitigate | 8. The Space | Read more: *Still You*, chapter 8. |
| 6 | The 3-Hour Rule | Mitigate | 8. The Space | Read more: *Still You*, chapter 8. |
| 7 | Taste, and the Honest Number | Mind | 7. Count to 32 | Read more: *Still You*, chapter 7. |
| 8 | Two Months Strong: 5,000 Steps | Muscle | 9. One Walk, Five Boxes | Read more: *Still You*, chapter 9. |
| 9 | The 16 Experiment | Mitigate | 8. The Space | Read more: *Still You*, chapter 8. |
| 10 | Someone Else | Motivate | 14. Your Team | Read more: *Still You*, chapter 14. |
| 11 | The Maintenance Question | Motivate | 13. The Tuesday in February | Read more: *Still You*, chapter 13. |
| 12 | Finish Loud: Seven for Seven | Mind | 16. Six Weeks, Six Months, Six Years | Read more: *Still You*, chapter 16. |
| 13 | Name the Face | Motivate | 5. The Face | Read more: *Still You*, chapter 5. |
| 14 | Find Your Numbers | Mitigate | 10. Know Your Numbers | Read more: *Still You*, chapter 10. |
| 15 | 10 Sit-to-Stands | Muscle | 12. Strong Body, Sharp Mind | Read more: *Still You*, chapter 12. |
| 16 | Protein First | Mitigate | 12. Strong Body, Sharp Mind | Read more: *Still You*, chapter 12. |
| 17 | Stop One Thing | Mitigate | 11. Stop Hurting Yourself First | Read more: *Still You*, chapter 11. |
| 18 | Retake MindSpan: See Where You Stand | Mind | 16. Six Weeks, Six Months, Six Years | Read more: *Still You*, chapter 16. |

## Chapters no lesson points to (read-first chapters)

| Chapter | Why no lesson | Where it's used instead |
|---|---|---|
| 1. The Word You Forgot | Motivation opener, read before week 1 | Welcome email / "Your book" card: "Start with chapter 1." |
| 2. Written in Midlife | The odds and the 14 factors | Brain Risk Map help text could link here |
| 3. The Second Patient | Family money + caregiver path | /work/family page could cite it |
| 4. Excuses Don't Get a Vote | Randall's chapter | Kickoff talk follow-up |
| 6. Begin with the End in Mind | The 4M tool + the voyage map | Week 19 on: year-round steps point here (book's back table says so) |
| 15. When Habits Aren't Enough | Physician-led path | Next-step card that ends at the care coordinator call |

## Implementation notes (not done; nothing in the app or lessons was changed)
- Add a `readMore` field (chapter number) per week to docs/at-work/lessons/lessons.json and render "Read more: *Still You*, chapter N." under "Try this today."
- If chapters are renumbered in a later draft, update this file, the book's "Your 18 weeks" table, and lessons.json together.
