# My4MLife Wellness at Work, v1 draft: notes for Dr. TJ (2026-12-10)

**Title locked by TJ 2026-12-10:** *My4MLife Wellness at Work: Small daily habits for more energy, a healthier body, and a sharper mind, at work, at home, and for life.*

**Files:** `draft/_MASTER.md` (whole book) · `render.py` (6x9, `python3 render.py --pdf`, add `--bw` for grayscale) · `My4MLife-Wellness-at-Work-v1.pdf` (119 pages; Calm Switch added 2026-12-10: Chapter 3 section p.22, back page p.65, science note + 2 sources).

**Rename in one line:** the title is the first line of `_MASTER.md` (`<!-- BOOK_TITLE: ... -->`). Change it, re-render, and the title page, copyright line and PDF file name all follow.

## Where it came from
- **Count Yourself Skinny:** chapters 2 to 12 adapted into chapters 1, 3 to 12; the counts page, Q&A, Science and Sources reused. Every "skinny" is gone. Payoff is now energy at work and a sharp mind for life.
- **Still You (v3):** Tasha and the four-sentence why, "who before why", the drawer and custodial-care quote ("the decade nobody insured", no dollar figures), Marcus the caregiver, the five signs and the five-step talk, the 4M weekly check, and the privacy pages.
- **The app:** all 18 week titles (lessons.ts) and moves (program.ts WORK_MOVES / WORK_BRIDGE) are copied word for word into the Logbook. Step and overnight goals follow `workDailyTargets` (2,500 / 5,000 / 8,000; 12 then 14). Shift advice follows the app's workday copy (workday.ts). Strength snacks follow strength.ts. The Texas route and "1,000 steps = 5 map miles" come from the challenge lambda.
- **New:** "At work" and "Your schedule" boxes in chapters 3 to 8, the one-page "Your Day, Your Shift" table, chapters 10, 13, 14 and 15, and the work Q&A.

## TJ decided 2026-12-10 (v1 for proofreading)
- Week 15 = "The Chair-Stand Retest" (app's move label still reads "10 sit-to-stands").
- Sources: keep the 2024 Lancet Commission; Boyle 2010 and the Purpose section cut.
- Night-shift eating hours: approved.
- Copyright: "Dr. TJ Mundheim and My4MLIFE LLC"; publisher "an imprint of My4MLIFE LLC"; chiropractic credential removed from the disclaimer (also removed from the FAQ and the About bio, 2026-12-10).
- Alcohol-today line: keep.
- No photos (print cost): three simple drawn illustrations at the Part openers.
- Company page placeholders: keep.
- Cover: cover/ (teal/navy/yellow, CYS family). Rebuild: `python3 cover/build_cover.py --pages 118`. Back-cover headline "Small daily counts. Big energy." and "No gym, no special gear, no big life change." are new wording for TJ to approve.
- 2026-12-10 VOICE DECISION: TJ chose the RESEARCH VOICE. _MASTER.md is now the team/research-voice text ("Dr. TJ" only on the copyright page; Q&A "Where does this advice come from?"; "About My4MLife at Work"). The author-voice text is in git history (commit 5ba320ba and earlier). Welcome-email copy re-uploaded with the research voice.
- Kindle edition: KEPT (TJ). See kindle/.
- 2026-12-11 TWO EDITIONS (TJ): AMAZON edition (paperback + Kindle) in TJ's own voice = draft/_MASTER-amazon.md (117pp; no company page; readers start at my4mlife.com/work/book, which puts them on the 18-week work track with no company tag; LIVE 2026-12-11). EMPLOYER edition stays research voice = draft/_MASTER.md. Team challenge + Texas race are written as "If your company offers My4MLife at Work" in the Amazon edition (they need a company).
- Next: TJ proofreads v1 (118 pages) and marks changes.

## Earlier questions (now answered above)
1. **Week 15 has two names in the app.** The move (program.ts) is "10 sit-to-stands"; the lesson title is "The Chair-Stand Retest". The book prints both. Should one change?
2. **"Logbook" vs. the Still You style guide,** which said no Logbook for employees. This book uses "Logbook" as you asked. The app's lessons still end "Read more in your book, *Still You*." That footer needs the new title.
3. **Two sources not on the CYS list:** Boyle 2010 (purpose, "about two and a half times", from BWEM/UD and the week-13 lesson) and the 2024 *Lancet* Commission (14 risk factors, from the week-14 lesson and the Brain Risk Map). I left out the 45% figure. Keep both, or cut?
4. **The shift-work eating examples** (for example third shift: first bite 5 p.m., last bite 5 a.m.) and "keep the small hours light" are my rules of thumb, labeled as such. Please check that you're comfortable with them.
5. **The Texas map race** is worded "some companies run it," because the metric is set per company. The line "about seven weeks at 5,000 steps a day" is my arithmetic from the route (1,161 map miles).
6. **The copyright line** says "TJ Mundheim", as CYS does. Should it be My4MLIFE LLC instead? The ", DC" wording appears only in the copyright-page disclaimer.
7. **The company page** prints a dashed placeholder: "[ COMPANY NAME ] / [ QR CODE ] / [ SIGN-UP LINK ]". Each company's version needs those filled in before it goes in a welcome packet.
8. **Three photo slots,** one per Part opener (`[PHOTO: ...]` lines), print as blank space. Their briefs show midlife coworkers, both sexes, with no alcohol.
9. **"Alcohol today" row:** chapter 9 mentions it once, plainly (no target, no scolding). The Logbook leaves it out. Cut it entirely?
10. **Not linked:** my4mlife.com/shift-work. It carries Amazon links, so the book points only to /work, /work/family, /work/privacy and the app.


- **2026-12-11 Back cover APPROVED (TJ):** "Small daily counts. Big energy." headline and blurb. Paperback cover rebuilt for the Amazon edition's 117 pages (spine 0.263 in, full wrap 12.513 x 9.25 in): cover/full-cover-paperback-6x9.pdf.
- **2026-12-11 Back-cover web address (TJ):** changed to my4mlife.com/work/book so Amazon buyers land on the free app sign-up, matching the six mentions inside the book.
- **2026-12-11 Author photo on back cover (TJ):** founder photo (cover/author-tj.jpg, from website founder-tj.jpg) with name + short bio drawn from the About Dr. TJ page; bio wording APPROVED (TJ picked option D + The Uninsured Decade): "Founder of My4MLife and a former Texas Tech track-and-field record-holder. Author of Begin with the End in Mind, Count Yourself Skinny, and The Uninsured Decade. After more than thirty years in clinical practice, he still tests every habit on himself first."
- **2026-12-11 Fuller inside bio (TJ: "More comprehensive for the inside of the book"; back cover stays):** Amazon edition About Dr. TJ now covers 4M framework, Texas Tech (lettered every year, all-conference, school discus record), masters decathlete + bodybuilder, 30+ years clinical practice with teams of specialists, 2005 move into anti-aging/regenerative medicine after his own health hit a wall at forty, three books, speaking to business owners, Fort Worth, educator not your doctor. No "chiropractor". Amazon edition now 118pp; cover rebuilt with --pages 118 (spine 0.266); Kindle amazon docx rebuilt.
- **2026-12-11 Contents fix:** "Your Calm Switch" showed page 21 (a same-named subsection in Ch 3); render.py now prefers the chapter, so it shows 64. All five PDFs rebuilt. S3 welcome copy RE-UPLOADED 2026-12-11 19:01Z (TJ "Yes, replace it"); live file verified: 118pp, Calm Switch p64.
