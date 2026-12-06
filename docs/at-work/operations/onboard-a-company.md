# Onboard a company

Owner: account lead and launch partner.

**Self-serve is the default.** Any employer starts a pilot at `https://www.my4mlife.com/work/start` (about a minute, no human needed). The form creates the company in the registry, writes the signer to the Contact list (source `work-signup`), emails the signer the join link, launch-kit link and next steps, and sends an internal notification. The same email and company name returns the existing code, so a double click is safe. Companies arriving through a PEO link (`/work/start?peo=<peoId>`) are tagged to that PEO automatically. The command in step 3 below (`work-org.mjs`) is the **manual fallback**: use it for a company that cannot use the form, for a custom code, or to fix a record. Self-serve companies skip steps 1 and 3; check the new row in the internal notification, then continue from step 2 (log the pilot) and step 4 (insert card) when the company wants printed cards. Rewards and HR reports are never switched on by signup; do those steps below as usual.

No engineer or deploy is needed to add a company (one command, step 3); the engineer is only needed for problems. Time from signed pilot to launch: about 10 days.

## What you need before you start
- A signed or confirmed free 90-day pilot (agreement by reply email is fine; keep the thread).
- Company name, a short code, the name and title of one leader who will sign the insert-card note, an HR contact, and the approximate headcount.
- If the company comes through a PEO or broker, the partner's id (see partner-peo-channel.md).

## Steps
1. **Pick the org code.** 2 to 32 characters: lowercase letters, digits, hyphens. Example: `acme`. The code goes into every link and cannot be changed later without reprinting cards. The command in step 3 refuses a code already in `orgs.ts` and never reuses a code that exists in the registry table.
2. **Log the pilot.** Add a row to the pipeline tracker (`docs/launch/at-work-b2b/pipeline-tracker.csv`) at stage `pilot agreed`. Record the agreed start date. Day 1 is the day the registration window opens.
3. **Register the company (one command, no deploy).** From the repo root (needs AWS access):
   `node infra/scripts/work-org.mjs create --code acme --company "Acme Co" [--peo <peoId>] [--hr-email hr@acme.com] [--headcount 120] [--card --leader-name "Jane Doe" --leader-title "CEO"]`
   It prints what it would write (dry run). Check it, then repeat with `--apply`. Use `--peo` with the PEO's id if the company comes through a PEO; otherwise the code is reused. It writes company-level fields only, never an employee's data, and it never reuses a code. The company is live within about 5 minutes (the signup function caches the registry). `--card` also writes `docs/at-work/insert-card/acme.json` for step 4. Other commands: `list`, `rename --code acme --company "New Name"`, `deactivate --code acme` (each dry run until `--apply`). A company that is not registered still lets people sign up normally, but their results will not count toward the company, so do this before cards are printed. Old codes in `orgs.ts` (`loman`, `test-co`) keep working as a fallback.
4. **Make the insert card.** From `docs/at-work/insert-card/`:
   - if `--card` did not already create `acme.json`, copy `test-co.json` to `acme.json`; fill in `code`, `company`, `leaderName`, `leaderTitle`, and `note` (2 to 4 sentences in the leader's own words; no prices, "FDA" or "coming soon").
   - run `python3 make_card.py acme.json`
   - open `out/acme-card.pdf` (page 1 front, page 2 back). Print a proof and scan the QR with a phone. It must open `https://www.my4mlife.com/work/join?org=acme&src=book-acme`.
   - send the PDF to the company leader for approval. Do not print until the leader approves the note.
5. **Confirm the link.** No deploy. After about 5 minutes open `https://www.my4mlife.com/work/join?org=acme`, then run a test signup and check the company appears in the app (the join page itself does not show the company name).
6. **Build the launch kit.** Open `https://www.my4mlife.com/work/launch`, use the Launch Kit Generator (five boxes), and print or save the emails, posters, huddle cards and the Slack or Teams post. Send them to the company's HR contact for approval. They send one email; you do the rest.
7. **Set the kickoff.** Agree a date with the company, 3 to 10 days after the first email. Choose live, virtual or recorded (see run-the-kickoff-talk.md). Book a presenter. Create the QR for the room with `src=kickoff-<company>` in the link.
8. **Rewards (optional).** If the employer wants rewards, follow fulfill-rewards.md, "Turn rewards on for a company." Do this before day 1 so the first milestones count.
9. **Open the registration window.** On day 1 the company sends the email and posts the poster. Watch sign-ups daily for the first week (see kpis.md, registration rate). If fewer than 10 people have joined by day 7, the HR report will be suppressed, so ask the HR contact for a second nudge, a manager huddle, or a QR at the lunch table.
10. **Report setup.** Follow monthly-hr-report.md to set the HR contact and turn reports on after the dry run looks right.
11. **Day-30 and day-90 calls.** Day 30: share the group totals and what is working. Day 90: the cohort report plus a short wrap-up session for the whole company. Update the pipeline stage each time. At day 90, ask plainly whether the company wants to continue.

## Done when
- The company is in the registry (`work-org.mjs list` shows it) and a test signup is tagged to it.
- The leader approved the insert card; a proof scanned correctly.
- The kit was approved and the kickoff has a date.
- The pipeline row says `launched`.

## Common problems
- Signups are not counted for the company: the registry write was not applied (re-run `work-org.mjs list`), it has been under 5 minutes, or the code has a typo.
- Company wants to see who joined: the answer is no. Offer the group registration rate instead.
- Company wants to know who took a physician step: the answer is no, never. This is part of the privacy promise.
