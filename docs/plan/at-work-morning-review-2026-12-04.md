# My4MLife at Work: your morning review (Dec 4, 2026)

Everything below is built, tested and saved. **Nothing is live.** No pages
published, no emails sent, no changes to Stripe or AWS.

The easiest way to look at the pages: tell Claude **"show me the /work pages"**
and it will open them in the browser pane beside the chat.


> **Also ready: the *Still You* book, full first draft.** All 15 chapters plus the front and back pages, about 43,000 words.
> - **Easiest way to read it:** say "open the Still You draft" and Claude opens the reading page, docs/book-at-work/reader/index.html, beside the chat. It has a "Your decisions" tab.
> - **Prefer it on your phone?** Say "publish the Still You draft" and Claude makes it a private page only you can see.
> - **Decisions to start with:** "START HERE" at the top of docs/book-at-work/draft/_NOTES-for-TJ.md.

---

## 1. What to look at

| # | What | Where to see it |
|---|---|---|
| 1 | **The employer page** (/work): what companies and PEOs read | Ask Claude to open it, or read the text in `website/src/pages/work.astro` |
| 2 | **The privacy page** (/work/privacy): "Your employer never sees your data." | Ask Claude to open it |
| 3 | **The one-page handout** the PEO gives its client companies (/work-one-pager, prints on one sheet) | Ask Claude to open it |
| 4 | **The welcome page** an employee lands on from their company link (/work/join?org=CODE) | Ask Claude to open it |
| 5 | **The *Still You* insert card**: "A gift from [Company]", the leader's note, the company's QR code | Open `docs/at-work/insert-card/sample/test-co-front.png` and `test-co-back.png` |
| 6 | **A sample HR report** built from fake data (62 people) | Open `docs/at-work/samples/hr-report-sample.html` |
| 7 | **The talk deck's workplace closing slide**: company QR code, "No pitch from the stage." | Ask Claude to build the deck for a company code |
| 8 | **The "next step" card** people see after MindSpan (e.g. gut first → "Start gut repair") | Ask Claude to show it on the assessment page |

Built behind the scenes (no review needed, just so you know they exist):
- **Brain Risk Map in the app.** Your 14 risk factors, plus A1C and cholesterol entries.
- **Company step challenge.** Companies inside one PEO ranked against each other.
- **Two more challenge types.** A sleep week and a hydration challenge can be switched on at launch.
- **Sign-up tracking.** Each sign-up is tagged to its company, and the employer never sees an individual.

---

## 2. What needs your OK

**Copy (words on pages):**
1. **The /work page.** Approve as written, or tell Claude what to change.
2. **The privacy page.** One wording point: it says your company sees "your company's rank in the step challenge." In fact everyone in the same PEO can see each company's average and rank. Claude suggests "each company's average and rank in the company challenge." Do you agree?
3. **The privacy page ends with a "Continue to the assessment" button.** Keep it or remove it?
4. **"A private mental-health screen"** is listed on /work, but the ConnectedMind link isn't live until Christian sends it. Keep it on the page, or hold it until the link arrives?
5. **The insert card's default leader note** is a placeholder: "We want you to be sharp, strong, and well for the long run…". Each company can send its own note. OK as the default?

**Decisions:**
6. **The beta companies.** Names of the first companies, or let the PEO choose their codes. Only a test code exists today.
7. **Labs.** A1C and cholesterol are entered at the start and again at week 12, not every week. OK?
8. **Which challenge runs first:** steps (recommended), the sleep week, or hydration.
9. **Still open from before:** the name (working name "My4MLife at Work"), the price per employee per month ($0 or $3–6), My4MLife brand or the PEO's brand, and employee pricing vs the no-discount rule.

---

## 3. Going live: the order, and what each step needs

Nothing below happens without your OK. Each step uses its deploy script.

| Order | What goes live | What it needs first |
|---|---|---|
| 1 | **App account settings.** The app can read the company tag and save lab numbers. | Nothing. Safe to go first. |
| 2 | **Assessment service.** Tags each sign-up with their company and saves the MindSpan score. | The beta company codes added (item 6), or it goes with the test code only. |
| 3 | **Email service.** Accepts the /work pilot-request form. | Must go **before** the website, or the pilot form would fail. |
| 4 | **Website.** /work, the privacy page, the one-pager, the join link, and the results next-step card. | Your copy approval (items 1–5). |
| 5 | **The app.** Brain Risk Map, labs, and the company challenge card. | Steps 1 and 2 live. |
| 6 | **Step-challenge service.** The company leaderboard. | Your choice of first challenge and its dates (item 8). |

After step 4, Claude makes one test sign-up with the test company code to confirm
the tag lands, and removes that test record only with your OK.

---

## 4. Good to know

- **The company link format is `my4mlife.com/work/join?org=acme`.** The shorter `/work/acme` would need a change to how the site is hosted, which can come later.
- **The ConnectedMind step is built to their linking rules** and switches on when Christian's link arrives. Claude also removed two old phrases from that section that their rules don't allow: "clinical-grade screening" and "best tool we've found".
- **The /work pilot form asks** for name, work email, company, number of employees, an optional phone number, and consent. Requests reach the same inbox as the site's other forms.
- **Employees own their accounts.** Leaving a company only removes them from that company's group totals.
