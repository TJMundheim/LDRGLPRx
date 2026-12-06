# Fulfill rewards

Owner: reward fulfillment. Engineer on duty does the settings step. Employers fund and choose their reward. My4MLife tracks the milestones and delivers the reward. Rewards are for taking part, never for health results.

## Privacy rules
- The employer never sees who earned a reward. The HR report only shows two numbers: rewards earned and rewards delivered.
- Open the queue only to deliver. Do not copy names or emails into chat, tickets or spreadsheets.
- Delivery goes to the email the employee gave the program, outside the app (for example an e-gift card). Never send a reward to the employer.
- Never tie a reward to a score, a lab or a health result. Milestones are points or weeks of taking part.

## Turn rewards on for a company (engineer)
1. Get from the employer in writing: the reward (for example "a gift card"), the milestone (points or weeks), the maximum rewards per employee, start and end dates, and a headcount.
2. Dry run from the repo root:
   `node infra/scripts/work-reward-config.mjs --org acme --reward "Gift card" --milestone points:500 --cap 2 --starts 2027-01-01 --ends 2027-03-31 --hr <hr contact email> --headcount 120`
   It prints the item and writes nothing. The company must already exist: in `orgs.ts`, or added with `infra/scripts/work-org.mjs`.
3. Check the output with the account lead. The program owner approves turning rewards on.
4. Add `--apply` to write the settings.
5. To turn rewards off for a company: `node infra/scripts/work-reward-config.mjs --org acme --off --apply`.

Points are scored nightly by `lambdas/work-points-scorer`. Its schedule is created disabled by its deploy script; the engineer enables it once, with the program owner's go-ahead, and then it runs every night.

## Deliver rewards (every working day while a company has rewards on)
1. Sign in to the member app as an admin and open the Admin area, then the Rewards tab (component: `WorkRewardsPanel`).
2. The list "Rewards to deliver" shows first name, company code, the reward, the date earned, and where to send it.
3. Buy or issue the reward as the employer agreed. Send it by email to the address shown.
4. Type a short delivery note if useful (for example "e-gift card sent"), then click "Mark delivered." The row moves to "Delivered."
5. If a row shows "no email on file," do not guess. Ask the member through the app's support path, then deliver.
6. Aim to deliver within 2 business days of the earned date.

## Weekly check
1. Count the rows left in the queue. If any are older than 5 business days, escalate to the program owner.
2. Tell the account lead how many were delivered for each company, as numbers only.

## Not built yet
- Employer billing for rewards (invoice and reconciliation) is handled by hand through the account lead.
- No automatic reward purchase; delivery is manual.
