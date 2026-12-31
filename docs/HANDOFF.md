# ===================================================================
# COMPLETE PROJECT HANDOFF — My4MLife (repo: LDRGLPRx)
Last updated: 2026-12-28 (newest entries at the TOP and at the very BOTTOM)
# ===================================================================


## 2026-12-27 (afternoon) — LIVE: New Year offer to Jan 15 + free e-book with first GLP order (TJ: "Extend to Jan 15", "Yes, do the free PDF book offer", then blanket OK to finish)
- New Year $50 off first one-month GLP order AND patch ambassador $100 now end Fri Jan 15 (first closed instant 2027-01-16T06:00:00Z) in offers.ts + website newYearOffer.ts (35fe0798).
- Free Count Yourself Skinny e-book (fd658243): first GLP order (any kind, ambassador included; not refills/renewals/patch) placed before 2027-02-01T06:00:00Z gets quote.freeBook at order time (push-patch-intake approval-quote.ts); after a successful charge settleApprovedCharge → sendFreeBookOnce (decision-core free-book.ts) claims freeBookSentAt, emails the PDF from drtj as an attachment, never blocks approval; on failure releases the claim and alerts TJ (send by hand). PDF private at s3://my4mlife-digital-fulfillment/count-yourself-skinny.pdf (v6; public fetch 403); NEVER add it to deploy-bucket-policy.sh. Order-page line hides after Jan 31. KDP Select is OFF for the CYS Kindle, so the PDF giveaway is allowed.
- Deployed 2026-12-27 in order: PDF upload → push-patch-decision, push-patch-decide-admin, push-patch-reminder, order-handler → push-patch-intake → website. Live IAM checked; patch price preview OK ($650 / $550 auto-ship); 0 errors in logs after deploy. push-patch-refill NOT redeployed (bundles the date but never uses it).
- Copy cleanup live (d81613ce): no brand names tied to our compounded GLPs, no "FDA-approved" for ours (/rx/weight-loss, /solutions/weight meta, blog x2, dormant questionnaire).
- Known: website/tests/push-patch-coordinator-cta.test.ts has 2 pre-existing failures ('sms:' regex inside an inline script on /go/push-patch and /heritage).
- Market notes + G9–G11 scripts: docs/plan/glp-messaging-next-week-2027-01.md. Open for TJ: one New Year email to the contact list (outreach still on HOLD).

## 2026-12-27 — Content week plan (TJ shoots Dec 28 and 29)
- TJ: book videos Mon Dec 28 (ready for Claude by afternoon), GLP videos Tue Dec 29, posted from then through the Jan 1–15 New Year wave; Push Patch educated question-first in January ("Would you like a way to get most of your peptides in without a needle?"), explained only to people who respond.
- Plan: docs/launch/content-week-2026-12-28.md. GLP scripts G1–G8 (Meta-safe: no price, no order link, no medicine names, no "prescription"; CTA = free call at /consult, IG bio link pending TJ's yes): docs/launch/glp-videos-2026-12-29.md. Push Patch series from Jan 19: docs/launch/push-patch/curiosity-series-january-2027.md.
- Offers: (1) Jan 15 extension and (2) free e-book are LIVE (see above); (3) a free "First 30 days" guide page is still just an idea.
- Trimming: no ffmpeg; use /usr/bin/avconvert --start/--duration (built in). Posting via Claude in Chrome after TJ's yes for each post.

## 2026-12-26 — Website deployed (At Work session wording)
- TJ: "Yes, deploy it." Ran `bash website/deploy.sh`. /work/program and /work/talks now say the first few weekly sessions are live, then recorded to watch anytime. Checked live at 402px.
- Still NOT deployed: zoom-ops, ops-agent, nurture-worker (wait for new Zoom app keys from TJ).

## 2026-12-23 — Prep while TJ is off until Dec 27
- Book videos: shoot Sun Dec 27; posts Dec 28, 29, 30, Jan 1, Jan 2; five captions drafted (book links only) in docs/launch/book-videos-2026-12-21.md.
- Zoom fixed in code, NOT deployed (432e249f): weekly cohort books Monday 7 pm Central (was Wednesday ET); At Work pages say first few sessions live, then recorded. Still needs new Zoom app keys from TJ (saved ones refused), then deploys of zoom-ops, ops-agent and nurture-worker on TJ's OK (website deployed 2026-12-26). The old rule still carries the Wednesday text until ops-agent deploy.sh runs.
- Checked: Jan 15 offer (moved from Jan 10 on 12-27) turns itself off (server + page). Stephanie's $300 refill + Kyla credit already set (Dec 18), so the Jan 3 reminder is right.
- Calendar to Feb 19: docs/plan/january-2027-calendar.md.

## 2026-12-22 — Facebook removed the GLP link comments; account restricted
- Facebook account status: two "Prescription drugs" removals (Dec 20, Dec 21). Both are the link comments to /go/glp-1 (the Dec 21 one is the comment Claude added). Both GLP posts and the Instagram post are still up.
- Restrictions: no groups and no calls until Dec 22, 2026; no live video and no ads until Feb 19, 2027.
- Rule from now on: no links to order pages on Facebook/Instagram (memory feedback_meta_no_rx_links). The ambassador kit's "link in comments" steps need rewriting before anyone posts again.

## 2026-12-21 — Facebook GLP post: two copies
- TJ shared the Instagram GLP post to Facebook (blue card picture). Link comment added to it 2026-12-21 (utm_source=facebook, glp-newyear-tj).
- Last night's text-only Facebook copy (2 likes, 1 comment) stays up too. TJ 2026-12-21: "Keep both." Don't delete either one.
- Book video scripts for the Dec 21 shoot: docs/launch/book-videos-2026-12-21.md.

## 2026-12-20 — Dr. TJ's own GLP post (TJ: "Yes, post it")
- LinkedIn: POSTED + first comment with https://www.my4mlife.com/go/glp-1?utm_source=linkedin&utm_medium=social&utm_campaign=glp-newyear-tj (organic; declined LinkedIn's boost offer).
- Facebook (personal profile): POSTED 2026-12-20 + first comment with utm_source=facebook. Instagram: POSTED 2026-12-20 with the card (TJ signed in; Facebook cross-share turned off for this post only). Instagram signs in with a personal email TJ has (it tries an old default first). TJ wants all social logins moved to a My4MLife email soon, not tonight. Live on all three; TJ's phone apps were slow to show the posts. Instagram uses docs/launch/partners/images/glp-this-is-the-year-1080.png, caption ends "my4mlife.com/go/glp-1". Use utm_source=facebook / instagram. Never boost (Meta needs telehealth certification).

## 2026-12-19 — Ambassador GLP posts refined (DRAFT, nothing sent)
- New kit: docs/launch/partners/ambassador-glp-posts-january-2027.md (5 weekly posts Dec 26-Jan 31, 3 group posts, replies, DMs). GLP only; replaces the 12-18 kit. Wording awaits TJ's approval.
- First ambassador's follow-up email was SENT by TJ 2026-12-19 8:39 pm CT (old wording). 2026-12-20: that ambassador is a family member and beta tester, so her posts drop the commission line and disclose the family tie instead (FTC). Corrected reply SENT 2026-12-20 (TJ: "Send it"). She signed AA-2026-12 (2026-12-20 14:05Z) and posts today. NEXT: payout setup (connect-onboard KYLA, live) within one business day, with TJ's OK.
- Combo post with pictures is drafted in docs/plan/glp-packages-2026-12-18.md; hold it until the combo is live (TJ 2026-12-19: "that will be the next post"). Keep pictures and health details out of the repo.

## 2026-12-19 — Practice clutter DELETED (TJ: "Delete the practice orders and test accounts")
- Deleted: 8 Orders + 8 PatientRecords (contactId `proof`), Contact stack-proof@example.com, and the test@example.com login + Users row. The notes below that list them as open are done.
- Also deleted (TJ: "Yes, delete them"): the 12 Subscriptions + 58 Touchpoints test rows linked to that contact. Nothing from the 2026-12-18 practice run is left in the live tables.

## 2026-12-19 — At Work people split from Protégés (LIVE, TJ: "Yes, deploy the At Work split")
- TJ: "Build the split". Finishing the assessment labels everyone 'protege', so At Work employees showed in the morning report and the admin list, would be in the Protégé mailing list export, and were in the Monday cohort Zoom invite scan (ops-agent). No invite went out: every run needs TJ's approval and Zoom sign-in has failed (invalid_client) since at least Oct 26.
- At Work = Contact has `workSince` or `orgCode`. New fields `workSince` (once) + `workGroup` (company, 'Demo company', 'Spouses and partners', 'Book readers') written by audit-complete. protegeSince/lifecycleStage unchanged.
- Morning report: cohort by name; At Work as a count per group, never names. It now reads all pages, and idle ops runs are counted but not printed (also fixes "undefined" and "[object Object]").
- A regular Protégé who later uses a company link moves off the Protégé list (their account already moves to the work program).
- Tests: audit-complete 191, daily-digest 17, backfill 21, ops-agent 10, cdk 165, app admin 99. App full suite 770/777, 7 known environment failures.
- DEPLOYED: audit-complete, daily-digest, ops-agent, infra/clientportal (Protege.workGroup + listProteges resolver only), app. Function settings unchanged.
- Live checks, nothing created or sent: live code = this build; both new Contact writes accepted by DynamoDB (conditional no-op); live resolver on real rows labels 4 At Work; Monday invite list went from 26 to 22 people. NOT seen yet: a real company sign-up, the first report (6 am ET Dec 20), the admin list signed in.
- Mailing list export is run by hand. ZOOM before January: ops-agent sign-in is broken and its job books Wednesday 7 pm ET, while the site and Logbook say Monday 7 pm Central; /work/program says the employee session is "live" but TJ wants it pre-recorded (2026-12-19).
- PostHog inventory: docs/legal/posthog-inventory-2026-12-19.md. Nothing deleted; attorney should see it before TJ decides on deletion.
- The 8 false refill emails from the practice run are in TJ's Gmail trash (TJ asked).

## 2026-12-19 — Packet fix + analytics fix DEPLOYED (TJ: "Yes, deploy both")
- Deployed export-clinical-packet, then the app, then the website. Stacks still hidden: no add-on on /go/glp-1, /go/glp-super redirects, not in the sitemap.
- Packet proof: live code hash = this build; every stored GLP order (7: one real, six practice) re-rendered read-only, none shows the false answers, all show a Product row. The stored copy of the real order's old packet was NOT regenerated.
- Analytics proof: real Chrome, writes blocked, PostHog bodies decoded for /go/glp-1 (health check answered and failed), /assessment, app: only /e/ traffic events, no email, no health words, no recordings. PostHog still learns that someone did not pass (lp_glp1_screen_fail), not why. Finishing the assessment was checked by tests only, not live.
- STILL TO DO: data already in PostHog remains. Inventory it (needs TJ signed in to PostHog), then TJ decides on deletion; attorney should know.
- CHECKING THE APP: never open app.my4mlife.com with `?new=1&email=`; it creates a real sign-in account. A check on 2026-12-19 left one for test@example.com (Cognito user + Users row d11b4570-7011-7004-6884-52952aa7445e). Add it to the practice clutter below; delete only with TJ's OK.

## 2026-12-18 (night) — Two live faults found (FIXED AND LIVE 2026-12-19, see above) + GLP stacks built, hidden
- GLP packet: every plain GLP packet printed seizures / pacemaker / pregnant = true, though never asked. Fixed in 09c67dcd. Deploy: `bash lambdas/export-clinical-packet/infra/deploy.sh`. The approval email was always right. One real order was affected (already approved).
- Analytics: the live site sends PostHog (no BAA) assessment answers, session replays, failed health-question ids, and addresses holding a treatment or an email. Fixed in 557ad432 on site + app. Deploy app first (`bash apps/clientportal/deploy.sh`), then `bash website/deploy.sh` (stack pages stay hidden). Data already in PostHog remains: after the deploy, inventory it and ask TJ about deletion.
- GLP stacks: BUILT, reviewed, all review fixes in (b4470d45), hidden and not deployed. All suites, 76-check phone walk and 12-week Stripe test-mode orders pass. Shown to TJ as pictures. LAUNCH NEEDS: TJ's yes; physician's dose, schedule and answers (past cancer detail, diabetic eye disease as a stop, labs); pharmacy's mixed-vial shelf life and vial vs syringe; agreement AA-2026-12 amended for the $25; attorney look at the combination consent. Deploy order: (1) export-clinical-packet, (2) push-patch-tracking + push-patch-ship-admin, (3) order-handler + stripe-events-retry together, (4) push-patch-decision, push-patch-decide-admin, push-patch-reminder, order-referral-notify, (5) app, (6) push-patch-refill then push-patch-intake, (7) smoke test plain GLP + patch, (8) `rx-refill-prices.mjs --rx glp1-stacks --apply --mode live`, then `new-year-coupons.mjs --apply --mode live`, commit glp1-prices.json, redeploy refill + intake, (9) `push-patch-promo.mjs ambassador-tesa CODE --usd 25`, (10) SHOW_GLP_STACKS on + website.
- Stack known limits: an auto-ship cancelled by hand in Stripe still shows as an active GLP in the duplicate warning; a patient using a different email is not matched; a brand-new Super Stack order always starts at box 1 (with a patch set); a held partner credit on a refill that did not ship is settled by hand.
- Practice clutter in live tables, all mode=test: 8 Orders rows and 8 PatientRecords rows with contactId `proof`, plus Contact stack-proof@example.com. Delete only with TJ's OK. For future test-clock runs, clear contactId + encounterId from the subscription metadata first, or the live order-handler picks the renewals up.

## 2026-12-18 — Push Patch auto-ship is $100 off EVERY order (LIVE, TJ: "Yes, deploy") + next steps
- Every customer, every 6 weeks: Metabolic $695, NAD+ Restore $600, Repair / Enhanced Glow / Wolverine / Calm Gut $550, Glutathione Radiance $450. Nothing pre-selected; no stacking with codes or links. Auto-ship is OFF for non-ambassador partners (Heritage) until TJ decides.
- Same release: auto-ship (GLP and patch) ends once the last authorized refill is claimed, and never starts with zero refills.
- Stripe coupon `patch-autoship-100` (forever, 7 patch products, test + live). 11 Lambdas, website and chat deployed; function settings unchanged. Live quotes checked for all 7 patches, KYLA (accepted), HERITAGE and typed codes (refused). No live order placed.
- Do not roll back order-handler, stripe-events-retry, push-patch-decision, push-patch-decide-admin, push-patch-reminder, push-patch-refill or the website past 5eefdfc2 on their own.
- Chat now says auto-ship can be canceled, not paused (support@, 48 hours).
- First ambassador's onboarding email SENT 2026-12-18 from TJ's inbox (TJ asked). After signing: `node infra/scripts/push-patch-promo.mjs connect-onboard <CODE> --mode live --apply` within one business day, then send links + first post (with before/after pictures once TJ has them; draft and what to confirm first are in docs/plan/glp-packages-2026-12-18.md).
- FOCUS through January 31, 2027 (TJ): GLP weight loss only in marketing; patches stay available but are not promoted.
- BUILDING (TJ 2026-12-18: "Yes, start building both stacks at these prices"; build only, deploy needs a new yes): GLP + tesamorelin $599/$649/$695 (auto-ship or ambassador customer $75 less) and Super Stack $1,049/$1,099/$1,149 ($100 less), any GLP. Contract + tasks: docs/plan/glp-packages-2026-12-18.md; rules in code: lambdas/_shared/push-patch-checkout/src/stacks.ts. Dark twice over: no live price ids, SHOW_GLP_STACKS off. Before launch: physician dose/schedule, mixed-vial shelf life, agreement amended for tesamorelin $25.

## 2026-12-18 — GLP auto-ship is $50 off EVERY order (LIVE, TJ: "Yes, deploy auto-ship once the review passes")
- Any customer, any date, with or without a link: Sema $275, Tirzep $300, Reta $345 every 4 weeks. One month stays $325 / $350 / $395; the New Year $50 off a first one-month order still ends Jan 15 (moved from Jan 10 on 12-27). Never stacks. Ambassador $50 per paid GLP order unchanged.
- Stripe coupon `glp-autoship-50` (forever, GLP products, test + live). Quotes carry `renewalCents`; a missing or wrong coupon sends the order to needs-review, never a full-price charge. Orders quoted before this keep their old terms.
- Order page: auto-ship or one month must be picked, nothing pre-selected. Signed reorder page (push-patch-refill) also gives the $50 off and no longer pre-selects auto-ship for GLPs; special refill prices are untouched.
- Consent `consent-telehealth-glp1-v4` is now really sent by the page (v3 never was; no GLP orders came in meanwhile).
- Proof: Stripe test clock, first order + two refills for all three medicines, all $50 off. Live page walked at 402px; live chat answers with the new prices. No live order was placed.
- Do not roll back order-handler, stripe-events-retry, push-patch-decision, push-patch-decide-admin, push-patch-reminder or push-patch-refill past 8806350d while push-patch-intake is live.

## 2026-12-18 — Push Patch order form: code box at the top + "not charged" line (LIVE, checked in the browser)
- A customer could not find the code box and thought saving the card was the payment. The box now sits in an order summary at the top of the health questions with Apply and a live total; a bold line above the checkout button says the card is charged only if a physician approves, with the total.
- Total comes from the read-only `POST /api/push-patch-intake` `{quote:true, skuId, promoCode?, ref?, w?}` (lambdas/push-patch-intake/src/quote.ts), same code path as the real order. Page logic: website/src/lib/orderQuote.ts.
- DEPLOY ORDER: push-patch-intake before website. Never roll the Lambda back past bb235fc8 while this page is live (typed codes would block orders).
- The code box stays hidden for anyone who arrived by a partner/ambassador link (codes and links never stack).
- Also fixed earlier the same day: /reorder now accepts GLP order ids.

## ▶ START HERE (as of 2026-12-18)

**NEW YEAR GLP PRICES + AMBASSADORS — LIVE 2026-12-18 ~2pm CT (TJ: "Yes, deploy"):** GLP $325 / $350 / $395, $50 off first GLP order and $100 off patches via ambassador links through Jan 15 (extended 12-27 from Jan 10), ambassador pay ($50 per paid GLP order incl. refills, $100 per patch), /ambassadors, agreement AA-2026-12, DFW alerts, optional care coordinator call. All 15 Lambdas, website and walkthrough deployed with env unchanged. Checked in a real browser to the card screen: $275 then $325, $300, $345 then $395, patch $450; practice checkouts expired. First ambassador's code KYLA is live; existing Reta patient set to $300 per refill with refills credited to KYLA. Do NOT roll back push-patch-decision, push-patch-decide-admin, order-handler or stripe-events-retry while intake is live. **Next:** TJ sends the sign link (attorney read first); after signing run `connect-onboard KYLA --apply` and send that link within one business day (first time Stripe Connect is used; confirm it is enabled). December commissions: `payouts --month 2026-12 --pay` after Jan 1, paid by Jan 15. Offers end by themselves at midnight CT Jan 15; take the January 15 line out of posts then.

**NEXT SESSION: WEIGHT LOSS MESSAGES FOR AFFILIATES + AMBASSADORS (TJ 2026-12-18):** TJ wants ready-to-post messages that affiliates/ambassadors can put in local groups (moms groups etc.), pushing hard on weight loss into January. A single personal post in a local moms group produced a GLP-1 patient in about 10 minutes; copy that formula: trusted local person + real story + one link + an order page that works. Start from docs/plan/new-year-sales-push-2026-12-14.md (step 2 already calls for three paste-ready posts; its "Don't" list still binds: build nothing new until Jan 31), docs/launch/partners/partner-kit.md, docs/launch/mass-market/day1-content-pack-2026-10-31.md. Pages: /go/glp-1, /go/push-patch, /go/lose-the-belly, /link-maker (tagged link per person + group). STARTED 2026-12-18 (TJ is staying in the same session; Projects = cloud threads, not a fit): three sample posts in docs/launch/partners/weight-loss-posts-2026-12-18.md, awaiting TJ's OK on the voice. OPEN for TJ: affiliates have no commission on GLP-1 today (partner codes are Push Patch only).

**AT WORK STATUS:** race, team, weight season and app access fix are all live. Waiting on TJ's phone retest at /work/try. TJ will then text four beta testers himself (texts are in TJ's Gmail; names are kept in memory, not here). Testers join the demo company; move them to their own group before Matt/Paula are invited in January. Waiting on the ConnectedMind link (TJ sends the Gmail draft).

## Earlier start-here notes (as of 2026-12-03)

**At Work red/green (2026-12-06, TJ "Yes, fix them" + "Yes, deploy"):** review in docs/at-work/review/red-green-2026-12-06.md. Every non-decision red/yellow fixed and DEPLOYED 2026-12-06 (AppSync recordAdherence, audit-complete, work-hr-report-monthly [rule still DISABLED, SEND_ENABLED=false], work-org-signup, app, website). Walked live at 402px as employee, spouse and consumer. Test 3 invitation sent to tjshcacs@gmail.com (suggests tjshcacs+test3@ for a fresh employee). OPEN for TJ: the six D items in the review doc, (7) RESOLVED 2026-12-07 TJ 'Yes, switch them': existing accounts arriving via company/partner link switch to work track + workStartedAt (commit 8eddecb7, deployed); Kyla's account moved to work/partner by hand 2026-12-07; also fixed audit-complete IAM (Users GetItem, WorkOrg Scan) that broke profile seeding after the 12-06 deploy; consumer nurture SQS queue my4mlife-nurture-queue does not exist (possibly intentional, outreach hold), (8) no public org-code→company-name lookup for the join page greeting. App home screen after sign-in was verified by tests/code review only (no live sign-in without a real code email).

**2026-12-07 TJ ANSWERED THE SIX D ITEMS:** (1) finish *Still You* from the site (draft-v3 in progress, docs/book-at-work/draft-v3/); (2) weekly group session WILL happen, no day/time yet ("we'll email you the day and time"); (3) monthly HR report: switch on with the FIRST employer client (reportsEnabled for that org + SEND_ENABLED=true + schedule), not before; (4) "Tell the app" for employees; (5) lessons APPROVED (LESSONS_APPROVED_ALL=true); (6) launch is SELF-SERVE (no named launch partner; kickoff talk optional). First company: Fidelity / Alamo Title, or Loman (waiting on feedback). DEPLOYED 2026-12-07 b73bdf25 + a6df4a41 + e6a163b9 (website, app, audit-complete; TJ "Yes, deploy"; verified live: /work/launch "Launch it yourself, in a week", talks "We'll email the day and time", program week 15 chair-stand retest, app "Tell the app" + week-1 lesson card, lambda Successful). Employer walkthrough page (private artifact): https://claude.ai/artifact/StgfJfQ3AeNxhirkd2Pw8D **STILL YOU DRAFT 3 (2026-12-07):** docs/book-at-work/draft-v3/ (matches live site+app; opus review, 16 fixes applied; CHANGES.md lists still-open items for TJ: personal note, Fort Worth, Randall permission + [VERIFY] checks, ISBN). Reading copy (private artifact): https://claude.ai/artifact/3rVjPd852SsVf15BnRy8bx. Also DEPLOYED: /work/program week 15 = chair-stand retest; lesson 18 + week 18 card "7 minutes"; lesson 12 "one slow bite".

**2026-12-18 APP ACCESS FIX — DEPLOYED (TJ "Yes, deploy"):** only LeadCaptureApi CorsConfiguration changed. Verified with browser fetches from app.my4mlife.com: challenge-board, team-board, weight-season, family-link, team (POST), customer-portal-session all return 401 (reachable, sign-in required) instead of "Failed to fetch"; checkout + lead-capture preflights still OK. Race card and weight card both checked at 402px in a local preview with live demo data (race: 632 mi, past Fort Worth). Still NOT walked: signed-in app + a real weigh-in save (TJ retest via /work/try). Background on the bug:

**2026-12-18 APP COULDN'T READ THE WORK BOARDS (fixed above):** shared HTTP API v9svm8ds74 CORS allowed only POST + Content-Type, so the browser preflight blocks every signed-in call from app.my4mlife.com. Confirmed in a real browser ("Failed to fetch") for challenge-board and weight-season; team-board, family-link and customer-portal-session send the same Authorization header, so they are blocked too. Those cards render nothing on a failed fetch, so the Texas race/awards/weight cards have NOT been visible in the app; earlier "live" checks were direct Lambda invokes. Fix in lead-capture-stack.ts: allow GET + Authorization (same origins, JWT still required). cdk diff = that CorsConfiguration only. Deploy: `bash infra/clientportal/deploy.sh`, then re-run the browser fetch from app.my4mlife.com (expect 401, not "Failed to fetch"). Also: cdk tests were loading stale checked-in lib/*.js; vitest.config.ts now resolves .ts first (164/164).

**2026-12-18 WEIGHT SEASON — DEPLOYED (TJ "Yes, deploy"):** infra/clientportal (only RecordAdherenceResolver changed) → work-weight-season lambda + route → website → app, in that order. 85 practice weigh-ins loaded for demo-practice-1..5 (Dec 3 2026 to Mar 26 2027; future weeks appear as their dates arrive). Live direct invoke 12-18: Preseason day 77, 7 lbs together, 5 participants, Top Dave 1.2%, Most consistent Dave 3 weeks, no weights in the response; 401 without sign-in. Card checked at 402px in a local preview with the live data; signed-in app screens and a real weigh-in save NOT walked yet (TJ retest via /work/try). NOT redeployed: work-hr-report-monthly (committed fix so weigh-ins don't count as daily counts) — MUST deploy before that report is ever turned on. Season 1 starts 2027-01-01. Card doesn't show company rank (API returns it).

**2026-12-17 WEIGHT SEASON BUILT — NOW DEPLOYED, SEE ABOVE (TJ 'Go ahead and build the weight season'):** commit 8c4957f6; plan + Result + deploy order in docs/plan/at-work-weight-season-2026-12-17.md. New lambda work-weight-season (GET /api/work/weight-season), app weigh-in + WeightSeasonCard + stalled card, resolver allow-list adds count-weight (needs CDK deploy FIRST or every weigh-in is rejected), HR report + home counts ignore count-weight, privacy/trust copy. Practice weigh-ins script (85 rows, scratch demo-weight.mjs, dry-run checked) runs after deploy. Awaiting TJ 'Yes, deploy'.

**2026-12-17 WEIGHT SEASON PLANNED + CONNECTEDMIND LINK ASK:** TJ approved a '% lost' weight season (rules in memory + docs/plan/at-work-weight-season-2026-12-17.md, commit 01a68162): % not lbs, company-total headline, NO pace cap, 90-day repeating seasons, opt-in names, awards Top %/Most consistent/Held it off at day 180, stalled → GLP-1/consult card. NOT built; awaiting TJ go-ahead. ConnectedMind: step lives on the assessment results screen (CONNECTEDMIND_URL blank in assessment.astro, still hidden); plan also adds one line to the follow-up email. Gmail DRAFT to Christian asking for the dedicated link (+ per-company counts) is in drtj@my4mlife.com Drafts; TJ sends it.

**2026-12-16 NAME FILTER + COUNT-TO-TODAY — DEPLOYED (TJ "Yes, deploy"):** commit ea3a0439. Board names: resolver rejects rude words (BoardNameNotAllowed; substring list + whole-word list in upsertMyProfile.js; real names like Dick/Cassandra/Scunthorpe/Hitchcock pass); app shows 'Please choose a different name for the board.' Challenge + team boards count only rows dated <= today (UTC, so a new day starts 6 pm Central); response window stays the full month. Deployed: infra/clientportal/deploy.sh (only UpsertProfileMergeFn changed per cdk diff) → apps/clientportal/deploy.sh → both boards with CHALLENGE_METRIC=texas. Demo practice people now have steps for all of Dec 2026 + Jan 2027 (Dec 17–31 and Jan rows appear day by day); live 12-17: demo 593 mi, Top Tom, Most improved Keisha +14%, Most consistent Tom. TJ plan: Matt Lohman / Paula get the same employee intro email (/work/try) in January and play with the app.

**2026-12-16 OPT-IN NAMES + 3 MONTHLY AWARDS — DEPLOYED (TJ "Yes, deploy"):** commit 6ba28230; plan + review docs/plan/at-work-recognition-2026-12-16.md. Deployed in order: `bash infra/clientportal/deploy.sh` (AppSync UserPrefs/UserPrefsInput + showOnBoard/boardName, upsertMyProfile sanitizes boardName; also shipped the already-committed contact-upsert firstTouch/heardFrom fields to PostConfirmation + SendAppLink, harmless) → `bash apps/clientportal/deploy.sh` (Settings 'Show my name on the challenge board', card awards + Top 10 + Settings hint; separate getMyBoardPrefs query) → `CHALLENGE_METRIC=texas bash lambdas/work-challenge-board/infra/deploy.sh` (recognition only when ranked, only opted-in coworkers in caller's company, null for family accounts) → `bash website/deploy.sh` (privacy/trust/work/peo copy: names only if an employee turns it on; reports never name). Live checks: schema has both fields, board 200 + no errors, pages show new copy, no overflow at 402px. App screens NOT walked signed-in yet (TJ retest with tjshcacs@gmail.com). Demo practice people now named + opted in: Maria, Dave, Keisha, Tom, Linda (demo board: Top Tom 696 mi, Most improved Keisha +9%, Most consistent Tom 16 days). OPEN for TJ: board names are free text (no profanity/coworker-name filter); welcome email still says 'never a name' (true for reports); January steps for practice people still undecided; team-board not redeployed (unchanged behaviour).

**2026-12-16 CHALLENGE BOARD FIX DEPLOYED + DEMO PRACTICE PEOPLE (TJ "Yes, deploy" / "Yes, add them"):** work-challenge-board data.ts had filtered a Query on the Adherence SORT KEY since 12-03 (2de8d17b) → every live call 500 ValidationException, so the company AND team challenge cards never loaded for anyone. Fixed in 37eb24da (match action in code; data.test.ts), DEPLOYED both boards with CHALLENGE_METRIC=texas (deploy.sh defaults to steps: always pass it). Live check: demo company ranked, 554 map miles (between Abilene 455 and Fort Worth 605), team board 200, no errors. HR report + race email share the code (fixed, still OFF). DEMO PRACTICE PEOPLE: Users ids demo-practice-1..5 (orgCode/peoId demo, practice:true, no login/email/phone) + 80 Adherence count-steps rows 2026-12-01..16 (notes source practice). They make the demo company's race map show. Window is the calendar month, so in January they have no steps and the demo company goes back to warming up. Remove when TJ says: delete those 5 Users rows + their Adherence rows.

**2026-12-16 TEXAS RACE ON + TEST LOGIN CLEARED (TJ "turn on the race" / "Yes, delete them"):** DEPLOYED `CHALLENGE_METRIC=texas` on my4mlife-work-challenge-board + my4mlife-work-team-board via their deploy.sh (code unchanged since 12-09, IAM unchanged; both Successful, env texas, unauth 401). This overrides the 12-11 'race off until first client'. The map only shows once a company (or team) has 5+ people logging steps; below that the card says warming up, so a lone demo account never sees the map. Monthly HR report still ranks by steps/day. Monday race email still OFF. tjshcacs@gmail.com cleared for a fresh At Work retest: Cognito login, Users row, 2 AssessmentHistory rows, 17 Adherence rows deleted; Contact + PatientRecords KEPT (live GLP-3 · Reta order 2026-11-23). Next signup with that email = first-time welcome, not retake. Also: one Rx patient's manual refill auth reset to 0/2 after TJ added 2 pharmacy refills (TJ knows who).

**2026-12-16 PUSH PATCH CODE ELEN295 (TJ request):** live one-use code ELEN295 (promo_1UnIP6BSbDAyoIVyFsEN2gxI) on new coupon DZnD8oPc "Push Patch Metabolic $295 off" (applies ONLY to Metabolic) → Metabolic $795 → $500, for a returning customer's 2nd order (TJ knows who). Gmail DRAFT ready in drtj@my4mlife.com (subject "Your $295 off the Metabolic Push Patch"), link my4mlife.com/go/push-patch#blends; TJ sends it himself.

**2026-12-15 SOCIAL CLEANUP + BOOK VISIBILITY (TJ approved each step):** Instagram bio last line now "My new books 👇" over two bio links (CYS B0HRS79T35, UD B0HRTNDNRQ; TJ set links on phone). IG CYS + UD posts: full captions replaced "Link in bio"; UD adds "Who holds the pen in your family? Tag them." (also added to LinkedIn + Facebook UD posts). LinkedIn: headline now "Founder & CEO, My4MLife — cognitive repair starting in the gut | Author of Begin With The End In Mind, The Uninsured Decade and Count Yourself Skinny | 30 years building healthcare companies"; both book posts Featured; pull-up post "Doctor of Chiropractic" removed; Oct OCT2026 discount post deleted. Facebook: Oct 28 OCT2026 discount post deleted; no chiropractor posts found; UD link post pinned. NOT DONE: Instagram pinning is app-only (TJ to pin both book posts on phone); FB copy of the IG UD photo now carries the full caption + Amazon link (was "Link in bio"). Evidence: Kyla wedding photo 40 reactions/17 comments vs book-cover posts ~1 — TJ shooting a holding-the-book video next; captions to follow.

**2026-12-14 UD LINKEDIN OUTREACH — SENT (TJ approved the list + "You send them"):** 31 personal LinkedIn DMs from TJ's account to 1st-degree advisors (12), attorneys (8), CPAs (4), owner circles (2: Vistage chair, benefits adviser), Medicare/insurance/care (5), ~5:12–5:22pm CT. One approved 2-line note per person + UD paperback link (B0HRTNDNRQ). Names kept OUT of the repo (third parties); the record is TJ's LinkedIn sent messages. Matthew Lewis (MLF Legal) = leave off (TJ). Same day: UD + CYS posts live on LinkedIn and Facebook (link-preview cards). Next: reply to any responses personally; no second blast.

**2026-12-14 HOMEPAGE PUSH PATCH BUTTON (TJ asked) — DEPLOYED 2026-12-14 (TJ OK), checked live at 402px:** second gold hero button under GLP: "Peptides · no needle / Push Patch options → / One patch a week. Prescribed by our network's licensed physicians" → /go/push-patch, PostHog hp_hero_push_patch. Checked at 402px locally.

**2026-12-14 REFERRAL FOLLOW-UP SYSTEM (TJ chose: fully automatic referrer thank-you, tagged-link maker, instant order alert) — DEPLOYED 2026-12-14 (TJ "Yes, deploy all"; wording approved, THANKS_ENABLED=true): order-referral-notify created (Referrals table ACTIVE), push-patch-intake 16:57:06Z (env unchanged; role can invoke notify fn), website live (/link-maker 200, GLP form has referrer email). Did NOT send a test alert (test-send hold). VERIFY on first real order: TJ alert arrived, Referrals row, CloudWatch for both lambdas.** (1) Order forms (GLP + Push Patch) add "Their email (optional)" under "Who referred you?" → heard.email → Stripe metadata referrer_email (NOT on Contact; Contact.heardFrom = how/who only). (2) push-patch-intake finalize (ok path only) async-invokes NEW lambda my4mlife-order-referral-notify (src/order-notify.ts; non-PHI payload: product, first name + last initial, buyer email for de-dupe, heard, src_*). (3) order-referral-notify: writes Referrals table row (pk referrer email, sk buyer email; conditional = one thank-you per pair; seed for future reward system), sends thank-you from "drtj" via email-sender only if THANKS_ENABLED=true (deploy default false; `infra/deploy.sh --thanks on`), then emails TJ alert at drtj@my4mlife.com (subject "New GLP-1 order: Jane D. — referred by Sam" / from "<campaign>"). cs_test_ sessions: no thank-you, no Referrals row, alert "[TEST]". (4) Link maker at /link-maker (noindex, out of sitemap; /links is the existing public hub): pick page + channel + post name → utm link, copy, recent list. Tests: push-patch-intake 360, order-referral-notify 22, contact-upsert 107, website 623. Walked forms + link maker at 402px locally. DEPLOY ORDER: bash lambdas/order-referral-notify/infra/deploy.sh [--thanks on] → bash lambdas/push-patch-intake/infra/deploy.sh → bash website/deploy.sh. New infra: DynamoDB table Referrals, role my4mlife-order-referral-notify-role; push-patch-intake role +InvokeFunction on the notify fn.

**2026-12-14 PUSH PATCH SOURCE + "HOW DID YOU HEAR" QUESTION (TJ "Yes, add it" + asked for a who-referred-you question) — DEPLOYED 2026-12-14 (TJ "Yes, deploy to push patch and GLP1"): push-patch-intake LastModified 16:24:45Z, env unchanged (live, COA glp1+push-patch); website deployed; live forms checked at 402px. Referral REWARD system = TJ's future idea, not now. Verify on first real order with an answer (Stripe heard_how/referred_by, Contact.heardFrom, CloudWatch).** Push Patch page now sends first-touch `src` (inline read of m4m-ft, fresh v1 only) and pre-intake.ts applies withAttribution + Contact.firstTouch like GLP. Both order forms (GLP Glp1Landing.astro; Push Patch HealthForm.astro, pre-payment dialog only) gain optional "How did you hear about us? (optional)" select (friend/facebook/instagram/google/talk/book/trainer/other) + "Who referred you? (optional)" text ≤80, "We'd like to thank them." Sent as `heard`; lambda src/heard.ts sanitizes → Stripe session metadata heard_how / referred_by + Contact.heardFrom {how,who} (set once, contact-upsert). NOT in pending/PatientRecords or physician email. Tests: push-patch-intake 344, contact-upsert 107, website 607. Checked both forms at 402px locally (no overflow). No new AWS calls (IAM unchanged). Deploy = bash lambdas/push-patch-intake/infra/deploy.sh + bash website/deploy.sh.

**2026-12-13 FIRST LIVE GLP ORDER + ORDER SOURCE TRACKING (TJ):** First real GLP-3 · Reta order (stranger). PostHog trace (TJ signed in in the browser pane): Facebook link (fbclid, no utm) → homepage → hero "GLP options" → Buy GLP-3 → card saved in ~10 min (8:52–9:02 CST), charged on approval 10:17. Facebook sent only 6 visits in 3 weeks. **First-touch source tracking LIVE 2026-12-13 (TJ "Yes, deploy both"):** website/src/scripts/first-touch.ts + FirstTouch.astro (in BaseLayout) save localStorage m4m-ft for 90 days (referrer host, landing path, clean utm, click flag fb/google/ms; never ids/queries); GLP page sends it as `src`; push-patch-intake re-sanitizes (src/attribution.ts) into Stripe Checkout session metadata src_ref/src_landing/src_utm/src_click/src_at and Contact.firstTouch (set once). Deployed push-patch-intake 16:49Z (env unchanged: live, COA glp1+push-patch) + website; live check at 402px OK (first touch recorded, kept across pages, no fbclid value stored, GLP script loads reader). NOT exercised end-to-end with a real order: after the next GLP order, check Contact.firstTouch + session metadata and read CloudWatch. Push Patch lane does not send src yet. To read a source: Contact.firstTouch or Stripe Checkout session metadata.

**2026-12-11 LIVE AUDIT + WAIT FOR FIRST CLIENT (TJ):** Employee program audited: website, app, audit-complete, all work-* lambdas and the S3 welcome book are live and match main. Built-but-off items stay OFF until the first employer client signs (TJ): branded join page (work-org-public not deployed, WORK_JOIN_BRANDING=false), Monday race email + Texas race (work-race-weekly; add emailRaceOptOut to AppSync schema first), HR report sends (SEND_ENABLED=false), work SMS (toll-free number). Don't re-ask before then. The two uncommitted planning docs stay local by TJ's choice.

**2026-12-11 WELLNESS AT WORK — TWO EDITIONS (TJ):** AMAZON edition (paperback + Kindle) in TJ's voice: docs/book-my4mlife-at-work/draft/_MASTER-amazon.md → My4MLife-Wellness-at-Work-v1-bw-amazon.pdf (117pp, KDP print) + -amazon.pdf (color proof) + kindle/wellness-at-work-kindle-amazon-v1.docx. EMPLOYER edition = research voice (draft/_MASTER.md, S3 welcome copy). Book-reader signup path LIVE 2026-12-11 (TJ "Yes, deploy it"; lambda + website deployed, live walk at 402px OK up to the assessment; no reader signup submitted yet, so read CloudWatch after the first real one): /work/book → /work/join?rel=reader → assessment → audit-complete gives work track, no org/family. Needs TJ OK for `bash lambdas/audit-complete/infra/deploy.sh` + `bash website/deploy.sh` (IAM unchanged; lambda 186/186, website 588/588). Must be live before the Amazon book ships. Parent/spouse cards say "on their own account" with no company (app deployed 2026-12-11, TJ OK); TJ to run Kindle Previewer; TJ proofreads Amazon edition.

**2026-12-10 WELLNESS AT WORK: RESEARCH VOICE + KINDLE (TJ):** _MASTER.md = research/team voice (TJ's name only on cover + copyright); author-voice text in git history (5ba320ba). Welcome copy on S3 re-uploaded and verified. Kindle KEPT: docs/book-my4mlife-at-work/kindle/ (build_kindle_docx.py → wellness-at-work-kindle-v1.docx; Logbook → short 'Your Logbook' chapter pointing to the app or paperback). OPEN for TJ after proofread: (1) the retail Amazon edition (paperback + Kindle) still has the company page and employer framing, so it needs a retail version or a decision; (2) retail readers are sent to my4mlife.com/work and the app, so confirm an individual can actually join; (3) run the .docx through Kindle Previewer before upload.

**2026-12-10 WELLNESS AT WORK v1 (TJ proofreading):** TJ decisions applied (Chair-Stand Retest; Lancet kept, Boyle cut; copyright 'Dr. TJ Mundheim and My4MLIFE LLC'; 'chiropractor' removed everywhere incl. disclaimer/FAQ/bio; alcohol line kept; no photos, 3 drawn Part-opener SVGs; company placeholders kept). Cover built: docs/book-my4mlife-at-work/cover/ (teal/navy/yellow, CYS family; `python3 cover/build_cover.py --pages 118` for the Amazon/KDP edition (118pp after the fuller inside bio, 2026-12-11); back-cover wording APPROVED by TJ 2026-12-11; back URL = my4mlife.com/work/book per TJ). 118pp. Welcome-email copy RE-UPLOADED with these edits (TJ 'Replace it now'; verified live). Homepage: 2 photos + clickable book covers deployed. KDP author name → 'Dr. TJ Mundheim' on all books: TJ doing it himself. NEXT: TJ's proofread marks → v2 → KDP (TJ).

**2026-12-10 GO-LIVE (TJ: "Yes, fix and deploy"):** DEPLOYED via scripts: website (bash website/deploy.sh: /calm-switch, Wellness at Work title, 12 /work photos, family+welcome phone margins 66ec0a76), app (apps/clientportal/deploy.sh: Calm Switch card + reset, WorkHero, Texas race visuals, 18 week banners, race postcard photo), work book uploaded (upload-work-book.sh → deploy-bucket-policy.sh; 200 OK) THEN audit-complete (182 tests pass; no new AWS calls, IAM unchanged), main book v27 to begin-with-the-end-in-mind.pdf via NEW infra/digital-fulfillment/upload-main-book.sh v27 (200 OK, 322pp). Live walk at 402px: 13 pages, all photos load, no overflow, identity line present, no 'Still You'. App photos 200 on app.my4mlife.com; app home banners not seen live (needs sign-in). Texas race still CHALLENGE_METRIC=steps (TJ's call). Still OFF: HR report, Monday race email (needs emailRaceOptOut), branded join page, SMS (toll-free). KDP uploads of v27 = TJ.

**2026-12-10 CALM SWITCH ROLLOUT (TJ: "put it in the main book next... update everything you can"; nothing deployed/uploaded):**
- Library: docs/calm-switch/LIBRARY.md (Hum Break signature; 9 practices; 30 texts wait for toll-free SMS).
- Wellness at Work book: Ch3 section p.22 + back page p.65 (119pp).
- Main book v27 (322pp): Ch5 "Flip Your Calm Switch" p.83 + glossary; PDFs, Kindle docx, re-spun wraps (hardcover spine 0.7936in is an estimate; check KDP calculator). S3 still v26: re-upload to begin-with-the-end-in-mind.pdf only with TJ's OK. KDP upload = TJ.
- Website /calm-switch built (links from /solutions/gut, /solutions/nervous-system, /work/program). Not deployed.
- App: Calm Switch card + 3-min guided reset on work, cohort and family homes; bonus only (local tally). Not deployed.
- Talk deck v4.6: slide 19 hum-together moment (evening/guest editions unchanged, still v4.5).
- Photos 2026-12-10: ALL 32 generated in Artlist, downloaded (one per page load in a reused tab beats Chrome's multi-download block), originals in ~/Downloads/work-photos/raw/. PLACED (cd87bf1a): 12 on /work pages (hero = walking meeting; broken still-you-book img removed), 18 app week banners 3:1 1206x402 (WorkHero already reads /images/weeks/week-NN.jpg), race postcard photo in TexasRace.svelte. Walked 13 /work pages at 402px: all load, no overflow. App banners verified by build/tests only (needs sign-in). NOT deployed. Go-live bundle awaiting TJ's OK: website + app + welcome-email book swap (upload-work-book.sh → deploy-bucket-policy.sh → audit-complete) + main book v27 S3 re-upload.

**REMIND TJ (asked 2026-12-10):** (1) vagus nerve: "Calm Switch" library drafted at docs/calm-switch/LIBRARY.md (Hum Break signature, 30 text prompts), awaiting TJ review + his references; (2) toll-free SMS number setup. Book title LOCKED by TJ: *My4MLife Wellness at Work: Small daily habits for more energy, a healthier body, and a sharper mind, at work, at home, and for life.* Applied to book, app lessons, 5 website pages, welcome email (not deployed); Still You retired. Files: docs/book-my4mlife-at-work/My4MLife-Wellness-at-Work-v1.pdf (+ -welcome.pdf).

**2026-12-10 BUILD DAY (TJ: "build everything you can"; nothing deployed):**
- Book: *The My4MLife Way at Work* (working title; TJ said "The My4MLife at Work", confirm A/B) — docs/book-my4mlife-at-work/ (116pp, 18-week Logbook = app weeks, every-shift + WFH guidance, "Your Day, Your Shift" table p.63). `python3 render.py --pdf` (print, company box) / `--generic --pdf` (welcome-email edition). Open items in NOTES-for-TJ.md (week-15 name, Boyle 2010 + Lancet 2024 sources, night-shift eating hours = TJ's rule of thumb, copyright TJ Mundheim). Copy in ~/Downloads.
- Welcome email swap built (3e08b28f): work emails link the new book. Deploy order: infra/digital-fulfillment/upload-work-book.sh → deploy-bucket-policy.sh → audit-complete deploy.sh; curl -I the URL. Do NOT deploy audit-complete before the upload (404 link).
- "Still You" is still named in apps/clientportal/src/lib/content/lessons.ts ("Read more in your book, Still You") and website work.astro, work/launch, welcome, faq, program, data/work.ts → swap to the final title once TJ confirms; /work hero + book images (hero-team.jpg, still-you-book.jpg) never existed.
- Texas map race (5f89bc90 + 59f39b38): SVG Texas map, every team marker, full-screen overlay (cast to TV), passed-town postcard. App not deployed; race metric still steps.
- work-race-weekly lambda (33e99c5f, 59f39b38): Monday race email, OFF. Before switching on: add `emailRaceOptOut: Boolean` to UserPrefsInput + UserPrefs in infra/clientportal/appsync/schema.graphql (deploy), Settings switch, skip in run.ts, footer line.
- App first minute (71ba98ec): WorkHero (week X of 18, move, one action, streak), week photo slot /images/weeks/week-NN.jpg with gradient fallback; audit + next ideas docs/at-work/app-first-minute-2026-12-10.md. Note: restyle also reaches family-tag members' simple home (headers unchanged).
- Photos: docs/at-work/photos/shot-list-2026-12-10.md (12 website, 18 week banners, 2 race postcards). TJ generates in Artlist → ~/Downloads/work-photos/ → Claude places.

**2026-12-10 TJ walked the demo:** likes it, "not blown away"; site/app "sterile and clinical" (only 2 of 28 /work pages have a picture; the app has none); Texas race must be highly visual (today: thin line on the cards, metric still steps). New idea: workplace edition of Count Yourself Skinny + 18-week Logbook as the welcome-packet PDF (titles/outline pitched in chat; relation to *Still You* = TJ's call). TJ: take more time, no presenting to Matt Loman or Paula until it's great. Toll-free SMS: TJ said remind him later (memory project_sms_tollfree_pending).

**2026-12-09 Employer demo LIVE (TJ: "make these adjustments and send me a link"):** https://www.my4mlife.com/work/try → /work/join?org=demo&src=demo (one line: "You're trying exactly what your employees get...") → same assessment → same welcome email + one bottom line to /work/reporting (sample report) → app. ORGS 'demo' = { company: 'Your company', peoId: 'demo' } (own peoId: never in a real board/report; never give it a WorkOrg row with reportsEnabled/hrEmail). Deployed (9614ba1c): audit-complete, work-team-board, work-challenge-board (also ships the Texas race code; CHALLENGE_METRIC still steps), website. Walked at 402px: try→join redirect, demo line shows (hidden on fidelity-title), Continue carries org=demo&src=demo; email rendered locally. TJ walks it himself before anyone else gets it (use a fresh email: an existing account taking the demo gets re-tagged to 'demo'). Employees get only the welcome email today. TJ said turn the texts on (2026-12-09) but they CAN'T go yet: AWS SMS account is in SANDBOX, no origination phone number, no registration (checked: pinpoint-sms-voice-v2 describe-phone-numbers empty, ACCOUNT_TIER SANDBOX). Needs: buy a toll-free number + toll-free verification (TJ approves purchase + business details), then production access via AWS support case; only then SEND_ENABLED=true + enable rule. Daily check-in texts are built but OFF for everyone (work-sms-reminders rule disabled, SEND_ENABLED=false; opt-in is in app Settings). Demo signups land in Contact with source 'demo' + tag org:demo (they count in the daily digest).

**2026-12-09 Genesis v8 deck to Joe:** Joe Hunt replied Dec 8 asking for "the actual presentation without notes, ASAP." Reply DRAFTED in drtj@my4mlife.com (thread 1a23253ff38c8713) with the blank-template v8 PDF attached (photos trimmed to 9.5 MB to fit; text, charts and QR codes unchanged; 69 pages) + the slide 35 wording question. NOT sent; TJ sends. Full-size originals stay in ~/Documents.

**2026-12-08 Texas map race (TJ: "Add the map race across Texas"):** new challenge type `CHALLENGE_METRIC=texas` on work-challenge-board + work-team-board. Route El Paso → Midland → Abilene → Fort Worth → Dallas → Waco → Austin → San Antonio → Houston → Galveston (1,161 map miles; lambdas/work-challenge-board/src/texas.ts, sent to the app as `route`). 1,000 steps = 5 map miles; each person = total steps in the window / 200; team/company = mean over loggers; same 5-person minimums; nobody named. App: texasRace.ts + TexasRouteBar.svelte on both challenge cards (checked at 402px). Steps/sleep/water unchanged; default stays steps. NOT deployed. To turn on (TJ's OK only): deploy the clientportal app FIRST (older apps would call it "the step challenge"), then `CHALLENGE_METRIC=texas bash lambdas/work-challenge-board/infra/deploy.sh` and the same for work-team-board. Known gap: the monthly HR report still ranks by steps/day (already true for sleep/water).

**2026-12-08 Fidelity prep (TJ meeting Paula Hester today):** meeting guide = Gmail DRAFT to drtj@my4mlife.com (not sent). BRANDED JOIN PAGE built (53554263): lambdas/work-org-public (public GET /api/work/org → name + my4mlife-hosted logos only; placeholder 'loman' skipped) + website/src/scripts/work-join-brand.ts. HELD: TJ thinks Paula does NOT want it white-labeled (company name in the link for tracking only; employees land on the plain My4MLife at Work page); TJ confirming today. Switch WORK_JOIN_BRANDING=false in website/src/lib/siteMode.ts (50ba8af6, deployed: live join page plain, no lookup call, ?org=fidelity-title still carried to /assessment). work-org-public Lambda NOT deployed (deploy it first if branding is ever turned on; no CORS change needed). DEPLOYED work-org-signup fix (TJ 'deploy whatever else is ready'): signup can't claim reserved ORGS codes (fidelity-title, loman, test-co → '-2'); peoId honored only for a real active PEO record (orgKind 'peo'). Lambda Successful; empty POST → bot-blocked 200, WorkOrg count 0. Fidelity + Alamo Title setup idea: parent (PEO-style) record + two companies, offices as teams; set up by hand (PEO signup page wording says 'PEO').

**2026-12-07 late (TJ "Keep looking" + "Yes, deploy"): DEPLOYED cabf3c0e (website; verified live by page fetch + family page click at 402px).** One-week SELF-SERVE launch everywhere: /work/launch plan starts Day -7 ("One week to launch"), FAQ "About a week", /work/for/small-teams "No HR team? It runs itself." + Start your free pilot link, /work/for card, how-it-works caption "You launch it. We run the program.", pilot planner default = first Monday ≥7 days out (MIN_LEAD_DAYS 7). /work/family parent copy button has its own status line (was writing into the partner section). Repeats removed (midlife-workforce Alzheimer's line, caregivers spouses line, brokers logo line, PEO under-5 line; "in the renewal conversation"). Launch reply time = two business days (matches form). /work/cost label "Share of employees in midlife" (no age bracket). /work/caregivers card renamed "One page for the whole family" (TJ 'Yes, rename it'; DEPLOYED 5e295d81, verified live). Book title: TJ reviewed 8 alternatives, liked none, KEEPS *Still You* for now.

**2026-12-07 At Work refinement (TJ "Yes, deploy" ×3, "Deploy and send"):** ALL DEPLOYED (website, AppSync schema, audit-complete, app). Commits 36514b42, 190e51ed, 537b2739, 26d33ae5. Test employee account drtj+walk@my4mlife.com on test-co (Cognito 314bb5a0-…; TJ enters sign-in codes himself — Claude may not type codes on the live site). Walked live at 402px end to end (join → assessment → results → welcome email → code email → app home → More → Settings). Fixed: code email signed "The My4MLife team" + identity line; phone OPTIONAL for work/family signups (seed writes phone only when given); **UserProfile.phone is now String, not AWSPhone** — an odd stored phone used to fail getMyProfile and drop the member onto the consumer screens (only the test account was ever hit); 7 minutes everywhere; employee footer without "Start your free pilot"; checkbox aria names; shift-work: logo-only, no sticky bar, quiet coordinator line; app: counts labels "Last bite to first"/"Alcohol today", focus areas = stored auditTop3 (#1/#2/#3, double-encoded AWSJSON now parsed), riskLoad ignores 'already-diagnosed' flag (fixes 29 vs 30 for ALL tracks), true Protocol Score explainer, work alcohol line → My counts, "your daily numbers" on work, Settings nav readable + text reminders card. **Kyla beta-tester note SENT 2026-12-07 from drtj@ Gmail** (reply with screenshots); watch her replies. Not yet looked at: ChatDock pill sits a little high on /shift-work without the sticky bar. **Later 2026-12-07 (TJ "Keep looking" + "Yes, deploy"):** DEPLOYED cdafb17b (app + audit-complete): green success toasts, counts aria-labels, "Your week so far", hours units, same-day Then/Now → starting point, Today header hidden after workday answered; **work RETAKE email** (workRetake.ts: work track + workStartedAt >24h → subject "Your MindSpan retest: your new results", no welcome/book/32/group line). DEPLOYED 5edbe91a (app only, TJ "Yes, deploy", verified live at 402px: count inputs line up per row; top-3 pills stack name over "#n priority", no mid-word break): counts grid align-items:start; global .pill in app.css:82 was overriding. **ONE SCORE (TJ 2026-12-07: "MindSpan needs to be consistent; I don't know what a protocol score is"):** DEPLOYED 17ccfecd — app shows only the MindSpan Score = assessment total (riskLoad), lower is better, assessment bands (Sharp/Early drift/Time for a plan/Act now); "Protocol Score" + programMindspanScore deleted; hero is a plain number + "Your progress" drivers; no assessment → "—". Verified live: "MindSpan Score: 30 of 100 · Early drift" matches the email. **DEPLOYED 4dcced69 (app, TJ "Yes, deploy"; verified live: no flash on reload, "3,200", phone box "(512) 555-0123"):** no consumer flash (~0.5s Logbook/consumer dashboard) for employees while myOrg loads (Sidebar uses ctxTrack, VoiceLog + pageHtml wait for myOrg); consumer dashboard band = assessment names (was Low/Moderate/Elevated); text reminders accept (512) 555-0123 (toE164); Brain Risk Map steps "3,200". **DEPLOYED 85638b48 (website, TJ "Yes, deploy"; verified live at 402px: 404 navy/gold + links + menu works, shift-work employee footer + tagline once + navy link, Program table/January/MindSpan, /work wording):** /shift-work employee footer + identity line once + brand-colored coordinator link; 404 brand navy/gold buttons, Treatments (broken relative link) → Take the assessment + My4MLife at Work, legacy script/styles removed; /work/program sample week = days hit, year-round examples labeled "January, week n", rewards line keeps "MindSpan"; /work "Our team", "Most programs stop at week 8", "Example numbers"; required-star intro notes no longer aria-hidden.

**NEXT PROJECT (2026-12-03): charge on approval for every physician-approved product.** Brief: docs/plan/charge-on-approval-brief-2026-12-03.md. TJ 2026-12-03: async declines cost nothing; $249 live visits stay paid at booking; his sister-in-law (attorney) will walk the test-mode flow as a patient. Decisions 4–6 ANSWERED 2026-12-03 (7-day card-fail window; cards + Apple Pay + Google Pay, no bank; no second yes). PLAN: docs/plan/charge-on-approval-plan-2026-12-03.md. BUILT 2026-12-03 (TJ 'Yes, start building'), two independent reviews, all findings fixed, ~1,180 tests green; commits 6e374507..HEAD on main. **LIVE 2026-12-03 (TJ 'Yes, fix and switch', skipped the attorney walkthrough):** CHARGE_ON_APPROVAL_LANES=glp1,push-patch on my4mlife-push-patch-intake (set in its infra/deploy.sh; rollback = redeploy with CHARGE_ON_APPROVAL_LANES= empty AND CHARGE_ON_APPROVAL_LIVE=false in website/src/lib/siteMode.ts, same sitting) + site wording switch on (commit fe4cb6fb). Verified live: pages show 'only if you are approved'; live pre-intake refuses typed HERITAGE (promo fix: typed codes honour Stripe minimum/first-time/clientDiscount 0). All 13 live prices match quotes; live Stripe bus rule order-handler-live carries checkout.session.completed. Google Pay ON (test+live). Link 'Bank — $5 back' KEPT (TJ). Rehearsal 13/13 in test mode (docs/plan/charge-on-approval-rehearsal.md). NOT YET PROVEN IN LIVE: Stripe completing a real setup-mode checkout → order-handler → finalize (TJ can do a live order on his own card and decline it: costs nothing). Walkthrough token REVOKED 2026-12-03 (TJ); old link returns 410. Hidden /walkthrough/ pages DELETED from S3 2026-12-03 (TJ; now 404). To redo a practice run: website/deploy-walkthrough.sh, then infra/scripts/walkthrough-token.sh --create. Rehearsal emails trashed from TJ's inbox (TJ). Site chat UPDATED + redeployed 2026-12-03 (TJ OK): FAQ #17/#27/#28/#29 carry GLP-1 + Push Patch charge-on-approval lines (no 'free' GLP-1 line; decline = email, coordinator only on other lanes); golden 43/44 (miss #43 'Can I buy Biome NS Ultra today?' said 'available now', unrelated). GLP-1 price in chat FIXED 2026-12-03 (TJ 'Yes, update it'): lane text (front-door-chat/src/rules.ts + plan-of-action/src/prompt.ts, verbatim pair) = $375 a month covers the medicine, all three, any dose, no separate visit fee, charged only on approval; guard allows $375; both Lambdas redeployed; golden 45/45. OPEN: admin app can't show charge outcome / retry; test sales touched TJ's Contact LTV ($1,775 test); copy nits: auto-ship checkout text lacks 'every 28 days', physician confirm page doesn't say card is charged on approval. Customer wording WRITTEN behind an off switch (`CHARGE_ON_APPROVAL` in website/src/lib/siteMode.ts, strings in website/src/data/paymentCopy.ts; preview config `website-charge-on-approval`, port 4324). Off = live wording unchanged. Turn it on only in the same deploy as the new payment flow. Payment flow not built: the new session runs `/plan`, then builds. Step 0 (needs TJ's OK): the site chat wrongly says GLP-1 and Push Patch cards are charged only after approval; today they pay at checkout. Keep the pay-first page wording until the switch.

**Still You (At Work employee book): FULL FIRST DRAFT 2026-12-03 overnight, awaiting TJ's read.** Title locked by TJ ("Yes, Still You"). Gift-only through employers, no product names, not on Amazon at first. Files:
- docs/book-at-work/outline-2026-12-03.md: concept, outline, decisions.
- docs/book-at-work/STYLE.md: binding rules.
- docs/book-at-work/draft/00–16: chapter files.
- docs/book-at-work/draft/_MASTER.md: assembled by the editor pass.
- docs/book-at-work/draft/_NOTES-for-TJ.md: per-chapter judgment calls.
- docs/book-at-work/draft/_EDIT-LOG.md: cast list, changes made, remaining markers.

Before print:
- TJ's decisions in the notes file.
- Randall's OK, and every [VERIFY p.N] quote checked against his published edition. The proof is ~/Downloads/RunningFromExcuses_FINAL_6x9.pdf; printed page = PDF page − 4.
- The [SOURCE NEEDED] marks: the ADA 5.7% cutoff, and 1–2% muscle loss a year.
- TJ's own personal-note story.
- Print route: print-on-demand (e.g. Lulu) or an offset printer, plus a company QR insert card (generator built by the At Work session).

**At Work growth plan (TJ 2026-12-05: "not ready to sell; grow every way possible; start looking for buyers now; set up 2027 buyer meetings").** Docs only, NOTHING SENT.
- PEO national list: docs/launch/at-work-b2b/peo/peo-master.csv (976 brands: A 138 / B 100 / C 738; rerun build_master.py). Ranked targets: peo-target-list.csv (468). Strategy: peo-strategy.md (4 motions, 2027 quarterly targets). Drafts: peo-outreach-sequences.md (NOT SENT). One-pager: peo-one-pager.md.
- Buyers: docs/launch/at-work-b2b/buyers/ (buyers.csv 77, comps, teaser, buyer-strategy.md, meetings-2027.md, outreach drafts NOT SENT).
- Dr. TJ's personal exit terms live in private notes only. Never write them into repo files.
- Start gate for all outreach: TJ's OK on the employer-site deploy; target week of Jan 4, 2027 with the loman beta.

**At Work: "BUILD IT ALL" (TJ 2026-12-05), BUILT + PUSHED. DEPLOYED 2026-12-06 (TJ "Yes, deploy") EXCEPT THE WEBSITE.**
- **Deployed 2026-12-06:** 6 work tables, clientportal AppSync stack (resolver fix applied), lambdas (email-sender, audit-complete, work-points-scorer, work-family-link, work-team-board, work-sms-reminders, work-hr-report-monthly, work-challenge-board, work-org-signup incl. POST /api/work/org-signup), and the clientportal app (app.my4mlife.com). All schedules remain DISABLED and SEND_ENABLED=false; no sending or schedule enabled. sms-reminders deploy.sh fixed to omit an empty ORIGINATION_NUMBER.
- **Website deploy PENDING:** TJ is doing a visual update first and will deploy website/deploy.sh himself. /work pages are not live until then.
- **TJ's decisions:**
  - B2B full out: PEOs plus direct employers.
  - Free 90-day pilot, unlimited employees. $0 per employee for the beta is NEVER published.
  - Spouses are always welcome. Co-brand with anyone. Full incentives.
  - No B2C marketing spend.
  - Talks speak to business owners.
  - Books are tied in on the back end (*Still You* for every employee).
  - A PE or investor exit is an option, so At Work must run without Dr. TJ. He stays a demand-side value-add.
- **Plans:**
  - docs/plan/at-work-build-all-2026-12-05.md
  - docs/plan/at-work-app-additions-2026-12-05.md (57 TDD tasks + amendments)
  - docs/plan/at-work-investor-readiness-2026-12-05.md
  - docs/plan/at-work-competitive-analysis-and-site-outline-2026-12-05.md
- **Website:**
  - 25 new /work pages, including the launch kit generator with QR, pilot planner, cost calculator, live sample report, Trust Center, partners, playbook, and employee welcome and family pages.
  - Shared WorkLayout, data/work.ts and WorkLeadForm.
  - email-sender accepts work-partner and work-talk.
  - Founder pass: "the My4MLife team"; the kickoff talk is a program asset.
- **App:**
  - then-vs-now, badges, points card, lessons (hidden until TJ approves), family/partner invite cards, team challenge card, SMS opt-in, admin Rewards tab, getMyWorkRewardPlan.
  - The prefs merge fix: saving SMS settings no longer erases other prefs.
- **Backend (all deploy scripts written, none run):**
  - deploy-work-tables.sh (6 tables)
  - AppSync schema batch
  - audit-complete: family/partner seam, AssessmentHistory, family welcome wording
  - New lambdas, each deployed with its schedule DISABLED and SEND_ENABLED=false where it sends:
    - work-points-scorer
    - work-family-link
    - work-team-board
    - work-sms-reminders
    - work-hr-report-monthly
  - Scripts: work-reward-config.mjs and work-assessment-backfill.mjs (both dry-run by default).
- **B2B rollout kit:** docs/launch/at-work-b2b/ (70 named targets, 13-week rollout, outreach drafts NOT SENT, business-owner talk).
- **Runbooks:** docs/at-work/operations/ (onboarding, kickoff facilitator guide, rewards, HR report, PEO channel, KPIs).
- **Deploy order (each on TJ's OK):**
  1. deploy-work-tables.sh
  2. infra/clientportal/deploy.sh
  3. email-sender, audit-complete, then the new lambdas
  4. the app
  5. the website
  6. Separate enables: rewards per org, the scorer rule, SMS (after the origination number), the monthly HR rule (after one dry run).
- **Open for TJ:**
  - approve lessons
  - IP assignment and name license to My4MLIFE LLC
  - the post-pilot paid plan before the beta's day 90
  - first trained presenter and recording the kickoff talk
  - targets and rollout numbers in the B2B kit
  - the loman launch date

**At Work strategy (TJ 2026-12-05: "go all in," keep everything built):** competitive analysis of 15 vendors from TJ's 12:40 pm side-by-side email + full site outline, docs/plan/at-work-competitive-analysis-and-site-outline-2026-12-05.md (page: docs/at-work/strategy/index.html, rebuilt by build_page.py; private artifact https://claude.ai/artifact/P36zBLsRkoEMVHjZBybXoX). Awaiting TJ: price option A/B/C, pilot terms, family access, Phase 1 go, PEO co-brand. Nothing built from it yet.
**At Work website: TJ APPROVED 2026-12-05 (built, NOT DEPLOYED).** TJ approved the /work, /work/join, /work/privacy and one-pager copy, plus the rest of the morning list (privacy wording "Each company's average and rank in the company challenge", Continue button kept, default insert-card note, labs at baseline + week 12, steps challenge first). "A private mental-health screen" stays on /work as a placeholder until the ConnectedMind link arrives. /work is employer-voice only (logo-only header, no /consult link, no sticky coordinator bar on /work*, pilot consent "I agree to be contacted by My4MLife about a pilot"; form never sets marketingConsent). BETA COMPANY PLACEHOLDER: code `loman`, company "Matt Loman" (CEO), peoId `loman` in orgs.ts; link https://www.my4mlife.com/work/join?org=loman; insert card docs/at-work/insert-card/loman.json + sample/loman-*. Rename company/peoId when the real names arrive; keep the code. Website deploy also ships the assessment-results next-step card (all members) and the footer "For employers" link (everything on main since the 2026-12-03 charge-on-approval deploy is At Work). Remaining deploy order: email-sender (work-pilot form) -> audit-complete (loman code) -> website. Challenge board waits for 2+ companies in one PEO and challenge dates.
**My4MLife at Work: PHASE 1 BUILT 2026-12-03 (TJ "Yes, start Phase 1"), NOT DEPLOYED.** Plans: docs/plan/my4mlife-at-work-product-plan-2026-12-03.md (2b = one data-triggered next step per surface; 2c = employees own their accounts, org tag never gates access) + docs/plan/my4mlife-at-work-phase1-build-plan-2026-12-03.md. Built:
- `@my4mlife/next-step` (lambdas/_shared/next-step): `pickNextStep` → exactly one card; used on assessment results (NextStepCard.astro, PostHog next_step_shown/click {surface,cardId,org}), app Brain Risk Map, challenge end.
- Company link: `https://www.my4mlife.com/work/join?org=CODE` (static hosting can't do /work/CODE); forwards org + src to /assessment; audit-complete writes orgCode/peoId on Contact + Users, tag `org:<code>`; registry lambdas/audit-complete/src/orgs.ts has only `test-co` until TJ sends beta companies. Users now also gets mindspanScore/mindspanBand.
- /work employer page + /work-one-pager (DRAFT copy, awaiting TJ approval; no price); pilot form posts formId `work-pilot` (email-sender).
- App: A1C/LDL (baseline + week-12 only, keys measure-a1c|ldl-baseline|week12), Brain Risk Map (14 Lancet 2024 factors), company challenge card (GET /api/work/challenge-board, Bearer ID token).
- lambdas/work-challenge-board (35-line handler; companies in same PEO by avg steps; <5 people = warming up). HR report: `node infra/scripts/work-hr-report.mjs --org CODE --company "Name" --out DIR [--live]` (min 10, read-only).
- Talk deck: `WORK_ORG=<code> python3 qr.py talk-<code>` then `WORK_ORG=<code> node build.js out.pptx` (closing slide 34 swapped; guest edition skips slide 34).
- ConnectedMind block reworded to their guidelines (removed "clinical-grade", "best tool we've found"); still hidden until Christian's link (CONNECTEDMIND_URL in assessment.astro).
**Nurture emails rewritten (2026-12-04), COPY APPROVED by TJ 2026-12-04; NOT DEPLOYED.** The three follow-up emails + texts
(lambdas/nurture-worker/src/templates.ts) had men-only copy, a $199 consult, "order the matching supplement" and a discount.
Now: one link (free coordinator call), both sexes, no prices or products, no health data in SMS. Review copy:
docs/launch/nurture/nurture-rewrite-draft.md. No deploy script for nurture-worker exists yet; write one before deploying.
**DEPLOYED 2026-12-05 (TJ "Deploy now"):** infra/clientportal (schema programTrack + allow-list), audit-complete Lambda,
clientportal app (live build confirmed). This also shipped the year-round weekly steps (week 13+) for all members. Only
the test company code exists in orgs.ts, so no real employee is on the work track yet.
**REWORK DEPLOYED 2026-12-05 (TJ "Yes, deploy"; built + deployed same day):** employee weeks 1-12 = Count Yourself Skinny daily counts + weekly focus, plus a new
drinks count; the 2026-12-04 baby steps are kept as a 6-week bridge into Begin with the End in Mind (weeks 13-18); year-round
from week 19. Spec: bottom "REVISION" section of the employee-lane plan. Copy for TJ: docs/at-work/on-ramp/work-on-ramp.md.
New action ids count-overnight, count-drinks ("Alcoholic drinks today", logged only, never hit/miss), cys-light, cys-3-hours,
cys-keep-two. DEPLOY ORDER (matters): infra/clientportal FIRST (else the live resolver rejects the new counts), then
audit-complete (welcome email first step = "the 32"), then the clientportal app. Deployed in that order 2026-12-05; verified live: resolver
allows the 5 new ids, Lambda has the 32 email, app bundle has the drinks count + CYS/bridge headers.
**At Work employee lane — BUILT 2026-12-04 (TJ approved the 12 weeks, "go ahead and build it").** Plan:
docs/plan/at-work-employee-lane-2026-12-04.md. Employees (new account + valid company code) get programTrack='work' (set once, if_not_exists):
12 baby-step weeks (program.ts WORK_MOVES, copy content/workOnRamp.ts, TJ copy docs/at-work/on-ramp/work-on-ramp.md), "Morning walk" daily row,
work welcome email (audit-complete workWelcome.ts; sample docs/at-work/samples/work-welcome-email-sample.html; includes the BWEM PDF; signed
"The My4MLife at Work team"; no weekday named), NO consumer nurture. Email + nurture follow the resulting track (a work member's week-12 retake
with no org still gets the work email). Product week tabs hidden from nav only (still routable; the track gates nothing). An existing member who
joins via a company stays standard (decision 3 default; TJ has not said otherwise). DEPLOY ORDER on TJ's OK: (1) infra/clientportal (schema
programTrack + recordAdherence allow-list work-* ids), (2) audit-complete Lambda, (3) clientportal app. Known open: week-12 "then vs now" needs
assessment history (not built); SettingsView "Bonus targets" still shows for work; svelte-check 14 pre-existing errors.
**Website first, book follows (TJ 2026-12-04):** finish the At Work site/app, then rewrite *Still You* to match.

**Year-round At Work (TJ 2026-12-04): weekly forever, quarterly MindSpan retakes.**
- Design: docs/plan/my4mlife-at-work-year-round-2026-12-04.md.
- Phase A1 is BUILT and NOT deployed (commit fd4b0446): the week-12 dead end is fixed, "This week's one thing" shows from week 13, and January's four steps plus 12 month themes are in.
- TJ is to approve docs/at-work/year-steps/2027-01-january.md.
- Deploy: the infra/clientportal resolver goes first (step ids are on the allow-list), then the app.
- Next:
  - Phase A2: Monday email sender plus email preferences.
  - Assessment history plus a "Last time vs now" view. A retake currently OVERWRITES the last result on the profile, so nothing is kept. Awaiting TJ's go.
  - February's steps.
- Book: *Still You* figures were restored from TJ's books on 2026-12-04, with no citation policing.

**Overnight 2026-12-03 (TJ: take the website portion as far as possible, no publishing):** + /work/privacy page, /work + one-pager polish, sleep-week + hydration challenges (`CHALLENGE_METRIC=steps|sleep|water` on the challenge deploy), *Still You* insert-card generator (docs/at-work/insert-card/, `python3 make_card.py <company>.json --sample`), fake-data HR report sample (docs/at-work/samples/hr-report-sample.html). **TJ's morning list: docs/plan/at-work-morning-review-2026-12-04.md.** **Deploy order (only on TJ's OK):** clientportal AppSync/CDK (schema orgCode + lab ids in recordAdherence) → audit-complete → email-sender → website → clientportal app → work-challenge-board infra/deploy.sh. **Open TJ items:** name (working "My4MLife at Work"), $0 vs $3–6 PEPM, co-brand vs PEO brand, employee pricing vs no-discount rule (PEO talking points: https://claude.ai/artifact/82mKRvwCmVCYQ8igEZYpnm); /work copy approval; keep "private mental-health screen" on /work before the ConnectedMind link exists?; beta company codes; confirm labs baseline + week 12. Gaps: no `pnpm lint` script exists; Users has no peoId index (scan OK at beta scale).

**Direction (TJ, 2026-11-20):** speaking is the business engine. TJ in a room → free MindSpan assessment (QR `talk-<event>`) → Monday Zoom (7 p.m. Central) → care-coordinator call → patients and buyers. Goal from Jan 2027: 3 talks + 1 volunteer commitment a week. Don't let TJ procrastinate.

**The plan to follow:** docs/plan/next-40-days-2026-11-21.md (day by day to Dec 31, ranked "what we might be forgetting", Dec 31 scoreboard). Thanksgiving break: Wed Nov 25 through the weekend (TJ's son visiting).

**Automation:** scheduled task `monday-speaking-checkin` (Mondays 10:00 local, auto mode). It reads docs/launch/speaking/{talk-log.md, 2027-plan.md, targets-dfw.md, batch-*.md} + this file, drafts that week's booking emails + follow-ups into a new batch file, commits, and sends TJ a short note. It never sends outreach; sending is only on TJ's "send" via `infra/scripts/speaking-outreach-send.sh <batch.md> <n>` (each send also mails TJ a "[Copy]" since Mailgun sends never show in his Gmail Sent).

**Speaking state**
- Q1 2027 ROLLOUT PLAN (2026-11-24): docs/launch/speaking/q1-2027/rollout-plan.md — phone-readable private page for TJ: https://claude.ai/artifact/RvXWuVNa9uCMjaYKzkugQK (a snapshot: republish to that URL whenever the .md changes) (ranked A/B/C venues, call vs email lists, Dec light, Jan 4–8 launch, dated targets Jan 11–Apr 16; realistic 25–32 talks vs 42 goal) + verified venue lists venues-{civic,community,professional}.md. Audience = midlife adults caring for an aging parent or preventing their own decline (TJ). 2027 revenue goals: separate conversation later (TJ).
- Batch 1 (10 groups) sent + delivered 2026-11-20; follow-ups due Dec 2. Tracker: docs/launch/speaking/talk-log.md.
- PAUSE (TJ 2026-11-24): no speaking outreach during Thanksgiving week; resume Mon Nov 30. Batch 2 (15 drafts, NOT SENT) goes out Mon Nov 30 with batch 3, on TJ's "send".
- Western Fort Worth Rotary (Ridglea CC, 1st/3rd Tuesdays noon; president Shellie Gardner): TJ visits in person Tue Dec 1 (backup Dec 15).
- Warm lead on side burner: Chris Wear, Lead Concepts. TJ gives him The Uninsured Decade (retail copy, week of Nov 23), then regroups for advisor names; nudge by Dec 15.
- Speaker page LIVE: my4mlife.com/speaking (form → email-sender formId `speaking-inquiry`).
- Talk deck v4.5 (2026-11-24, TJ: slide 6 headline = 'Don't lose your identity and your dignity / while you still have a choice.', matching the card; notes 6 + 13 updated) + editions in docs/talk (`--edition=main|evening|guest`, `--host=`); finished files in docs/talk/release/ and ~/Downloads. Advisor host sheet (TJ's Claude Doc "Host the talk: The Uninsured Decade"): https://claude.ai/artifact/GxsvKzxAzSxQ2xSb4pgbmZ
- Volunteer track: Alzheimer's Association North Central Texas Community Educator (TJ to apply), Walk to End Alzheimer's FW fall 2027, Dementia Friendly Fort Worth. See docs/launch/speaking/2027-plan.md.

**Blocked on TJ (most urgent first)**
1. Call hours DECIDED 2026-11-23: 15-minute calls, Tue/Wed/Thu, 1:00–4:00 p.m. Central. HARD RULE (TJ 2026-11-24): Calendly must never offer self-booking outside 10 a.m.–4 p.m. (booked speaking talks may be breakfast/evening; self-booking may not). Still on TJ: create the Calendly account (Standard) + connect Google Calendar → Claude builds lead red flag + scheduling (plan A–E below; A, B, D, E don't need Calendly). Must be done before the first talk.
2. The 800-number Genesis RPA lead Suzanne forwarded 11-15: status unknown.
3. QR card for handshakes: v2 FINAL 2026-11-24 (~/Downloads/My4MLife_Handshake_Card_v2.pdf; docs/talk/card.py). Front: name, 'Health-span educator · Speaker · Author', cell 817-995-3103, identity line, my4mlife.com/speaking. Back: assessment QR + talk QR (src=card) with venues 'Financial advisors, estate attorneys, / employers, civic clubs, churches, / health clubs, libraries'. No disclaimer (TJ). Print-order email (PDF + previews, 'For the print team' specs, needed by Mon Nov 30) sent to drtj@my4mlife.com; its store list (FedEx/Staples) is wrong — TJ prints at the Office Depot, 4613 S Hulen St (he knows it). TJ to fill quantity and forward/order.
4. Heritage: Rachelle's OK, Cindy's email, attorney pass on PA-2026-11, then the signing link; pitch a January client-night talk.
5. Captain's Table list (20 names), Pull-Up Challenge push (day-one deadline Dec 15), Count Yourself Skinny app go/slip decision by Dec 1.

**Promo codes (live, 2026-11-22):** REVIEW200 = $250 off any blend, UNLIMITED uses, no expiry, shareable (coupon N0sEuTRq); NOEXCUSES = $250 (Randall Beasley + F&F); SHOE, JUJITSU = $150; pull-up 50% codes; HERITAGE = partner attribution, no client discount. No advertised discounts (case by case). Codes don't work through partner links (?ref hides the code box).

**Genesis RPA v8 (BUILT 2026-11-30, awaiting TJ review):** Joe Hunt (Genesis CCO, jhunt@genesisregenerative.com) red-lined the v7 script and sent a 27-page addendum (emails 1:45 + 3:00 pm Nov 30). v8 applies every red line and adds the addendum as Appendices B–M (old B–E replaced). Files in ~/Documents: Genesis_RPA_Presentation_v8.pptx/.pdf, Genesis_RPA_Presenter_Script_v8.pdf, Genesis_RPA_Build_Source_v8.zip; change list + which of the 9 comparison decisions Joe answered: Genesis_RPA_v8_Changes_and_Open_Items.md; his redline + addendum: Genesis_CEO_redline_2026-11-30/. v7 trashed (Documents + Downloads). 2026-12-01: TJ-approved grammar/clarity pass rebuilt into the same v8 files (Offering, MUSE-Infused RPA naming, slide 5 footnotes fixed to 4–8/9, matched slide 12/16 acellular wording, 150–1,200% "of the" bioavailability, 4 case-study wording fixes; list at the bottom of the Changes md); v8 copies also in ~/Downloads. Not addressed by Joe: Push Patch COAs, RPA-history slide, roadmap circle. 2026-12-01: presenter script emailed to Joe as a new message (TJ attached + sent). EVENT EDITION: slide 2 = two equal provider cards (Justin Mansfield, MD left; Val Warner, PA right; headshots from TJ's Genesis email) built with `EVENT=mansfield node build.js <out>` (no EVENT = blank template); files ~/Documents/Genesis_RPA_*_v8_Mansfield.* + Downloads copies; one-page '!! Slide 2 - Mansfield and Warner.pdf' in Downloads. Event = Transcend Total Body Rejuvenation (title + closing slides), presented by Dr. TJ Mundheim. Deck PDF to present from = Genesis_RPA_Presentation_v8_Mansfield_PRESENT.pdf (19 MB, 3:2 letterboxed with navy bands so fill-height full screen on TJ's 3:2 Mac/Surface doesn't crop the right ~13%; made with scratchpad pad.py); the unpadded Mansfield PDFs were trashed. Keynote hangs rendering files under /private/tmp; render from a folder under ~/Documents. Next: TJ reviews, then sends v8 to Joe (only on TJ's send). **Dec 2–3: Transcend event presented Dec 1, went well.** Genesis Evening Patient Education Event Documentation form filled in (Downloads: "!! Transcend - EVENING PATIENT ED EVENT DOCUMENTATION.pdf"). Payment email to Levans@novobioalliance.com is a draft in drtj@my4mlife.com with the form attached; TJ SENDS IT HIMSELF, do not send. evtform.py (form) and pad.py (3:2 full-screen fix) added to ~/Documents/Genesis_RPA_Build_Source_v8.zip. Open: confirm with TJ/Joe the slide 35 wording "Back at work performing 2 surgeries at 5 days" (source says only "5 days post – performed 2 surgeries"); TJ to raise case-study order and PCR description with Joe.

**Darice Strategies portal (24 documents, courtesy to TJ; contact Justine):** read and evaluated 2026-12-03 → docs/plan/darice-strategies-evaluation-2026-12-03.md. Assessment fixes 2, 4, 6, 7 BUILT 2026-12-03 (TJ 'Yes, build them'), **DEPLOYED 2026-12-03 16:50Z (TJ 'Yes, deploy'; website/deploy.sh), verified on the live page** (no live submission made). **Site chat re-indexed + deployed 2026-12-03 (TJ 'Yes, refresh it')**: only the /assessment chunks changed. Golden 43/44 at PACE_MS=5000; #43 trips on 'available now', which in the answer inspected described the Gut-Brain Rx, not Ultra. Bedrock rate-limits fast golden runs (throttled turns = safe fallback), so run-golden.mjs is now paced; golden #7 and #34 expect the /go/glp-1 exit (TJ 2026-11-23). OPEN for TJ: (a) book + Logbook still say 'time-sensitive' for a diagnosis (7 chunks: book 2, Logbook 5), so the chat still says it; (b) chat tells GLP-1 askers the medicine is billed only after physician approval, but /go/glp-1 takes payment first and refunds if not cleared: FAQ wording needs a GLP-1 exception. Nothing else from Darice's set built or sent. Also found: there is no nurture Lambda/queue in AWS, so nothing follows the assessment welcome email; do not deploy the stale nurture-worker copy.

**Genesis RPA dinner deck (SUPERSEDED by v8 above; v7 files trashed):** v7 was in ~/Documents (Genesis_RPA_Presentation_v7.pptx, **Genesis_RPA_Presentation_v7.pdf** (2026-11-29, Keynote export, 46 slides, QR codes verified; TJ presents from a Surface laptop with no Office, so present from the PDF), _Presenter_Script_v7.pdf, _Build_Source_v7.zip; notes in Genesis_RPA_HANDOFF.md). Emails to jjones@genesisregenerative.com drafted in drtj@ Gmail 2026-11-28 (deck attached; TJ attaches the 18.6 MB script PDF himself and sends). Only the newest version is kept (TJ rule). Rebuild: unzip, `NODE_PATH=<repo>/docs/talk/node_modules node build.js out.pptx`, render with docs/talk/render_slides.sh, run gscript.py from the slide-image folder.

**Standing rules:** main branch only, no worktrees · pnpm · deploy only via deploy scripts · no patient details in the repo or this file · no outreach/sends without TJ's preview + "send" · replies to drtj@my4mlife.com are NOT readable here (the connected Gmail is another account) — ask TJ to forward · never browse amazon.com/KDP with browser tools · keep only the newest version of decks/scripts on TJ's Mac.

---

## 2026-11-23 — GLP-1 direct-buy decisions (TJ) + homepage/intake changes
- Homepage: gold "GLP-1 Weight Loss" button first in the hero (566dc372). /consult: when GLP-1 is picked, last step asks GLP-1 (Sema, semaglutide) / GLP-2 (Tirzep, tirzepatide) / GLP-3 (Reta, retatrutide) / Not sure; saved as glpChoice in the [Form: consult-intake] email + screeningAnswers (0e8d987e). Both DEPLOYED 2026-11-23 (TJ OK; website/deploy.sh, verified live).
- GLP-1 purchase = copy of Push Patch: own page /go/glp-1 selling directly (no coordinator call); GLP-1/2/3 all $375; $375 = 1 month at any dose; auto-ship option every 4 weeks; knockout screening before pay; post-pay intake is COMPREHENSIVE (TJ: care-coordinator intake + GLP-1 telemedicine questionnaire combined, not the short Push Patch form) BUT as short and simple as possible: minimum question set, no repeats of checkout/knockout answers, checkboxes over free text; physician approve/decline (decline = refund). NO pharmacy yet: on approval, do NOT auto-send a script/order; TJ places orders by hand. DEPLOYED 2026-11-23 ~21:50Z (TJ "Yes, deploy it"): Stripe GLP-1 prices test+live (glp1-prices.json, a28e2d82), decision, decide-admin, order-handler, stripe-events-retry, refund-encounter-admin, push-patch-reminder, push-patch-refill, push-patch-intake, website; /go/glp-1 live (noindex). $2 test token created 2026-11-23 (1 day; REVOKE after the test: infra/scripts/push-patch-test-token.sh --revoke). TJ's $2 test (GLP-3, desktop) 2026-11-23: paid + form + physician email OK; approved 4 mg 22:50Z → script-written, refill auth manual/28d, order stamp set, no errors. Form sent insulin/sulfonylurea/oral birth control TJ says he didn't tick (not reproducible in Chromium; nothing auto-checks; Safari untested); TJ declined a check-your-answers step (zero-step summary line above Pay offered, not built). Fixes deployed 22:56Z: approve page GLP-1 refills 'every 4 weeks'; 'retatrutide' removed from all public surfaces + Stripe product (GLP-3 · Reta). Homepage gold button → /go/glp-1 DEPLOYED (d2edcd96); test token revoked. $2 test NOT refunded (TJ 2026-11-24: stays in his account). Test encounter has no refillDueAt (likely auto-ship ticked + $2 one-time payment → no subscription, no reminders), so it will not renew or remind; hero sub-line 'No card. No decisions to make.' now sits above a $375 button (TJ call); front-door chat: 'retatrutide' scrubbed (index rebuild + prompt rule + reply guard, d3292db4), DEPLOYED + live-tested 2026-11-23 (answers say 'Reta'). Books/Logbook still name it in print: TJ said leave the books alone for now. Homepage hero (e1c9fef4, ac3bf62e): gold 'GLP options' (no price, sub 'Prescribed by our network's licensed physicians') → /go/glp-1; 'No card. No decisions to make…' now inside the green coordinator button. Chat GLP questions now exit to /go/glp-1 'See your GLP options' (3e326192, d7854ece, 4a8f8c5f; deployed + live-tested 2026-11-24): third exit 'glp1' in guard/route/allowlist, GLP1_RULE (no price/dose/buy/order), and a hard filter dropping any sentence about the coordinator call or labs on GLP answers. Other questions unchanged (/consult or /assessment). Earlier: BUILT + REVIEWED + browser-tested locally (commits 43cafacd, a2c47157, a3b3d5f3, 6b950a2b + footer); NOT DEPLOYED. Plan: docs/plan/glp1-direct-buy-2026-11-23.md. TJ also chose: health form BEFORE paying; physician picks dose on Approve (email-link page; admin-app dropdown = follow-up); no partner/promo codes; knockouts = pancreatitis, MTC/MEN2, pregnancy/breastfeeding/trying, type 1 diabetes, under 18, gastroparesis, eating disorder; GLP-1 emails use a prescription footer line (not the FDA supplement line); NO identity tagline on /go/glp-1 (like Push Patch).
- GLP-1 DEPLOY ORDER (on TJ's OK): (1) node infra/scripts/rx-refill-prices.mjs --rx glp1 --mode test (dry) → --apply --mode test → --apply --mode live; commit lambdas/_shared/push-patch-checkout/src/glp1-prices.json (bundled at build). (2) push-patch-decision + push-patch-decide-admin deploy.sh. (3) order-handler + stripe-events-retry. (4) refund-encounter-admin. (5) push-patch-reminder. (6) push-patch-refill. (7) push-patch-intake LAST (opens the front door). (8) website/deploy.sh. (9) $2 test order end to end (approve with a dose → TJ order email; then admin refund). (10) homepage GLP-1 button → /go/glp-1 (+ subtitle mentions Reta), website/deploy.sh.
- Admin app GLP-1 dose dropdown DEPLOYED 2026-11-24 (bc224d05): ApiStack (schema dose/refills/skuId + resolver) via infra/clientportal/deploy.sh (cdk diff: only ApiStack changed) and apps/clientportal/deploy.sh; verified in live bundle + live schema; not clicked through (needs TJ login).
- Note for TJ: retatrutide is investigational (not FDA-approved); confirm the eventual pharmacy/physicians can fill it.

## 2026-11-23 — Handshake QR card v1 (Claude)
- docs/talk/card.py → ~/Downloads/My4MLife_Handshake_Card_v1.pdf (2 pages, 3.5 x 2 in + 1/8 in bleed) + _front/_back.png previews. Front: emblem, "Dr. TJ Mundheim", "Health-span educator · Speaker · Author of three books", "Keep your mind. Keep who you are.", my4mlife.com/speaking. Back: QR → /assessment?src=card and QR → /speaking?src=card, identity line, educator disclaimer. No email or phone (drtj@ never on print surfaces).
- Card QRs deliberately use src=card, NOT talk-*: a talk-* tag turns on event mode, whose welcome email says "You're entered in tonight's signed-book drawing".
- Both QRs decoded (macOS CIDetector) and both URLs return 200.
- Call hours decided (TJ): 15 min, Tue/Wed/Thu, 1–4 p.m. Central. Calendly account not created yet.
- Monday check-in had already run at 10:59 (batch 2: 15 drafts, NOT SENT; awaiting TJ's "send"). Call hours + Calendly still blocked on TJ.

## 2026-11-22 — Promo codes + Genesis deck v7 (TJ)
- REVIEW200 raised $200 → $250, then opened to unlimited uses, no expiry, "on until TJ says off" (old one-use codes deactivated; new promo_1UejuFBSbDAyoIVyGrzfqGUI on coupon N0sEuTRq). NOEXCUSES confirmed $250, active, 0 redemptions.
- Genesis RPA v7: slide 10's native chart (blank in Keynote) replaced by drawn bars: RPA 320+ vs "about 40" for PRP, Wharton's jelly, amnio, bone marrow and cord blood combined (the 40 is from the original deck's older 80+ analysis; ask Genesis for an updated figure). v6 and all older versions trashed; v7 lives in ~/Documents.

## 2026-11-21 — Speaking email copies + book texts
- All 10 batch-1 emails confirmed delivered via Mailgun (no bounces). TJ now gets a "[Copy]" of every speaking send; copies of batch 1 sent to drtj@.
- TJ texting his phone contacts the Amazon links for The Uninsured Decade (B0HRTNDNRQ) and Count Yourself Skinny (B0HRS79T35): priced just above cost through the holidays, prices up Jan 1, order by Dec 15; plus an ask for speaking introductions. Mid-January: send a "quick Amazon review" text.

## 2026-11-20 — NEXT 40 DAYS PLAN (Nov 21 – Dec 31)
- docs/plan/next-40-days-2026-11-21.md: recap, ranked "what we might be forgetting", day-by-day through Dec 31, and a Dec 31 scoreboard. The Monday check-in reads it (via 2027-plan.md).
- Top blockers on TJ: call hours + Calendly account (lead leak); the 800-number RPA lead from Suzanne (11-15); a QR card for Ridglea Dec 1.

## 2026-11-20 — LEAD CONCEPTS = SIDE BURNER (TJ)
- TJ met Chris Wear: willing to help, no specifics yet. Next: TJ gifts him The Uninsured Decade, then regroups for names (six questions in lead-concepts-meeting-brief.md). Tracked under "Warm leads" in docs/launch/speaking/talk-log.md (nudge by 2026-12-15) so the Monday check-in keeps it alive.

## 2026-11-20 — ADVISOR EDITIONS OF THE TALK (TJ "build both")
- docs/talk build.js now has `--edition=main|evening|guest` + `--host=`; main deck output verified unchanged. Notes per edition: docs/talk/notes_editions.json.
- Evening (client-appreciation, ~35 min + host's 5): 31 slides, handoff slide "The other half of the answer", drawing after the host. Guest (advisor's own dinner seminar): 10 slides, ~10 min, chew-count opener, annuity/LTC-host variant line in notes.
- Files: ~/Downloads/My4MLife_Talk_Advisor_Evening_v4_4.pptx (+ _Script_ PDF), ~/Downloads/My4MLife_Talk_Advisor_10min_v4_4.pptx (+ _Script_ PDF); copies in docs/talk/release/.
- Open: ask each advisor (minutes, before/after their talk, book on seats + one QR, compliance review). Lead Concepts / Chris Wear meeting outcome unknown — ask TJ.

## 2026-11-20 — SPEAKING OUTREACH BATCH 1 SENT (TJ "send all ten")
- 10 booking emails sent from Dr. TJ via email-sender (all accepted by Mailgun). Copy: docs/launch/speaking/batch-1-2026-11-20.md; tracker: docs/launch/speaking/talk-log.md (follow-ups due 2026-12-02, after Thanksgiving week). Script: infra/scripts/speaking-outreach-send.sh <batch.md> <n> [--dry-run].
- #11 Western Fort Worth Rotary (Ridglea, Tuesdays noon; president Shellie Gardner) = TJ's neighborhood club: TJ to go as a guest / use the club site's "Send Email"; it's also the door to Ridglea CC member events.
- Replies land in drtj@my4mlife.com (not the connected Gmail, which is a different account) — ask TJ to forward or tell me who replied.

## 2026-11-20 — SPEAKER PAGE /speaking LIVE (TJ "go live"; email-sender + website deployed, bot-path smoke OK, no real submission sent)
- Fit list adds professional associations (advisors, estate attorneys, HR/benefits) + leadership retreats/CEO peer groups.
- website/src/pages/speaking.astro (noindex while SPEAKING_APPROVED=false; now true in siteMode; footer "Speaking" link gated by SHOW_SPEAKING; sticky call bar hidden on /speaking). Form → POST /api/contact-form formId `speaking-inquiry`.
- lambdas/email-sender: accepts `speaking-inquiry` (Contact upsert source form:speaking-inquiry, tag speaking; honeypot/timing bot check; confirmation from Dr. TJ with identity line). Handler slimmed to 99 lines (confirmations.ts).
- DEPLOY ORDER on TJ OK: (1) lambdas/email-sender/infra/deploy.sh, (2) set SPEAKING_APPROVED=true, (3) website/deploy.sh. Do not submit the live form before step 1 (old Lambda would send the generic confirmation).
- TJ's Cowork advisor host sheet ("Host the talk: The Uninsured Decade", Claude Docs) edited 2026-11-20: bio → health-span educator (no DC), identity line, how-it-stays-free line, fee "No fee when you host and fill the room (20 or more guests)", booking → my4mlife.com/speaking, couple stat labelled an estimate. Open: advisor edition of the deck (35–40 min), bulk book price (TJ).

## 2026-11-20 — Call promise = "care coordinator" sitewide (TJ "switch them"; DEPLOYED)
- Home hero, /consult confirmation and assessment results no longer say "Dr. TJ calls you"; all say a care coordinator calls. Guard test in website/tests/talk-readiness.test.ts. "Dr. TJ" stays only where it is genuinely him (Captain's Table, regenerative pre-consultation).

## 2026-11-20 — TALK DECK v4.4: mission up front (TJ "build it")
- Slide 6 replaced: "Keep your mind. Keep who you are." + "Your identity and your dignity, while you still have a choice." Three books as a staircase, smallest step first: BODY/CYS "The first step" (START HERE) → BANK/UD "The reason" → BRAIN/BWTEIM "The whole plan".
- Notes: slide 6 = TJ's book-origin story (wrote BWTEIM first, too much → UD → CYS, small action leads further), ends on identity/dignity; no dementia numbers in the intro. Slide 5 intro trimmed to ~30 s; slides 13 + 14 now call back to the opening.
- Outputs: ~/Downloads/My4MLife_Talk_v4_4.pptx + My4MLife_Talk_Presenter_Script_v4_4.pdf. No site change needed (story is talk-only).

## 2026-11-20 — TALK DECK v4.3 + presenter script (Claude owns the deck; TJ standing order)
- TJ: every My4MLife talk uses this deck (tweaked per talk); any change to deck/script must be mirrored on the site/app and vice versa. Memory: project_talk_deck.
- Source of truth: `docs/talk/` (see its README for one-time setup + rebuild). Never hand-edit the PPTX.
- v4.3 changes vs TJ's v4.2: slide 1 notes (QR tag); slide 12 Count Log URL + "log your counts in the free Protégé app" (own lines); slide 31 "Monday · 7 p.m. Central"; slide 32 "How this stays free" box (replaces old how-this-works paragraph); slide 33 notes (drawing path; books Kindle + paperback, BWTEIM also hardcover).
- Outputs: ~/Downloads/My4MLife_Talk_v4_3.pptx (35 slides) + My4MLife_Talk_Presenter_Script_v4_3.pdf (36 pp).
- Per event: `python3 docs/talk/qr.py talk-<event>` then rebuild (tag must start `talk`; bare `talk` also accepted since 074bdda6).

## 2026-11-16 — BOOK LAUNCH EMAIL SENT (TJ "send")
- 66 individual emails from Dr. TJ via email-sender, 0 failures:
  - 1 to Paul with Marla cc'd (foreword thanks, faster-than-author-copies tip)
  - 49 to the earlier lists (F&F 7 + Oct-13 warm list 42)
  - 16 to Protégés and customers, deduped; test addresses and opted-out excluded
- All four Amazon links (UD $14.99/$4.99, CYS $12.99/$2.99), "priced just above cost; prices go up significantly on January 1". Non-family emails carry the company address + "reply unsubscribe".
- **TJ to do on 12-31/01-01:** raise the book prices in KDP by hand (Claude can't use KDP). **Honor any "unsubscribe" replies:** set Contact.marketingConsent.status=opted_out.
- The send script and recipient list stay local only (scratchpad + TJ's Desktop/Book-Email-Review), never committed.

## 2026-11-20 — LOGBOOK v13: Monday Zoom, 7 p.m. Central (TJ)
- Source: docs/cohort-workbook/draft/_MASTER.md (the per-chapter files in draft/ are STALE and unused). Every "weekly Zoom" (and the "scheduled based on demand" lines) now says Monday / Monday Zoom; §9.3 and the intro say 7 p.m. Central. 159pp color + B&W, same as v12, so the KDP cover/spine still fit.
- S3 my4mlife-digital-fulfillment: the-logbook-month1.pdf + cohort-workbook-month1.pdf = v13 color (2,015,226 B), verified with head-object.
- **TJ to do in KDP:** replace the manuscript of "The My4MLife Logbook: Month 1" (224JXEPHDN0) with The-Logbook-Month-1-v13-paperback-bw.pdf (copy on his Desktop); keep the same cover.

## 2026-11-20 — TALK READINESS DEPLOYED (971c1c0d + 8a426f96; Monday Zoom 7 p.m. Central)
- Built from TJ's talk deck v4.2 + presenter script + reviewer walkthrough. Plan: docs/plan/talk-readiness-2026-11-20.md.
  - Assessment event mode (src=talk-*): no Rx lanes, menu or Rx footer; thank-you with drawing / book / Monday Zoom / "we never call unless you ask"; "Prefer not to say" on Hormones + Sexual function (prorated score).
  - MindSpan naming everywhere. Home drops the $50K Captain's Table band (/coaching stays). Consult page call line.
  - audit-complete: event block in the welcome email.
  - Admin Drawing tab (app.my4mlife.com → Admin → Drawing), Admins-only resolvers returning "First L." only.
- Also live separately 2026-11-20: My counts (8bc455d5), deployed.
- Deploy order once the time is set (same text in both places, e.g. "7 p.m. Central", no commas):
  1. siteMode ZOOM_TIME
  2. infra/clientportal/deploy.sh (cdk diff: 2 new resolvers + schema; AuthStack auth triggers re-bundle)
  3. `ZOOM_TIME='…' bash lambdas/audit-complete/infra/deploy.sh`
  4. apps/clientportal/deploy.sh
  5. website/deploy.sh (guard refuses TBD)
  6. Smoke /assessment?src=talk-smoke without submitting
- Open for TJ:
  - next talk date
  - ask entrants for a last initial? (most give a first name only, so duplicates show)
  - move the drawing confirmation above the score?
  - Logbook Wednesday→Monday (4 places; rebuild + S3 re-upload)
  - app steps habit 10,000 → 2,500 floor
  - deck slide 33 says hardcover for all three books (only BWTEIM has one)
  - treatment starting prices
- The AI chat index (front-door-chat) still says "4M Assessment" + Captain's Table: rebuild after the website deploy.

## 2026-11-18 — DEPLOYED (TJ "deploy both when ready"): Rx manual refill lane + intake; HERITAGE live
- Commit 614028de. Deployed: order-handler, stripe-events-retry, push-patch-reminder, website (/reorder accepts UUID encounters), push-patch-refill, push-patch-intake (no-discount partner support). No Lambda errors after deploy.
- Live Gut-Brain Rx prices: product prod_VeW3RaEzSLvMps; once price_1UdD1bBSbDAyoIVyQG58eQC0; 30-day price_1UdD1bBSbDAyoIVySFb1bLbR ($125).
- HERITAGE reactivated (promo_1UdCgVBSbDAyoIVy1TXeZd7I). REVIEW200 created for TJ's consultant: one use, $200 off, expires 12-31. The checkout lookup returns attribution only, with no discount.
- Bryan: Gut-Brain Rx refills granted (2, manual fulfillment, 30 days, authorizedBy "Pharmacy refills on file (TJ 2026-11-18)") on his care-coordinator encounter. Link checked by GET: Gut-Brain Rx · $125 every 30 days, auto-ship pre-selected, address required (none on file). SENT 2026-11-18 19:24Z on TJ's "send" (to Bryan, cc drtj@; link expires 2026-12-02). Each paid refill emails TJ "[ACTION NEEDED] Place pharmacy order".
- Reviewer flags for TJ: the consent card labels the leaky-gut lane "Biome NS Rx" to patients (consent-request/consent-sign lanes.ts), which conflicts with the "Gut-Brain Rx" name.

## 2026-11-18 — HERITAGE partner code
- Created in test (verified: lookup → attribution only; Stripe refuses it as a discount on all 7 blends) and live (promo_1UdCgVBSbDAyoIVy1TXeZd7I, placeholder email info@my4mlife.com until Cindy's arrives, commission 200, link /heritage).
- **Live code DEACTIVATED right away:** the deployed push-patch-intake is from 2026-10-31 and predates no-discount partner support (084adac2). It would apply HERITAGE as a discount, Stripe would refuse it, and the checkout would fail.
- To go live:
  1. TJ OK → `lambdas/push-patch-intake/infra/deploy.sh`
  2. Reactivate HERITAGE (promotionCodes.update active:true, or re-create the word)
  3. Re-run the lookup check
- partner-sign (PA-2026-11 agreement) is also undeployed: deploy before sending Cindy's signing link, and update the HERITAGE metadata.email to Cindy's first.

## ▶ TJ INPUT QUEUE (as of 2026-11-16 evening)
1. Calendly: call days, hours and length; TJ creates the account (Standard) + connects Google Calendar → Claude writes the intake plan A–E and builds it.
2. Lead from 11-13 with a bad email: TJ texting; needs either a resubmit at /consult or the correct email.
3. Heritage Personal Training: Rachelle's email, website/photo, exact business name, her OK on the draft note → create the HERITAGE code + signing link (send only on TJ's "send"). Attorney pass on PA-2026-11 first (refill commissions).
4. Pull-up challenge page advertises 50% off; conflicts with the no-advertised-discounts rule. Keep, cap or change?
5. Video: TJ reshoots 11 hand shots (Desktop/Push-Patch-Training/RESHOOT-SHOT-LIST.md) → Claude swaps them in + v2 fixes.
6. Author copies of both paperbacks (by hand in KDP).
7. Older open items: UD calculator copy questions; CYS app D-U-N-S/Apple enrollment + AirPods test; the 800# RPA lead Suzanne forwarded 11-15.

## 2026-11-16 — OPEN ITEMS FROM TJ (not built yet; no patient details recorded here)
- **Auto-send tracking: DEPLOYED 2026-11-16 23:23Z (99306816, TJ OK).** One-patient matches (orders sent to Genesis in the last 30 days, oldest first) auto-send; TJ gets a "Tracking sent: First L." FYI; review only when the candidates span different patients or none match. A refill's tracking was moved off a legacy order with infra/scripts/push-patch-tracking-move.mjs. Original ask: stop requiring TJ's one-click review in push-patch-tracking. When a Novo TRACKING email matches exactly one open Push Patch encounter (Genesis sent, no tracking yet), send it to the patient automatically and give TJ an FYI. Only ask TJ when the match is ambiguous or missing. Code: lambdas/push-patch-tracking (match.ts, notify.ts) + push-patch-ship-admin.
- **Lead alerts + scheduler (TJ, decisions pending).**
  - Gap 1: a consult intake on 11-13 had an email with no TLD. patient-record-intake returned 400, so there was no record and no confirmation, yet the success screen still promised a call.
  - Gap 2: a 10-11 assessment + consult produced 4 look-alike emails and no red flag.
  - Proposed:
    - (A) one red-flag "NEW CONSULT: call …" email per lead that merges the pre-call brief and drops the generic [Form:] emails
    - (B) a "called?" loop: one-click Called link, a 1-business-day reminder, and an uncalled list at the top of the daily digest
    - (C) Calendly or Cal.com embed after the intake (no PHI to the scheduler) with a webhook into the encounter
    - (D) form email validation, plus "[ACTION NEEDED] intake not saved" if the record save fails
  - (E) TJ 2026-11-16: early in step 1, add "How did you hear about us?" (required select + Other text) and "Talked with Dr. TJ personally? Tell us where or how". The second is a FREE-TEXT personal note (e.g. the place and day they met), not a validated code. Any entry tags the lead "Dr. TJ personal" and shows the note in the alert. Later, those leads route to TJ's calendar and the rest to the team.
  - Decided: **Calendly** (TJ creates the account and connects Google Calendar). Still waiting on TJ: call days, hours and length.

## 2026-11-16 — Novo invoice for Paul's refill + tracking-reader false alarm fixed
- Novo replied "Invoice link sent" on Paul's refill order thread. Bill.com invoice OPS-20261116-131130 (due 11/16) went to info@; TJ pays it by hand. The tracking reader flagged the reply as "no-name". It now returns `not-tracking` and stays silent when a supplier email has neither a TRACKING subject nor a tracking number (a493a746; push-patch-tracking deployed 2026-11-16 16:58Z on TJ's OK).
- Suzanne (Novo) forwarded an 800# call on 11-15 ("PETERSONS", Tacoma WA, RPA for husband) to TJ + Genesis. Not acted on.

## ✅ 2026-11-15 — PAUL'S LIVE AUTO-SHIP TEST PASSED
- Paul paid 20:49Z: subscription sub_1UcAMxBSbDAyoIVyKoNyMxGT is active, $650 every 6 weeks, next charge Dec 27 2026, no cancel_at. First invoice in_1UcAMxBSbDAyoIVytrA20Urx paid $650. Orders row refillStatus=shipped; child encounter pp-rf-in_1UcAMx… (refill 1) has genesisOrderSentAt 20:49:59Z; parent refillAuth 1/8, mode auto, subscriptionId set. order-handler logs: subscription-session-recorded, then shipped. No errors.
- **Phishing flag:** Paul's firm's Barracuda flagged the email as a "targeted phishing attack" because the link pointed at execute-api.amazonaws.com. Paul released it himself. FIXED + DEPLOYED (4d918eb5): reorder links are now https://www.my4mlife.com/reorder?… (a static page that forwards only c/e/exp/sig to the API; noindex; not in sitemap), the reminder email link is plain text, and Push Patch email footers carry "My4MLIFE LLC, operating as My4MLife, 1205 Hall Johnson Rd, Colleyville, TX 76034" (other lambdas pick up the footer on their next deploy). Verified live: a valid-format link forwards to the API (expired page for a fake sig); a bad link shows "This link isn't valid".

## ⚡ 2026-11-15 — PUSH PATCH REFILLS + AUTO-SHIP DEPLOYED (TJ "Yes, deploy it"; Paul not yet granted or sent) · HERITAGE PERSONAL TRAINING PARTNER PAGE BUILT (not live)
- **Refills/auto-ship (TJ priority):** plan docs/plan/push-patch-refills-autoship-2026-11-15.md. Built, reviewed and committed (6f123ba2). TJ decisions: 1 year = 8 refills per approval (physician can change), auto-ship default, same price, Paul charged + shipped now. Approved patients reorder via a signed link (no screening or health form; one "any changes?" question). One-box buyers get reminders at 35 and 42 days; a re-review email when refills run out.
- **DEPLOYED 2026-11-15 ~20:25Z:** order-handler, stripe-events-retry, EventBridge rules (order rule = checkout.session.completed + invoice.paid + invoice.payment_failed), push-patch-refill (new; SSM HMAC key created), api-throttling, push-patch-reminder, push-patch-decision, push-patch-decide-admin. Smoke OK: bad/expired link GET+POST → 403; no Lambda errors; reminder sweep ran clean. From now on every physician approval grants 8 refills by default and schedules reminders.
- **Paul:** contact 12d29901-79f5-5e6c-805a-cd448abc2fd7, encounter pp-cs_live_a1GHOEr1X3whQTPEEfRMPBJQxPS8zgF57PJZCSLxBIq74YS0HYqIigGJ3X (script-written; Genesis sent 2026-10-17; legacy approval, no signedByName). GRANTED 2026-11-15 20:30Z: 8 refills, authorized by Oscar Molina, MD (TJ), expires 2027-11-15. Reorder link created (14 days, expires 2026-11-29) and checked by GET (renders Enhanced Glow, $650, auto-ship pre-selected, ships to Colleyville TX). SENT 2026-11-15 20:38Z on TJ's "send": email from Dr. TJ to paul@themfirm.com, cc drtj@my4mlife.com (Mailgun id 20261115203806.6ad528dd4e35e328). Watch for: Orders row (invoice id, refillStatus shipped), child encounter pp-rf-…, refillsUsed 1/8, mode auto + subscriptionId, Genesis email (cc TJ), Paul's "on its way" email. Regenerate with `push-patch-refill.mjs link --contact … --encounter …`.
- **Deploy order** (from the review): order-handler + stripe-events-retry deploy.sh → infra/eventbridge/deploy-stripe-rules.sh → (DONE 2026-11-15 via Stripe v2 API with TJ's OK: invoice.paid + invoice.payment_failed added to both EventBridge destinations, 10 events each) → push-patch-refill deploy.sh (creates SSM HMAC key) → infra/api-throttling.sh → push-patch-reminder deploy.sh → push-patch-decision + push-patch-decide-admin deploy.sh (from then on every approval grants 8 refills and schedules reminders).
- **Test-mode e2e:** scratch script refill-testclock.mjs (seed / subscribe / advance / onebox / cleanup). Sends test emails to drtj+refilltest@ and TJ, so it needs TJ's OK (no-sends hold). Genesis is never emailed in test mode (tjOnly).
- **Paul:** `node infra/scripts/push-patch-refill.mjs find --email <paul>` → `grant … --refills 8 --authorized-by "<signing provider>"` (dry run, then --apply) → `link …`. Send only on TJ's "send". Paul has no saved card, so he enters it once.
- **TJ to confirm with Genesis:** a refill order form citing the original approval is OK.
- **HERITAGE (Heritage Personal Training, renamed from CPT/Colleyville Physical Therapy 2026-11-16, briefly "Revive Lounge" then corrected; owner Rachelle Limosnero, title TBD):** commit 084adac2 + CTA aa7b94b2. /heritage is co-branded, noindex, HERITAGE_APPROVED=false. Partner code HERITAGE (no discount, $200/order, unredeemable via minimum_amount); create it with `push-patch-promo.mjs partner HERITAGE --client-discount 0 --commission 200 --link https://www.my4mlife.com/heritage --email <rachelle> --mode live --apply` once TJ sends Rachelle's email. Agreement PA-2026-11 (My4MLIFE LLC). Rachelle's note is a DRAFT for her approval; logo and photo in place.
- **"Text Dr. TJ" removed** from /go/push-patch and /heritage → "Have more questions? Schedule a care coordinator call" (/consult?src=…), LIVE. /contact still has its own SMS link.
- **TJ 2026-11-15:** no more advertised discounts (case by case only). Open question: the pull-up challenge page advertises 50% off.

## ⚡ 2026-11-15 — PEPTIDE PULL-UP CHALLENGE BUILT (not live) · OLD PULL-UP PAGE + YEAREND TAKEN DOWN
- **TJ 2026-11-15:** no more contest; everyone competes with themselves. Day-one video (through Dec 15 2026 11:59 PM CT) → 50% off one peptide order (Push Patch included); January after video (Jan 1–7 2027) → second 50% code. Free care coordinator call + free telemedicine visit included; provider decides. Any assistance (band, jump) allowed and may change between videos. Margins OK at 50% (Enhanced Glow cost $285 shipped, sells $650). Plan: docs/plan/peptide-pullup-challenge-2026-11-15.md.
- **LIVE now:** /pullup redirects to /rx/peptides (siteMode PULLUP_APPROVED=false; out of sitemap). YEAREND banner removed from /go/push-patch and code deactivated in live Stripe (`push-patch-promo.mjs deactivate WORD`, reversible). YEAREND was used once (Laurie Chamberlain, 11-07). PullUpChallengeEntries had 0 entries.
- **Built, NOT deployed:** entry Lambda auto-issues single-use 90-day `PULLUP-XXXXXX` Stripe codes (coupon key pullup-50, 50% once, Push Patch products), shows the code on screen + emails it to the entrant from Dr. TJ, TJ notice includes it. Other peptides are partner-billed → coordinator honors the code by hand. Preview: launch config `website-pullup` (PUBLIC_SHOW_PULLUP=1, port 4323).
- **Go-live order (after TJ OKs page + email):** `node infra/scripts/push-patch-promo.mjs pullup-coupon --mode live --apply` → `lambdas/pullup-challenge-entry/infra/deploy.sh` → `infra/api-throttling.sh` (new 1/3 line) → no-send smoke (400 + honeypot) → PULLUP_APPROVED=true → website/deploy.sh.
- **Known gaps (reviewer):** no human check of videos before codes go out (possible guard: one code per Instagram link); partner `?ref=` checkouts have no code box; after Jan 8 the start-closed message still says "you can still post your January video".
- **WENT LIVE 2026-11-15 (TJ "Yes, go live"):** coupon nZymTl2x (SSM /my4mlife/pullup/coupon-id-live), Lambda deployed (STRIPE_MODE=live), throttle 1/3 applied, no-send smoke OK (400 / honeypot 200 / Jan window 400), PULLUP_APPROVED=true, website deployed. First real code = TJ's own test entry (not done yet).
- **Live promo codes 2026-11-15:** NOEXCUSES now **$250** (TJ; recreated on coupon N0sEuTRq, old $150 code deactivated), TEAMCADE $200 (ends 11-30), CHRISTIAN200 $200 (1 use, unused), SHOE/JUJITSU $150 (no expiry, unlimited). Bryan Shoemaker ordered 10-30 with OCT2026, not SHOE.
- **Home page books row LIVE 2026-11-15:** BWTEIM + The Uninsured Decade (Kindle B0HRS43K48 + free calculator) + Count Yourself Skinny (paperback B0HRS79T35 + free Count Log). CYS Kindle B0HRSDVGFT added (TJ). UD paperback B0HRTNDNRQ LIVE 2026-11-16 and added (TJ). All four editions are linked.
- **Amazon/KDP now block AI agents** ("Access restricted ... unauthorized AI agent", 2026-11-15). Claude no longer drives amazon.com or KDP; TJ does KDP clicks by hand, Claude prepares files and steps.

## ⚡ 2026-11-15 — UNINSURED DECADE + COUNT YOURSELF SKINNY PAPERBACKS SUBMITTED TO KDP (In review)
- **TJ 2026-11-14/15:** Marla signed off on UD in person; TJ said publish both now (holiday gift copies). Claude set up and published both in TJ's Chrome with his explicit "Yes, publish both".
- **UD paperback** (KDP id G22EHN22BQJ): title "The Uninsured Decade", subtitle "The One Catastrophic Risk No Policy Can Lower, and the Premium You Can Still Pay", author Dr. TJ Mundheim (no Marla contributor on the listing per TJ; her foreword credit is printed on the cover). **$14.99** (60% → $6.69; print $2.30 confirmed), free KDP ISBN **979-8-14259-411-2**, B&W white 6x9 matte no-bleed, 87pp, interior kit/uninsured-decade-bw-interior-v5.pdf, cover kit/cover/full-wrap-paperback-6x9-draft.pdf. Categories: Retirement Planning / Alzheimer's Disease / Eldercare. Description + 7 keywords from kit/kdp-listing.md (Marla line omitted). Expanded Distribution ON ($3.70). Worldwide.
- **CYS paperback** (KDP id 0NCM2FG00QF): "Count Yourself Skinny", no subtitle, Dr. TJ Mundheim. **$12.99** ($5.49; ED $2.90), free ISBN **979-8-14259-541-6**, v6 interior (82pp) + 3in-photo stat-card cover. Categories: Weight Loss / Self-Help Motivational / Exercise & Fitness Walking. ED ON. Worldwide.
- **AI disclosure (both):** Texts = some sections, minimal or no editing (Claude); Images none; Translations none (TJ confirmed by publishing after review).
- Previewer: both clean (only removed link annotations); barcodes clear of artwork.
- **Next:** (1) when each goes Live (≤72h) → TJ orders author copies (gifts, Marla's practice) — ~$2.30 + shipping, 1–2 wks; (2) ~~UD Kindle~~ **SUBMITTED 2026-11-15 (In review, KDP id A1CN1HFUJLQ1HN, same title card as paperback):** $4.99, 70% → $3.47, KDP Select OFF, worldwide, **DRM ON (permanent)**, author 'Dr. TJ Mundheim', same 3 categories (Kindle: Aging Parents & Eldercare › Eldercare), docx kit/uninsured-decade-kindle-v5.docx + cover kit/cover/ebook-cover-draft.jpg; previewer flagged only 'Genworth'/'Neurosci.' (correct, ignored); (3) **CYS Kindle SUBMITTED 2026-11-15 (In review; KDP id A18E9DYI4YHU2A): $2.99, 70% → $2.07, Select OFF, DRM ON, worldwide; Kindle description says the 12-week log is a free printable at my4mlife.com; keyword 7 = '12 week weight loss plan'; categories Diets › Weight Loss / Self-Help Motivational / Exercise & Fitness › Walking; previewer flag 'skinnied' (intentional). STATUS at 2026-11-15 ~midday: CYS paperback 'Publishing' ASIN B0HRS79T35; UD Kindle 'Publishing' ASIN B0HRS43K48; UD paperback still In review.** Built: docs/book-cys/kindle/ (build_kindle_docx.py → count-yourself-skinny-kindle-v6.docx, ~7,600 words; cover count-yourself-skinny-kindle-cover.jpg 1600x2400; every ebook-only wording change in kindle-edition-changes.md — 12-week write-in log replaced by a 'Your Count Log' chapter pointing to the free printable log at /go/count-yourself-skinny). Planned price $2.99 (mass-market ladder) — TJ to OK; KDP description must drop 'Count Log built right into the book'. **Free Count Log retitled + DEPLOYED 2026-11-15 (TJ OK):** /go/count-yourself-skinny now "Your Free Count Log" (paperback readers start Week 13, Kindle readers Week 1); PDF at /downloads/count-log.pdf (old count-log-week-13-on.pdf still served, same file); welcome-email draft link updated; (4) Author Central: link both to the author page; (5) add ISBNs to copyright pages at next reprint (optional).

## ⚡ 2026-11-14 — PULL-UP SCORE CALCULATOR LIVE (my4mlife.com/pullup#pu-calc)
- TJ: let people plug in weight, age and pull-ups to see where they stand. Plan docs/plan/pullup-score-calculator-2026-11-14.md. "Figure your score" box on /pullup after the SCORING examples (website/src/lib/pullup-score.ts, client-side only, nothing sent/saved; PostHog `pullup_calc_used` no properties). Shows multiplier, points per rep, worked score line, and "Where you stand" vs the page's three examples + Dr. TJ's labeled math example (3,032), with reps needed to pass; exact tie says so. Decimal bodyweight OK. Opus-reviewed; TJ demo 11-14 → added baseline line ("At your starting 5 reps, your score is 0") + rep ladder table; 149 website tests green. **DEPLOYED 2026-11-14 (TJ: "Yes, publish it").**
- **Collab invite LIVE 2026-11-14 (TJ OK):** optional "invite me as a collaborator" step added to /pullup (short version + posting steps); rules unchanged (tag + hashtags still required). TJ accepts each Collab invite in Instagram notifications and reshares tagged posts to his Story. Facebook stays optional (Meta promo rules).

## ⚡ 2026-11-14 — UD CALCULATOR GATE LIVE (my4mlife.com/go/uninsured-decade)
- **LIVE 2026-11-14 ~09:50Z (TJ: "deploy").** Lambda my4mlife-ud-calculator-report created via deploy.sh, throttle 2/5 applied, website deployed; live page + privacy line confirmed. Smoke tests sent NO email (TJ: "we are not emailing anyone right now"): OPTIONS 204, bad JSON 400, age 30 → 400, honeypot → silent 200 (CloudWatch: invalid, bot-blocked). **The real send path (Mailgun + PDF attachment + CC) has not run in production yet** — the first real visitor request is the first send; check CloudWatch `[ud-report] sent` / `send-failed`.
- **NO OUTREACH EMAILS (TJ 2026-11-14):** no F&F, warm-list, or test sends unless TJ asks. The 2026-10-07 'queue step 0 F&F' prompt is stale.
- Queue step 6. Plan docs/plan/ud-calculator-gate-2026-11-14.md. /go/uninsured-decade now shows The Bill free; first name + email (optional advisor CC, optional unticked "occasional notes" opt-in) unlock the rest and email a 2-page PDF report from Dr. TJ. Numbers are recomputed server-side (shared website/src/lib/uninsured-decade-report.ts) so the route can't relay arbitrary text; first name allowlisted. New Lambda `lambdas/ud-calculator-report` (Contact source `uninsured-decade-calculator`, identity only, no financial inputs; advisor address never stored/logged). Throttle `POST /api/ud-calculator-report|2|5` added to infra/api-throttling.sh. Privacy page paragraph added. Opus-reviewed (9 fixes). Tests: lambda 48, website 120, builds green; gate flow checked in browser with mocked API (200 / 400 stays locked / 502 unlocks with Print fallback; 375px OK).
- **Copy shipped as drafted** (TJ said deploy without answering): docs/launch/uninsured-decade/calculator-report-email-draft-2026-11-14.md + previews in docs/launch/uninsured-decade/preview/ (ud-report-sample.pdf, ud-report-email*.html). Open: (a) sitewide Medical Disclaimer (telehealth/GLP-1 wording) in the PDF — keep or financial disclaimer only; (b) end the "Insurance is a ruin-avoidance trade" paragraph with "some households should own both — ask your advisor"; (c) PDF says "Take this printout to the advisor who sent you here" — change to "Take this report to your advisor".

## ⚡ 2026-11-12 — PULL-UP CHALLENGE PAGE LIVE (my4mlife.com/pullup)
- **Afternoon amendment LIVE (TJ OK in chat):** docs/launch/pull-up-challenge/amendment-2026-11-12-pm.md (Instinct's 3:49 PM email) replaced the public rules verbatim: women's division competes only among women (no host), TJ's host condition only in his division, NEW rep standard (chin above bar + feet above bar, then full extension), TJ's 5→15 example labeled hypothetical. Brand 'My4MLife' everywhere. Link + caption emailed to TJ. **Open:** TJ's demo video link (rules say 'as demonstrated in my video') → add to page.
- TJ brief (email 11-12 11:48 CT) saved verbatim in docs/launch/pull-up-challenge/brief-2026-11-12.md (only change: caption line 1 now 'true max', TJ reshooting). **Two divisions approved; women's division has NO host** (most improved woman wins; a later guest host competes for show only, can't affect the prize) — see Decision note in two-divisions-redline-2026-11-12.md. Page website/src/pages/pullup.astro (indexable, site chrome); entry Lambda `lambdas/pullup-challenge-entry` → table PullUpChallengeEntries (email + round#), Contact upsert source `pullup-challenge` with SEPARATE email/SMS opt-in only if ticked (no age/weight in Contact), TJ notified per entry. Privacy page: contests + SMS/email sections, sponsor address. Live smoke tests: bot → silent 200, missing division → 400, CORS OK. **Open (TJ):** [N] true-max count for caption; brand casing in his rules is 'my4Mlife' (brand rule says My4MLife) — left verbatim pending his call.

## ⚡ 2026-11-12 — PUSH PATCH SHIPPING EMAILS (LIVE)
- **LIVE 2026-11-12:** TJ approved copy. Deployed ship-admin, push-patch-tracking + SES rule `push-patch-tracking` (first in my4mlife-inbound), reminder with while-you-wait ON for orders approved >= 2026-11-12T19:45Z only (`WAITING_EMAIL_SINCE`; older orders already shipped without tracking stamps, e.g. Laurie Chamberlain 11-09). Fake test → TJ needs-review email OK. Ronda Christian sent her on-its-way (UPS) with TJ's OK. **Still TJ:** Google Admin step docs/ops/google-routing-novo-tracking.md (until then Novo mail doesn't reach the sweeper). Known gaps: subject with last name only (e.g. 'TRACKING - Lehinger') fails parse → TJ gets a 'couldn't read' email; sender check text-only. TJ to film patch-prep clips; Claude edits (needs ffmpeg install OK) and posts at HOWTO_URL.

### (build notes)
- TJ: patients heard nothing between approval and delivery (5–7 days); welcome email promised a tracking email nobody sent. Plan docs/plan/push-patch-shipping-emails-2026-11-12.md. Built + opus-reviewed (commit bbc17945): `lambdas/push-patch-tracking` (reads Novo "TRACKING - First Last" mail copied by Google to tracking@inbox.my4mlife.com via SES rule `push-patch-tracking` before `concierge-inbox`; one match → stamp `trackingNumber` + send on-its-way; else TJ gets one-click links), `lambdas/push-patch-ship-admin` (signed GET-confirm/POST link at /api/push-patch-ship), while-you-wait pass in push-patch-reminder (+48h, OFF until `WAITING_EMAIL_ENABLED=true`). Copy: docs/launch/push-patch/shipping-emails-draft-2026-11-12.md, previews in docs/launch/push-patch/preview/. Both emails carry `HOWTO_URL` (my4mlife.com/go/push-patch#wear) = permanent home for TJ's upcoming prep video; never say "video" until it's live.
- **Waiting on TJ:** approve copy (open: keep/cut "takes only a few minutes"); Google Admin step docs/ops/google-routing-novo-tracking.md. **Deploy order:** ship-admin → tracking deploy.sh → deploy-ses-rule.sh → test email → Google step → reminder flag. **Before flag-on:** Ronda Christian's order already shipped (UPS tracking in 2026-11-10 Novo email) — run her tracking through first (TJ OK to email her) so she never gets "being prepared" after shipping. Known risk: sender check is text-only (spoofed mail to tracking@ could stamp an order).

## ⚡ 2026-11-10 — COUNT YOURSELF SKINNY GOES FIRST (BOOK BEFORE APP)
- **TJ 11-09/10: publish the CYS paperback before the app; loud push still Jan 4, 2027.** Plan docs/plan/cys-book-first-2026-11-09.md. Citations checked (docs/book-cys/citation-check-2026-11-09.md: all 12 real, 9 overstated); claims check (weekly live calls unconfirmed, dropped). All 48 edits in docs/book-cys/proposed-edits-2026-11-09.md applied + 6 opus-review fixes → **interior v4, 82pp** (`docs/book-cys/Count-Yourself-Skinny-v4-bw.pdf`; log spreads unchanged pp.38–61). TJ kept 9 other promise lines as is (his call). Decisions recorded at top of docs/book-cys/tj-decisions.md: B&W, free KDP ISBN, $12.99, subtitle blank, cover approved, chiropractor FAQ kept.
- **Cover:** TJ's photo (website founder-tj.jpg, 2.6in, ~317dpi) added lower-left of back with "Dr. TJ Mundheim / 30+ years in clinical practice"; barcode zone clear; spine still 82 billed. docs/book-cys/cover/full-cover-paperback-6x9.pdf.
- **LIVE 2026-11-10:** my4mlife.com/go/count-yourself-skinny (email → free Count Log PDF at /downloads/count-log-week-13-on.pdf, lead-capture source `cys-book`, noindex). Not test-submitted (would add a fake Contact). Sitewide MedicalDisclaimer removed from this page (TJ yes 2026-11-10); own educational + disordered-eating lines kept; test guards it. Welcome email drafted only (docs/launch/cys/welcome-email-draft-2026-11-09.md), TJ said later.
- **v5 (2026-11-12, TJ approved):** gut-brain chewing addition from docs/book-cys/proposed-gut-brain-2026-11-11.md (Ch 2 'Your gut hears the chew', one Ch 13 sentence, Science paragraph, 5 PubMed-verified Sources). Triggered by a LinkedIn post TJ shared (uncited; its microbiome course page is members-only, not used). Still 82pp, log pp.38–60 unchanged; assessment lead-in + CTA kept together on p.33. Upload file now `docs/book-cys/Count-Yourself-Skinny-v5-bw.pdf`.
- **Cover author card 2026-11-14 (TJ):** photo 3.0in (~274dpi), stat card: DR. TJ MUNDHEIM / a.k.a. THE KETO CATTLE BARON / Author · Wellness speaker · Weight-loss expert / Masters track & field decathlete · Bodybuilder / Inventor of the Dr. TJ Complex Pull-Up (rear shoulders; showing off to girls and small children) / 30+ · 32 · 0 calories counted. Barcode zone verified empty.
- **v6 (2026-11-14, TJ):** front matter adds *The Uninsured Decade* ("Also by" page + title-page credit). Still 82pp; only pp.2–3 differ from v5. **Upload file now `docs/book-cys/Count-Yourself-Skinny-v6-bw.pdf`. Publish UD before CYS** (CYS names it).
- **Next:** KDP paperback upload (TJ approves; per kdp-listing.md); Kindle edition not built. App: **TJ DECIDED 2026-11-14: book now, app in parallel, app live before Jan 4.** Order: UD on KDP → CYS paperback → app; app critical path = TJ D-U-N-S/Apple enrollment + three-lunch AirPods test.

## ⚡ 2026-11-09 — MARLA'S FOREWORD IN; HARDCOVER REJECTION FIXED
- **UD v5 WITH MARLA 2026-11-09:** TJ finished his read, approved v5, and is sending Marla the book himself for final approval (commit 2a9b3659 is the version; Desktop The-Uninsured-Decade-draft-v5.pdf, 87pp). Do NOT start KDP setup until TJ reports her answer. Her mail may land at TJ's rarely used Gmail, which the connected inbox can't see, so TJ may need to forward it. New since the build line below: "Who holds the pen" starts p.18; calculator address in A Note on the Numbers; Week 4 note on why a calculator sheet can beat Chapter 7. Foreword naming stays as is ("Dr. TJ Mundheim" once, then "TJ"; "my brother-in-law, TJ"). Calculator /go/uninsured-decade fixes deployed and tested live ("1 year"/"Under 1 year", "may lower the odds", insurance comparison removed); 60 math tests pass.
- **UD v5 BUILT 2026-11-09 (87pp, cover at 88):** Marla's foreword + 5 TJ-approved edits; all 37 patch fixes + 15 TJ decisions (new subtitle "no policy can lower"; free Amazon ISBN; no Marla letter now; Captain's Table moved to back; Contents; advisor questions page; dashes left) + independent review corrections (survival line, median wording, Medicare citation 42 CFR 411.15(g), etc). kit/uninsured-decade-bw-interior-v5.pdf + kindle docx + kit/cover; Desktop The-Uninsured-Decade-draft-v5.pdf. **Next:** Marla reviews final foreword (5 edits) and patched text in her areas; then KDP setup per kit/publish-checklist.md. Open: rate-filings Sources entry names no document; CYS book must be live before print if the book mentions it; KDP previewer must confirm spine fit.
- **Marla's foreword received** (sent 11-07 from marla_mundheim@mac.com to TJ's rarely used tjshcacs@gmail.com). As received: docs/book-uninsured-decade/source/Marla-foreword-as-received-2026-11-07.docx; verbatim text placed in draft/_MASTER.md with "A Word About Marla" (years set to her "thirty"). Test render 92pp, foreword p.4-10. **Open for TJ/Marla:** dignity paragraph (cutting it strands her name alone on p.10, keeping it puts her last paragraph + name together: recommend keep); "Earlier this month" dates the book; "no policy will cover" vs LTC sentence and subtitle patch E2; "clinician ... in practice" vs branding rule; quote should read the half with legal deadlines on it (book says "it is"). 52-item patch list still NOT applied; 15 TJ decides.
- **KDP checked 11-09:** B&W paperback TEZSQJ95P92 confirmed v26 interior + cover (the "August 5" on Bookshelf is first-submission date). Color $34 paperback B0H7742SDD = deliberately unpublished, leave it. **Hardcover ASAFBM0FEAM: v25 update REJECTED 11-05** (back-cover eyebrow 0.596in from top; KDP needs 0.716in), live copy still July edition. Fixed: back-content top 0.66in, now 0.783in; repo PDF + Desktop `KDP-UPLOAD — hardcover-8.25x11-COVER-v26.pdf` replaced. **v26 interior + fixed cover SUBMITTED 2026-11-09 at $64** (TJ approved; Amazon previewer clean; up to 72h review; live copy stays July edition at $44 until it clears). Color paperback ASAFBM0FEAM: Amazon page B0H7742SDD shows 'Out of Print', still v14/258pp; **REPUBLISHED 2026-11-09 at $44 (TJ approved): v26 color interior + cover, 320pp, print $21.80, min $36.33, royalty $4.60; 'Live, Updates in review', up to 72h.** Lineup when cleared: B&W $16.99, color $44, hardcover $64. **Backlog after books ship (TJ 11-09): Logbook + app Months 2-12.** "Can no longer be edited" notices apply only to title/subtitle/author.

## ⚡ 2026-11-04 — KDP v26, CYS READINESS, UD CO-AUTHOR PLAN
- **KDP (checked 2026-11-05):** $16.99 B&W paperback (TEZSQJ95P92) shows Live with no pending update; Logbook Live, ASIN B0HQG5R98S ($14.50); Kindle v26 submitted (72-hour window); hardcover (ASAFBM0FEAM) still v25 and "Live Updates in review"; TJ approved v26, so upload once it clears.
- **CYS overnight plans:** docs/plan/cys-pricing-and-go-no-go-2026-11-05.md (conditional go; TJ confirmed $0.99/mo on 2026-11-05, with $4.99/yr, no trial, first counted meal free; review at day 31); docs/plan/cys-zero-budget-launch-plan-2026-11-05.md ("What's your chew number?", book ~Nov 27, app by ~Dec 8, public Jan 4, 2027); store kit docs/launch/cys/app-store-kit/; book docs/book-cys/cover + kdp-listing.md + tj-decisions.md. Legal pages live and unlisted. Landing page held at website/src/pages/go/_draft-count-yourself-skinny.astro with no CTA. Share card still prints my4mlife.com until a domain is bought.
- **UD:** docs/book-uninsured-decade/v1-patch-list-2026-11-05.md (52 items, not applied, Marla is reviewing v4), kit/, v2-coauthor/ (drafts, nothing sent). Files: Desktop `KDP-UPLOAD — kindle-ebook-v26.docx`, `hardcover-8.25x11-interior-v26.pdf`, `hardcover-8.25x11-COVER-v26.pdf`. Logbook 224JXEPHDN0 in review.
- **CYS app, code built, NOT submittable yet** (plan docs/plan/cys-app-submission-ready-2026-11-04.md; checklist and review notes in apps/count-yourself-skinny-ios/README.md): working streak and free screens; pure chew core, calibration, meal counter, chime, trends, all Pro-gated; paywall per Apple 3.1.2 with Restore; About, anonymous analytics, optional email to lead-capture (`source: cys-app`); Chew Lab + Pretend Pro compiled out of Release. 202 tests run, 8 StoreKit tests skipped (test store unreachable; likely Xcode 27 SDK vs iOS 26.5 runtime, unconfirmed). **Pro has never counted a real chew or completed a purchase.** Known detector risks: signed chew motion may double count, talking and fidgeting add false chews.
- **CYS waiting on TJ:** Apple Developer enrollment as My4MLIFE LLC (D-U-N-S; steps in docs/launch/cys/app-store-kit/tj-steps.md Part 0); real-meal test, three lunches (docs/launch/cys/airpods-test-guide-2026-11-01.md, including Test C); buy countyourselfskinny.com so the share card can stop pointing at my4mlife.com before the 1.0 archive; PostHog "Discard client IP data". Icon picked, iOS 27 simulator installed, privacy and support pages live.
- **CYS launch gaps beyond the app:** book cover is a draft and price undecided (docs/book-cys/tj-decisions.md), no CYS web page, book doesn't mention the app or print an offer code.
- **Push Patch code YEAREND (TJ 2026-11-05):** $150 off any blend, live, coupon CUyv5ITP, ends 2026-12-31 23:59:59 CT. Banner live on /go/push-patch, hidden for partner-link visitors (no code box at their checkout). It beats the $100 partner client discount.
- **Push Patch code TEAMCADE (2026-11-08):** Cade's family, first affiliate, no commission yet; $200 off any blend (coupon aYRmdi1u), unlimited uses, ends 2026-11-30 23:59:59 CT (TJ confirmed).
- **Partner agreement:** names "My 4M Life", not the LLC; raise with the attorney before partners sign.
- **UD v2 co-author strategy:** docs/plan/uninsured-decade-v2-advisor-coauthor-2026-11-04.md (agent research, not yet reviewed by TJ; nothing sent, book unchanged).










## ▶ START HERE — 2026-10-07 — CURRENT STATE + NEXT-SESSION QUEUE

### Where things stand (2026-10-07)
- **Push Patch is LIVE for real orders.** https://my4mlife.com/go/push-patch → 5-question safety check (v2: seizures, pacemaker/implanted device, pregnancy, suitable skin area away from metal implants, wound/scar) → Stripe Checkout ($650 NAD+ blends / $550 Glutathione Radiance; Stripe Link kept) → /go/push-patch/thank-you health form (ship-to confirm, DOB/sex/phone/meds/allergies/conditions, telehealth + pharmacy-partner consent) → clinical packet + provider email to SSM /my4mlife/provider/email (drtj@mdspecialtygroup.com) → physician two-tap Approve/Decline (or Approve/Decline in the admin app's Push Patch panel — same shared code, lambdas/_shared/push-patch-decision-core).
- **Approve** → welcome email from support@my4mlife.com (forwards to drtj@my4mlife.com) + one-page Genesis order PDF emailed to **orders@novobioalliance.com** ("encrypt" in subject, TJ cc'd). **Decline** → refund pending (10 business days) → TJ taps **Issue refund** in the admin app (shared @my4mlife/encounter-refund; Stripe idempotent). Overdue-refund + unfinished-form reminders run every 15 min (lambdas/push-patch-reminder).
- **Genesis form (COO-approved 2026-10-06):** Push Patch page only; Account block re-laid out with "Patient Name (if shipping direct to patient)" above shipping; red "internal use only" banner covered; "GHK-Cu 5gm" typo fixed to 5mg; "Provider signature: Electronically signed — <clinician> · <date>" at the bottom. Practice constants in SSM /my4mlife/genesis/practice via infra/scripts/genesis-practice-config.sh (clinician Oscar Molina, MD Specialty Group, 817-995-3103, **payment_email info@my4mlife.com (was drtj@ until 2026-10-27)**, billing 6406 Lago Vista Drive Benbrook TX 76132, placer + sales rep TJ Mundheim, 1 microneedling tool/order). The decision lambdas CACHE this config → redeploy push-patch-decision and push-patch-decide-admin after any SSM change. Genesis invoices each order via Bill.com to drtj@my4mlife.com; paid before 3 p.m. ET ships same day.
- **Proven:** both $2 live end-to-end tests passed 2026-10-03 (approve path; decline → admin refund). $2 test link revoked (infra/scripts/push-patch-test-token.sh can re-create one).
- **Friends-and-family launch (this week):** copy in docs/launch/push-patch/launch-posts-2026-10-06.md (LinkedIn + Facebook × "tired of injections"/"never started because of needles", F&F email, later list email; all links UTM-tagged). Claude sends each F&F email individually via the email-sender Lambda with `{kind:'info', from:'drtj'}` → "Dr. TJ <drtj@my4mlife.com>" (Reply-To drtj@). **Always show TJ the recipient list + greeting and wait for his explicit "send".** Sent so far: Elen (emundheim@live.com) 2026-10-07. Marketing posts go live only after the first real orders succeed end to end.
- **Gmail:** TJ connected the Gmail connector as drtj@essentialmanage.com (same inbox/contacts as drtj@my4mlife.com). It was not visible in the previous session; a new session should load it. Use it ONLY to look up the addresses of people TJ names for the F&F send.

### 2026-10-13 session
- **Gmail connector is NOT installed** on TJ's claude.ai account (registry shows Gmail connected:false; drtj@essentialmanage.com is not a Google account — the Google mailbox is **drtj@my4mlife.com**). Workaround used: TJ signed in to Gmail as drtj@my4mlife.com in the desktop app's built-in browser; Claude searched Google Contacts / Gmail there. Chrome extension was not connected.
- **F&F batch 2 SENT 2026-10-13 17:55Z** (8, individually, Mailgun ids logged): Christian Lehinger, Justine Lehinger (daricestrategies), Paul + Marla Mundheim, Kyla Johnson (gmail), John Ballard, Randall Beasley (yahoo), Dee Foster. Sender script now lives in the repo: `infra/scripts/push-patch-ff-send.sh "<first>" <email> [--dry-run]` (builds the Email 1 copy; scratchpad copies were wiped).
- **Instinct list review page (private artifact, db-backed):** https://claude.ai/artifact/K1x7neUfbZLXNTmnF6xBEv — the 263 addresses Instinct (TJ's phone assistant) built from drtj@my4mlife.com sent mail (email of 2026-10-12). Pre-sorted: 195 needs-your-call (grouped by company with "Drop all"), 49 suggested drop, 15 already handled (Elen + F&F), 4 family. **TJ FINISHED the review 2026-10-13: 45 Keep / 218 Drop** (all 195 decided; 4 family default-keep). Final list = scratchpad only, never committed — re-derive from the artifact db. **Warm-list email (v2) SENT 2026-10-13 18:15Z to 42** (Karla → karlanunn.com only, Fernando → gmail only, Trudy → tstrange only; 0 failures). Copy = launch-posts doc Email 1b. TJ taps Keep/Drop; read decisions with ArtifactData list `decisions` (doc id = lowercase email; effective = decision ?? suggest from lists/instinct). Undecided = not emailed. Rules: read admin / write owner. **Recommendation given to TJ: keep list + email sends under one roof (here); Instinct for social drafting only.** Instinct is on hold.
- Queue step 1 DONE (docs/plan/contact-audit-2026-10-07.md). **Steps 2+3 DEPLOYED 2026-10-15** (all 11 pieces in the review's order; CDK diff showed only the 2 intended lambdas + Contact UpdateItem). Smoke rows (leave; for TJ's cleanup script): drtj+contactsmoke1..5@my4mlife.com — 1 lead-capture (lead, consent), 2 protege-signup no phone (protege), 3 audit-complete src=smoke (lead, tags gut/sleep/cognitive, NO answers on Contact), 4 patient-record-intake category smoke (lead; PatientRecord + encounter created; coordinator-brief ran clean), 5 send-app-link. Push Patch + order-handler verify on next real order. Was: — plan docs/plan/contact-upsert-2026-10-13.md; commits 5ac6b0f9..HEAD. TJ decisions: health answers off Contact (Users keeps them), assessment takers start as 'lead'. **Deploy ORDER matters:** coordinator-brief → protege-signup (before order-handler!) → audit-complete → lead-capture → patient-record-intake → push-patch-intake → subscription-handler → root `pnpm install --frozen-lockfile` then order-handler + stripe-events-retry together → infra/clientportal/deploy.sh (cdk diff first; deploys all stacks) → website/deploy.sh. Smoke with contact-smoke+N@my4mlife.com (leave rows; list for TJ cleanup). contact-move-phi.mjs dry run: 23 rows to clean, 3 unmatched — `--apply` only on TJ yes. YELLOW: admin Protégés list + digest count only 'protege' (assessment leads undercounted — TJ call); refund ban vs email-derived Contact key; placeholder phones already stored stay; tags accumulate across retakes; banned still get Cognito+welcome; send-app-link logs email + 114 lines; BMI 'results emailed' copy but no email; nurture-worker has no deploy script / not deployed.

- **2026-10-15 Steve Collier (consult 10-09, encounter 482de441…, state coordinator-reviewed):** consent forms delivered 10-13 + 10-15 to intake address, sign link never opened → at TJ's request record email changed to his usual address (old kept in demographics.previousEmails + audit demographics.email-updated) and forms resent 21:53Z (delivered). Waiting on his signature; no treatment lane stamped on the encounter yet.

- **2026-10-15 FRICTIONLESS CONSENT + PROTÉGÉ RULE — DEPLOYED 2026-10-16 (except welcome-email assessment invite).** First real Push Patch order 2026-10-16 (Paul, Enhanced Glow $650, legacy flow): paid → form → provider email → TJ approved in admin → welcome + Genesis PDF to orders@novobioalliance.com, all delivered; Contact row correct. Plan docs/plan/frictionless-consent-2026-10-15.md (Appendix B = consult design). (1) Push Patch order-received email at payment (order-handler-core); (2) Push Patch health form: one checkbox + same typed name also signs NPP + Authorization (push-patch-intake; /legal/privacy-notice + /legal/authorization pages from @my4mlife/legal-consents); (3) /consult signs NPP + auth at intake (patient-record-intake), consent-request → alreadySigned / card-only link, admin consentAction; (4) Protégé = completed assessment (protegeSince; customers who take it count; listProteges + digest). Push Patch welcome email invites buyers to the assessment (?src=push-patch-buyer). **Waiting on TJ:** OK on order-received email + assessment-invite copy (docs/launch/push-patch/async-visit-copy.md); confirm Privacy Officer fill-ins (TJ Mundheim / 6406 Lago Vista Dr Benbrook TX 76132 / 817-995-3103 / support@my4mlife.com / my4mlife.com) → edit docs/legal/My_4M_Life_Notice_of_Privacy_Practices.md lines 61-64,71 then `pnpm --filter @my4mlife/legal-consents embed:legal`. Deploy order in the review: consent-sign → consent-request → patient-record-intake → push-patch-intake → order-handler+stripe-events-retry → push-patch-decision+decide-admin → audit-complete, protege-signup, daily-digest → clientportal CDK (diff first) → apps/clientportal/deploy.sh → export-clinical-packet + ops-agent (review fixes) → website last. Old health answers removed from 23 Contact rows 2026-10-15 (3 unmatched left).

- **2026-10-16 PUSH PATCH PAY-LAST — DEPLOYED (TJ approved screens).** Also deployed with it: frictionless consent set (Push Patch privacy checkbox, /consult signs at intake, consent-request card-only, admin consentAction), Protégé rule (protegeSince; listProteges/digest), export-clinical-packet + ops-agent review fixes, PatientRecords TTL ENABLED. NOT deployed: push-patch-decision/decide-admin (welcome-email assessment invite — TJ copy OK pending). Smoke: pre-intake {} → 400, fake session → 402, Paul's legacy order → complete. $2 test link created 2026-10-16 (1 day) — REVOKE after TJ's test (`infra/scripts/push-patch-test-token.sh --revoke`). Minor: deploy scripts' get-routes `--query ...|[0]` returns 'None<tab>id' under CLI pagination (create-checkout-session UpdateRoute error; push-patch-intake skipped OPTIONS pre-intake — harmless, API-level CORS answers preflight) → fix with --no-paginate. Was: Plan docs/plan/push-patch-pay-last-2026-10-15.md (Appendix A). Health questions + signature before Stripe; pending intake in PatientRecords (sk pending-intake#, ttl 30d); POST /api/push-patch-pre-intake; order-handler finalizes synchronously → receipt; thank-you complete/processing/needs-form; legacy unchanged. Deploy: TTL → push-patch-intake → api-throttling → create-checkout-session → order-handler → stripe-events-retry → website. Waiting on TJ: OK on screens (sent), $2 test order yes/no, assessment-invite copy. **DONE 2026-10-17:** stripe-events-retry had never run (no log group); fixed + deployed: Scheduler plain-payload retries (was 'event.Records is not iterable') and raw EventBridge envelopes from the DLQ (normalize.ts); timeout 90s, DLQ visibility 540s. Deploy-script id lookups fixed (26 routes > 25 page; take first real id, keep pagination — do NOT use --no-paginate). Left: approval-queue + push-patch-decision lookups without `| [0]` (multi-match tab-join) — low priority.

- **2026-10-17 SCREENING DISPLAY BUG — FIXED + DEPLOYED + DATA CORRECTED.** TJ spotted provider emails showing Yes to seizures/pacemaker/pregnant for cleared patients. Cause: parseScreening read `screen_denied` (knockouts the patient DENIED) as Yes. Fixed in push-patch-intake (email + stored record) and export-clinical-packet (legacy fallback); regression tests. infra/scripts/push-patch-screening-fix.mjs --apply corrected 3 records (Paul 10-16, TJ $2 test 10-17, one 10-03 test) with audit `screening.display-corrected`; 1 v1 record has no answers map (packet fallback now reads it correctly). The safety gate itself was never affected (server re-evaluates before payment). TJ's $2 pay-last test 10-17: PASSED (finalize, 1 provider email, 1 receipt, signed copy, 3 consents, pending cleared, Contact ok) — Declined + refunded 2026-10-17 (Stripe refunded $2; 'not cleared' + 'refund issued' emails delivered); test token REVOKED. Randall partner section LIVE 2026-10-17 (SHOW_BEASLEY_PARTNER). Captain's Table v3 LIVE 2026-10-17 (SHOW_COACHING; my4mlife.com/coaching + homepage band; email-sender deployed; test application drtj+captainstest@ → relay to drtj@ + personalized confirmation from Dr. TJ, both delivered; test contact left for cleanup script): $50K first month travel incl.; 2 new starts/month, max 4 active; refund 90/85/80% + $15K back after first 4 days; application (about you / your home spaces / your why / commitment; NO guest-room question — discussed in person); customized confirmation email from Dr. TJ (email-sender coaching-application; NOT yet deployed). Go-live = deploy email-sender + flip coaching out of SHOW_DRAFTS (new SHOW_COACHING flag) + website. Month 2+ still TJ's call (kept off page); filming discussed after sign-up.

- **2026-10-20 NEWSLETTER REMOVED SITEWIDE + BOT BLOCK — DEPLOYED (94483d6b).** A bot submitted strangers' emails via the footer box since 2026-10-19 14:40Z (11 addresses, each twice ~5 s apart) → TJ got duplicate `[Form: email-capture:footer]` emails and the strangers got our 'thanks' email. TJ: drop the newsletter entirely (lukewarm leads = distraction). Removed EmailCapture (footer, /weekly-picks band), blog index + 11 posts' newsletter boxes, bindNewsletter. email-sender skips formId `email-capture:*` (returns {skipped:true}, sends nothing). lead-capture silently drops (200, no write; logs `bot-blocked <reason>`) on honeypot `hp` filled, `t` missing/non-number, or `t` < 3000 ms; remaining callers (BMI calculator, Captain's Table application) send hp+t (honeypot input `hp_field_x`, password-manager ignore attrs). The 11 bot Contacts: marketingConsent opted_out (source suspected-bot-2026-10-20) + tag `suspected-bot`, NOT deleted. Smoke: newsletter post → skipped; no-timing + honeypot → no Contact; real BMI-style post → Contact written (test row drtj+leadsmoke1020@my4mlife.com for cleanup); live pages show no signup box. Skipped: 10-min repeat-email check (needs GetItem + package link). **Queue steps 5/6/6b NOT built yet** (2026-10-19 drive-time attempt failed on a network error before any work).

- **2026-10-22 QUEUE 6b PROVIDER ROSTER + "SIGNING AS" — DEPLOYED 2026-10-22 (TJ: Oscar Molina only for now). SSM /my4mlife/providers written (molina, MD, default); both decision lambdas + ApiStack (cdk diff = only PushPatchProvidersResolver + schema + DecidePushPatchAdmin resolver) + admin app deployed. Smoke: pushPatchProviders → [Oscar Molina, MD] (no inbox); non-Admin → Unauthorized; physician confirm page (test token, GET only) shows "Signing as: Oscar Molina, MD"; bad token → 403. To add a provider: edit infra/scripts/provider-roster-config.sh → --apply (no redeploy needed; roster cache is per warm container).** Plan docs/plan/provider-roster-2026-10-22.md. New @my4mlife/provider-roster reads SSM `/my4mlife/providers` ({providers:[{id,name,credentials,inbox,default}]}); missing → falls back to practice clinician (so nothing changes until the param exists); both missing → decide() still approves and sends the TJ-only [ACTION NEEDED] order (unchanged). Approve stamps encounter signedByProviderId/signedByName; chosen provider fills the Genesis clinician field + signature line. Physician confirm page: "Signing as" select (read-only line if one provider; no picker if roster fails; unknown id → 400 only when roster loaded); token/HMAC unchanged. Admin: decidePushPatchAdmin gets optional providerId; new Admins-only query pushPatchProviders (never returns inbox); resolvers forward fieldName and the Lambda defaults to decide when absent (safe to deploy Lambda before CDK). Panel shows "Signing as" on Approve. Tests: roster 17, decision-core 54, push-patch-decision 61, decide-admin 18, cdk 88, panel+operations 34 — all green (clientportal full suite: 7 pre-existing failures in unchanged files). **Deploy order (TJ go needed):** infra/scripts/provider-roster-config.sh --apply (edit roster first: add any second provider) → lambdas/push-patch-decision/infra/deploy.sh + lambdas/push-patch-decide-admin/infra/deploy.sh → infra/clientportal CDK (cdk diff first) → apps/clientportal/deploy.sh. Provider review inbox still single (SSM /my4mlife/provider/email).

- **2026-10-22 PUSH PATCH PROMO CODES — LIVE 2026-10-22 ~22:20Z.** Live coupon CUyv5ITP ($150, once, 7 Push Patch products). Codes (no expiry, no max): **JUJITSU** = Christian Lehinger + friends & family; **SHOE** = Bryan Shoemaker + friends & family; **PUSHPATCH** = general public / social media, expires 2026-10-31 23:59:59 CT; **NOEXCUSES** = Randall Beasley + friends & family (no expiry, created 2026-10-23); OCT2026 warm-list EMAIL HELD (TJ 10-28: reaching most of the 42 directly by text; SMS copy given with utm_source=sms&utm_medium=personal&utm_campaign=push-patch-oct2026); November plan: LinkedIn newsletter launch ~Nov 2 + Thanksgiving code (TBD name/amount, e.g. THANKS2026) through Nov 26; optional LinkedIn event (Zoom) TBD; **PUSHPATCH DEACTIVATED 2026-10-28** (TJ: OCT2026 is the only public offer; new offer after Oct 31; 0 redemptions); **OCT2026** = general public, separate coupon N0sEuTRq **$250 off** any of 7 blends (once, no max), expires 2026-10-31 23:59:59 CT (promo_1UVaAdBSbDAyoIVykF2V681J); verified $650→$400, $550→$300. Not in `push-patch-promo.mjs report` (that covers the $150 coupon only) — check via Stripe or Orders.promoCode; **KYLAM** = Kyla Johnson (TJ's wife), separate coupon kiYRqP4X $645 off **Enhanced Glow only**, ONE use (code + coupon max_redemptions 1) → she pays $5; verified $650→$5 on Enhanced Glow, refused on other blends; created via raw API (account API version needs `promotion[type]=coupon&promotion[coupon]=…`; the script's SDK still uses `coupon`). Not in `push-patch-promo.mjs report` (that covers the $150 coupon only) (both buying for real = live E2E test; watch their orders: promoCode on Orders, Contact tag promo:JUJITSU/SHOE). order-handler + stripe-events-retry deployed; push-patch-intake STRIPE_PROMO_CODES=on deployed. Verified: real pre-intake checkout has allow_promotion_codes + promo consent; API session with SHOE → $650 − $150 = $500; both test sessions expired. `node infra/scripts/push-patch-promo.mjs list|report --mode live`. To switch a code off: Stripe dashboard → Product catalog → Coupons → Push Patch $150 off → code → Archive (script has no deactivate yet). Was: BUILT — TJ: codes allowed (exception to the 2026-06-09 no-discount lock; memory project_promo_codes); first promo **$150 off any Push Patch order**, social deadline likely Oct 31. Plan docs/plan/push-patch-promo-codes-2026-10-22.md. (1) Checkout code box behind `STRIPE_PROMO_CODES` (push-patch-intake deploy.sh = "off"). (2) order-handler-core records promoCode + discountUSD on Orders, Contact tag `promo:<CODE>`, promoCode on the PUSH_PATCH_PENDING marker (no PII logs; retrieve failure → falls back to promo id; idempotent on replay). Refund = amount paid (verified: encounter-refund refunds full captured; encounter amountCents = session.amount_total). NOTE: TJ gets no internal email showing the code (notifyPushPatchOrder is unused) — use `report` / Contact tag. (3) `infra/scripts/push-patch-promo.mjs` (dry-run default; --mode test default): `coupon` ($150, once, 7 Push Patch products, metadata.key push-patch-150), `code WORD [--expires YYYY-MM-DD (23:59:59 CT)] [--max N] [--first-order] [--note]`, `list`, `report [--since]` (excludes refunded orders, CT dates). Test-mode coupon Ue6Aw9Ij + codes TESTAFF1/TESTAFF2 exist (test account only). Tests: checkout 29, intake 188, order-handler-core 66. **Go-live order (after TJ sends codes):** `coupon --mode live --apply` → `code … --mode live --apply` per word → deploy order-handler + stripe-events-retry (capture) → push-patch-intake with STRIPE_PROMO_CODES=on → full-price live checkout check (the $2 test price can't take codes) or test-mode check.

- **2026-10-23 MORNING — FOR TJ TO REVIEW (built overnight 10-22, nothing live, nothing sent):** (1) **Study section** on /go/push-patch behind SHOW_PP_STUDY (website/src/lib/siteMode.ts `PP_STUDY_APPROVED = false`; preview build `PUBLIC_SHOW_PP_STUDY=1`): two stat cards (94% hs-CRP drop in 7 days with KPV + NAD+; mitochondrial efficiency up by day 15/30 with NAD+ 1300) + footnote (manufacturer's internal testing, study sizes, results vary, doses not stated / not a claim about a specific blend). Screenshots docs/launch/push-patch/study-section-preview-{desktop,mobile}.png. Go-live = flip to true + website/deploy.sh. (2) **PUSHPATCH copy** docs/launch/push-patch/pushpatch-promo-copy-2026-10-23.md: LinkedIn + Facebook × 2 angles, Oct 29/30/31 countdown posts, warm-list email, 30-s video script; all links utm_campaign=push-patch-pushpatch. OPEN: weekly dosing ("one patch a week, six weeks") is not stated in any manufacturer doc — confirm with Genesis. (3) **Segment exports (queue step 5) DONE:** `pnpm --filter @my4mlife/contact-backfill export` → ~/Downloads/my4mlife-exports-<date>/ (7 CSVs, never in repo; excludes suspected-bot, banned, +test/+smoke addresses). 2026-10-22 counts: 33 real contacts — 23 protégés, 2 Push Patch buyers, 0 consult leads / Captain's Table / opted-in (only test rows so far). Also 10-22: leftover worktree .claude/worktrees/exciting-archimedes-21ab49 REMOVED (clean, nothing unmerged); 2 old claude/* branches remain on origin (TJ to decide). Privacy Officer fill-ins + ops-agent approval emails explained to TJ; recommendation: confirm Privacy Officer (consider a mailing address instead of home), leave ops-agent off until weekly Zooms run. Queue 6 (UD calculator gate) on hold per TJ.

- **2026-10-23 NODE SECURITY UPDATE — DONE (Stripe email ref FTV37SYWJ, critical Node.js RCE advisory; patched 24.22.1 / 22.23.4).** Stripe activity reviewed (14 days, read-only): only our own orders/tests/codes + one $630.85 payout to the bank on file — no unknown charges or setting changes. TJ's Mac: Node 24.22.1 installed from nodejs.org (checksum verified) at ~/Library/pnpm/nodejs/24.22.1; ~/Library/pnpm/node + nodejs_current symlinks + ~/.zshrc PATH repointed (backup ~/.zshrc.bak-node-2026-10-23; 24.15.0 kept for rollback). AWS: all 29 deploy-script Lambdas + 7 CDK functions (AuthStack Define/Create/VerifyAuthChallenge, PostConfirmation, PostAuthentication; LeadCaptureStack SendAppLink, RequestOtp) moved nodejs20.x (EOL) → nodejs24.x (66016587); deploy scripts now set --runtime on update; esbuild targets node24. Zero functions left on nodejs20.x or older; runtime updates = Auto (AWS patches). Smokes: HTTP routes 400 on bad input, order-handler skip event OK, Push Patch checkout opens ($650, code box), decision 403 bad token, providers query OK, no init errors. charge-on-approval has 3 stale test assertions (Stripe `description` field) — unrelated, fix later. **NEXT: TJ rolls the Stripe live secret key** (Dashboard → Developers → API keys → Roll, old key expires in 1 h) → TJ updates Secrets Manager `all-stripe-keys` field `stripe-live-secret` himself (never paste the key in chat) → redeploy the Stripe lambdas (charge-on-approval, consent-sign, create-checkout-session, create-setup-intent, customer-portal-session, push-patch-intake, push-patch-decision, push-patch-decide-admin, order-handler, stripe-events-retry, refund-encounter-admin, refund-dispute-handler, subscription-handler) so warm containers drop the cached key → smoke checkout.

- **2026-10-27:** (1) Kyla's first KYLAM order verified end to end (2026-10-25: $5 Enhanced Glow, Orders promoCode KYLAM / discountUSD 645, approved in admin, signedByName Oscar Molina, Genesis order to orders@novobioalliance.com 2 min later). First KYLAM (coupon kiYRqP4X) is used up. **New one-use KYLAM** for a 2nd $5 order: coupon OCSfdKK9 $645 off any of the six $650 blends (Glutathione excluded), promo_1UVBq2BSbDAyoIVyy5815HOc; verified Wolverine → $5, Glutathione refused. TJ 10-27: 2nd order will be Enhanced Glow (verified → $5.00); Genesis order sender stays info@my4mlife.com (cc TJ). Form "Email for Payment Link" (payment_email, where Genesis sends Bill.com invoices) changed drtj@ → **info@my4mlife.com** (TJ 10-27; info@ delivers to TJ's Google inbox, verified via Genesis replies); SSM applied + both decision lambdas redeployed. (2) **Genesis order form practice name now "My4MLife"** (was MD Specialty Group): infra/scripts/genesis-practice-config.sh → --apply; push-patch-decision + decide-admin redeployed (config cache). Kyla's 10-25 Genesis form still said MD Specialty Group. Clinician stays Oscar Molina. **Stripe key roll still pending** (after Kyla's 2nd order).

- **2026-10-27 AGENT TEST ORDER (Christian Lehinger):** one-use code **CHRISTIAN200** (coupon ZarZw3R6, $200 off any of the 7 blends; promo_1UVCMiBSbDAyoIVy0y7a8P2L); verified Enhanced Glow → $450. Email SENT 15:33Z from Dr. TJ to christian@connectedmind.me (Mailgun id 20261027153300.fca58a1ca7bfe376): TJ recommends Enhanced Glow; his AI agent places the order through the normal page (safety Qs + health form + physician review — no direct payment link, by design); link utm_campaign=push-patch-agent-test&utm_content=christian. Watch for: his order (promoCode CHRISTIAN200), and his play-by-play feedback on agent friction → page improvements. **RESENT unchanged 2026-10-31 21:27Z** (Mailgun id 20261031212700.d60ebae0181d1e45) — no order yet; code still active, 0/1 used, no expiry. **AMENDED email sent 21:30Z** (Mailgun 20261031213053.5926d8e06cde87d2), subject 'AMENDED: $250 off — your agent's test order for the Push Patch': code OCT2026 ($250, ends tonight 11:59 p.m. CT, TJ chose deadline over extension), Enhanced Glow $400. CHRISTIAN200 left active (unused). **Christian confirmed by email 2026-10-31: he'll order with CHRISTIAN200 ($200, Enhanced Glow $450) — TJ: leave it as is.**

- **2026-10-27 SECURITY UPGRADE + FIXES — DEPLOYED.** Christian flagged active vulns. `pnpm audit --prod` 62 (1 critical Astro RCE, 27 high) → **0** (943326d9): Astro 6.3.7→7.4.2 (site identical: 116 pages/text/sitemap; live check OK), inbound-handler mailparser 3.12/nodemailer 10, clientportal in-range bumps, overrides zod ^4.6.7 / qs ~6.16.1 / source-map-js ^1.2.2; stale nested lockfiles removed. Deployed: website → clientportal → inbound-handler → 13 Stripe lambdas (payment path last); smokes OK, no init errors. Remaining dev-only advisories (vitest/graphql-codegen tooling) documented. Sweep: no secrets in repo; the only public function URLs (concierge-approve, consent-sign) reject bad tokens (403); **site has no security headers (HSTS/CSP/X-Frame) — follow-up: CloudFront response-headers policy.** Found + fixed: (a) **inbound-handler never worked** — SES Lambda event has no bucket; now INBOUND_BUCKET + mail/ + messageId (b66cb68e); retest OK (internal sender correctly skipped); only 1 email ever stored. (b) **Admin Patients list** paginated (listPatientRecordsAdminPage; scan Limit applied before filter) (19ee5177). (c) **Admin showed oldest encounter as latest** (alphabetical ids) → TJ's 10-27 $5 KYLAM Enhanced Glow order (sent-to-provider) looked 'declined' behind his 10-17 test; now newest-first (511caeca). TJ approved his order 10-27 16:21Z → Genesis order sent 16:21:27Z from info@ to orders@novobioalliance.com (cc TJ), first with practice My4MLife / payment email info@. (d) **Provider review inbox → drtj@my4mlife.com** (provider-handoff deploy.sh owns /my4mlife/provider/email; roster inbox too) (d85d1e18). Christian test: CHRISTIAN200 email sent. Stripe key roll still pending.

- **2026-10-28 STRIPE KEY ROLLED ~16:35Z.** New live secret ends **…HCM6** (saved by TJ via clipboard command; never in chat); verified HTTP 200 livemode; all 13 Stripe lambdas redeployed 16:38–16:42Z; smoke: function-created Push Patch checkout OK (code box), promo list OK, 0 auth errors. Old key …dmB4 EXPIRED by TJ — verified HTTP 401; new key 200; live checkout still works. Security follow-ups left: site security headers (CloudFront response-headers policy); dev-only tooling advisories (vitest 3/4, graphql-codegen); set iPhone as Stripe 2FA + new backup code. (Was: BLOCKED ON TJ LOGIN — Live secret in Secrets Manager `all-stripe-keys`.`stripe-live-secret` ends …dmB4 (sk_live). TJ cannot sign in to the My4MLife Stripe account (acct_1TYqjxBSbDAyoIVy, dashboard link https://dashboard.stripe.com/acct_1TYqjxBSbDAyoIVy/apikeys): passkey/2FA tied to an old Samsung Galaxy, codes not reaching his iPhone. Options given: old Galaxy, backup code, or Stripe recovery (support.stripe.com/contact/login, ID verification). When he's in: roll key (old expires 1 h) → he runs the clipboard command (pbpaste → put-secret-value, prints last 4 only; never paste key in chat) → redeploy Stripe lambdas (charge-on-approval, consent-sign, create-checkout-session, create-setup-intent, customer-portal-session, push-patch-intake, push-patch-decision, push-patch-decide-admin, order-handler, stripe-events-retry, refund-encounter-admin, refund-dispute-handler, subscription-handler) → smoke (pre-intake session create+expire; push-patch-promo.mjs list --mode live). TJ confirmed the key was never pasted anywhere else. After recovery: set iPhone as 2FA + save new backup code.

- **2026-10-28 STEVE COLLIER → DR. MOLINA (RPA Muse IV, clinic visit Oct 29).** New script `infra/scripts/provider-referral-summary.mjs <contactId> --purpose "..." [--to] [--dry-run]`: PatientRecords → Bedrock (Haiku 4.5, temp 0, facts-only prompt) narrative + verbatim source blocks (brief, plan, history, screening, demographics, encounter) → email-sender to drtj@my4mlife.com (TJ forwards to Molina's HIPAA inbox). Prints counts/status only — no PHI in the model context. Sent 00:10Z 10-29 (Mailgun 20261029001049.23fe8e5b50adcbf3). Steve's record has NO plan of action (plan=0) — summary says so; TJ to add his plan when forwarding. Steve signs HIPAA forms at the clinic (our e-sign link still unsigned).

- **2026-11-04 LOGBOOK v12 + APP ALIGNED (TJ: strength 2–3/wk, program 12 weeks, menopause HT = free care coordinator call).** Applied audit MUST-FIX on both (docs/audit/logbook-vs-app-2026-11-04.md): 142 Logbook edits (159pp, trim 7.5x9.25, spine 0.3581, cover 15.6081x9.5) + ~55 app edits (9–6, Dr. Berg zero sugar, Hormones factor, 'Sexual function' label replacing ED prompt, 0–5 re-score, 1 g/lb protein, Week 3 card, female-only trackers). S3 Logbook keys = v12; app + chat index deployed. **Held for TJ sign-off, NOT applied:** pregnancy/conception line, non-hormonal options + contraindications wording, fasted training during transition, ferritin rewording (restored original). Skipped: A16 member-set sex (GraphQL), L20 extras, L24 DEXA/mammogram; 'at 70' vs 'at 85' in sex.ts. Check new female trackers chart. **Logbook SUBMITTED on KDP 2026-11-05: 'The My4MLife Logbook: Month 1' by Dr. TJ Mundheim, id 224JXEPHDN0, ISBN 9798140055486, B&W 7.5x9.25, 159pp, print $3.70, $14.50 → royalty $5.00; in review.** AI answers: Texts some sections/minimal (Claude), Images None, Translations None. Cover fixed (title boxes, spine spacing, barcode patch). Next: book v26 (Zoom wording + corrected paperback back cover) then re-upload Kindle, B&W paperback, hardcover once each clears review.
- **2026-11-04 ZOOM RULE (TJ): no fixed day/time anywhere — 'scheduled based on demand; recording available if you can't attend.'** Applied: app (MissionControl, TodayView, renderer), reminder-dispatcher (time now from event.startsAt), Logbook _MASTER (19 lines, not yet re-rendered). **Open:** (1) recordings reach members only if an admin pastes Event.recordingUrl in EventsAdmin; nothing automatic, Events table empty → TJ to decide delivery; (2) lambdas/ops-agent/infra/deploy.sh:119 Monday job still schedules 'Wednesday 7:00 PM Eastern' recurring meeting; (3) docs/book/draft/_MASTER.md v25 (under review) still says Wednesday/7 PM at lines 2358, 3031, 2940, story 2726/2728/2734/2862/2864 → v26 pass. **Logbook vs app audit** docs/audit/logbook-vs-app-2026-11-04.md: 32 mismatches, 25 must-fix; NOT applied. Waiting on TJ: strength 2–3 vs 3–4/wk (rec 2–3), 12 weeks vs four months (rec 12), HRT prescriber availability. Logbook KDP listing held until fixes render (v12). Audit's Logbook edit L3 must be re-applied against new L616 wording; L4 already done. **Marla foreword** first pass: docs/book-uninsured-decade/foreword-draft-marla-2026-11-04.md + Desktop docx; EMAILED to marla@themfirm.com 2026-11-04 with UD draft v4 PDF + 'A Word About Marla' (TJ's transition, end of the docx); awaiting her edit; her call on the 'client' line; TJ to confirm 'attorney I'd send my family to' + 'thirty years' wording.
- **2026-11-04 KDP: BOOK v25 SUBMITTED (Claude via TJ's Chrome, TJ approved).** Two KDP listings exist: (A) 'by Dr. TJ Mundheim' paperback TEZSQJ95P92 B&W $16.99 ASIN B0HCXZQBKY → v25 interior + COVER, 320pp, print $4.84, royalty $5.35, 'Updates in review'; (B) 'by TJ Mundheim' A2R21RB73TG6UD Kindle $4.99 ASIN B0H7FJRHXC → v25 docx, royalty $3.45, 'Updates in review'; premium color paperback ASAFBM0FEAM $34 → UNPUBLISHED at TJ's direction (320pp print ~$21.80 made $34 below minimum; was v14); hardcover ASAFBM0FEAM $44 ASIN B0H75TYF1G still LIVE on old interior (~258pp; wrap never re-spun). KDP AI answers entered per TJ: Texts 'Some sections, minimal or no editing' (tool: Claude), Images None, Translations None; TJ told he may switch to 'Entire work' if more accurate. **Hardcover ASAFBM0FEAM (locked trim 8.25x11, premium color): v25 submitted 2026-11-04 at $64** (print $31.25, royalty $7.15; interior = 6x9 pages scaled onto 8.25x11, docs/book/Begin-with-the-End-in-Mind-v25-hardcover-8.25x11.pdf; cover docs/book/cover/full-cover-hardcover-8.25x11.pdf). **Site paperback links repointed to B0HCXZQBKY** (old B0H7742SDD unpublished). **TODO after review clears: re-upload B&W paperback cover (Desktop 'paperback-bw-COVER-v25') — the submitted one still says '5-minute' + '10-question' on the back; fixed in HTML.** Workbook→Logbook swept on visible text (order email, app factor, outreach; deliberately left: Randall Beasley's own Amazon title 'Companion Workbook' on /pillars/motivate). Open: author name split + Kindle not linked to $16.99 paperback (ask KDP to link / align to 'Dr. TJ'); Kindle 'Missing Table of Contents' note (docx has no navigable TOC). Review emails from KDP within 72h.
- **2026-11-02 APP: one-off Moves name themselves.** Bryan asked what the grid's 'The Move' row meant (Week 7 = 'Add one intensity day — hills or sprints', goal 1×). MOVES now carry gridLabel (Pantry purge, Intensity day, Sleep week, Name your face, Heat or cold, Book your labs, Retake assessment); MissionControl uses it. Tests in program.test.ts; app deployed; vitest 282 pass / same 7 known failures.
- **2026-11-02 BOOKS v25 + UD v4 — CAPTAIN'S TABLE IN PRINT (TJ: book = best converter to high-margin clients).** BWTEIM v25 (320pp): Ch19 '## For the Reader Who Wants It Done With You' (p.303–304) + back-matter 'Want it done with you?' (p.320) → my4mlife.com/coaching, by application, no price printed; assessment line 'about 7 minutes'; dead /science link → support@ on request. Spines B&W 0.721in / color 0.751in; Desktop KDP-UPLOAD v25 (v24 removed); S3 = v25 (2,163,618 bytes). UD draft v4 (86pp, Desktop): Ch13 '## If you would rather not run it alone' (p.76–77, endorses advisor, odds not promises) + Assessment page pointer (p.81); /science refs removed. CYS intentionally left without Captain's Table. Review PDFs: docs/book/review/v25-captains-table.pdf, docs/book-uninsured-decade/review/v4-captains-table.pdf. TJ reviewing this afternoon → then Kindle + paperback upload of v25 (hold v24).
- **▶▶ BLITZ DRAFT 2 (supersedes Draft 1, awaiting TJ re-approval 2026-11-01): docs/plan/20-day-revenue-blitz-draft2-2026-11-01.md — 10am–4pm daily incl. Saturdays.** Built from docs/audit/holes-audit-2026-11-01.md (36 holes; blockers: Draft-1 hours, physician-review stamping Molina's name from TJ's inbox, live retatrutide page — FIXED), docs/research/hormozi-applied-2026-11-01.md, docs/research/proven-playbooks-2026-11-01.md, docs/plan/dfw-brain-health-events-2026-11-01.md (53 events; Walk to End Alzheimer's FW = Sat Nov 7 Shops at Clearfork, volunteer form by Nov 3; Aging Mind 'Your Brain at Its Best' lunch Tue Nov 17 11:30). Key changes: Captain's Table = ~75% of Nov revenue; NEW Captain's Day $7,500 downsell (TJ to confirm); partners sign 12–15/activate 5 + endorsed list mailings + Patch Nights; Rule-of-100 → 50 touches/day on merged warm list; ranch LUNCH Sat Nov 14 11:30–2:30; live lunch Zoom Thu Nov 19 12:00; media capped. Unblock list Days 1–3: Molina (own-login review, GLP-1 TX yes/no, licenses), healthcare-regulatory attorney for partner agreement, Stripe Connect + ACH, Captain's Table agreement + $10K deposit (Claude drafts), decisions (Captain's Day, Klarna/Affirm mention, postal address, press name), Kindle v24. Overnight fixes deployed (c9c7efbb): Rx questionnaires redirect to /consult + out of sitemap, retatrutide removed, fake 800 number/hours/portal claims removed (/contact, privacy), /partners + kit wording + FTC fee disclosure.
- **▶ 20-DAY REVENUE BLITZ Nov 1–20 (TJ: bust the door down before Thanksgiving; PostHog deprioritized).** Plan: docs/plan/20-day-revenue-blitz-2026-11-01.md — targets by Nov 20: 2 Captain's Table seats ($100K), 25 partners (10 producing), 40 Push Patch orders, 15 GLP-1 consults, 3 media hits + 6 podcasts, 1,000 contacts. Daily rhythm 7:00 video → huddle (approvals) → walk-ins → phone hours → meetings → 4:30 scoreboard (Claude pulls from Stripe/partners/Contacts). Key dates: Nov 2 Dr. Molina GLP-1 decision; Nov 7 Walk to End Alzheimer's FW (verify); ~Nov 10 last day for Thanksgiving TV pitches; Nov 14 Randall ranch 'Mindset and the Medicine' dinner (Captain's Table close); Nov 17 Thanksgiving offer; Nov 29 Thanksgiving Brain Check Zoom. **Partner e-sign LIVE:** my4mlife-partner-sign (Function URL in SSM /my4mlife/partner-sign/url; table PartnerAgreements; mint link `node infra/scripts/partner-sign-link.mjs <CODE>`), verified sign E2E with TESTPARTNER (record deleted, code deactivated). Tracking: 90-day localStorage ref, Orders.partnerCode/partnerCommissionUSD, Contact.partnerCode first-wins + tag partner:<CODE> (order-handler + stripe-events-retry deployed). Scripts: statements --month [--send], connect-onboard <CODE>, payouts --month --pay [--apply] — **Stripe Connect NOT enabled yet (TJ Day 1)**. GAP: refill commissions promised 'while agreement in effect' but payouts count only code-bearing sessions — wire Orders.partnerCode from Contact.partnerCode when auto-refill is built; agreement says client offer applies to first order but codes are reusable (TJ/attorney decide). Partner kit + 72-row DFW list: docs/launch/partners/. Media list (104) docs/launch/media/media-targets-2026-10-31.md — do NOT use old docs/launch/podcast-pitches/podcast-pitch-batch-1.md.
- **2026-10-31 PUSH PATCH PARTNER PROGRAM — LIVE.** /partners ('Earn up to $150 per order. No inventory. No provider needed.'); application → email-sender formId partner-application (relay to drtj@ + Dr. TJ confirmation; Contact tag push-patch-partner; bot-block hp+t). Terms: partner picks clients $100 off/earns $100 (default) or $50 off/earns $150; we keep ~$102 (Glutathione) to ~$260 (Metabolic) incl. $35 ship + Stripe fee; TJ's 20% cost discount applies to every blend. Live coupons $50 LVUV9Bho / $100 hb0vxxCm. Partner link https://my4mlife.com/go/push-patch?ref=CODE → sessionStorage pp-ref → pre-intake `ref` → only codes with metadata.partner=true auto-apply (discounts[], allow_promotion_codes omitted). **To onboard a partner (after TJ approves):** `node infra/scripts/push-patch-promo.mjs partner <CODE> --name "<Business>" --email <e> --client-discount 100|50 --mode live --apply`. **Monthly payouts:** `... payouts --since YYYY-MM-DD --mode live` (excludes refunds). Verified: Stripe applies $100 to Enhanced Glow ($650→$550); deployed intake bundle has partnerRef; TESTPARTNER deactivated. Not browser-E2E'd through the health form (live site). Pending: partner kit + DFW spa list (agent). Channel map for Captain's Table (33 DFW rooms, first 10 moves): docs/plan/captains-table-channel-map-2026-10-31.md; warm-network CSV in ~/Downloads only.
- **2026-10-31 MASS-MARKET PIVOT — 'Lose the belly. Keep your mind.' (TJ: give them the magic pills, motivate later; Patton).** Plan: docs/plan/mass-market-full-court-press-2026-10-31.md. Diagnosis: 58 contacts total; Push Patch priced above manufacturer MSRP ($445–565 vs our $650–795); GLP-1 not buyable (coordinator mode); no before/afters. Ladder: $0 Brain Age quiz/CYS PDF/UD calculator → $2.99 CYS Kindle → GLP-1 $99 first month + $49/mo program + brand med direct from manufacturer (~$149 Wegovy pill TrumpRx) → $249 hormone visits → Push Patch at MSRP + pay-in-4. **Awaiting TJ decisions A (GLP-1 prescriber/states), B (Push Patch → MSRP + BNPL), C (homepage front door).** Day-1 builds queued: /go/lose-the-belly, Brain Age re-skin, content pack, PP vanity-first.
- **2026-10-31 BOOKS: Uninsured Decade draft v3 (84pp, gender-neutral per Marla) + Count Yourself Skinny v3 (81pp, publish-ready interior).** UD: 22 edits, new Ch1 section 'Who holds the pen', Cindy = the decider, age range removed, stats/locked rules untouched, Ch10 empty 'blank line' section filled; log docs/book-uninsured-decade/gender-pass-2026-10-31.md; README gender lock updated. CYS: 36 fixes (dead my4mlife.com/science links → printed Sources page; write-in pages rebuilt; tagline once in Ch13; protein-first sentence; women's FAQ; weeks 6–12 water row), color + B&W PDFs; book never mentions the iOS app. **CYS blockers for TJ:** no cover exists; price/ink/ISBN; keep-or-strike 4 added items; 2 science claims (weigh weekly vs daily; morning light 'half an hour faster'); chiropractor FAQ; approve KDP listing text — all in docs/book-cys/readiness-2026-10-31.md. Both PDFs on Desktop.
- **▶ NEXT SESSION FIRST (TJ 2026-10-31): CYS AirPods test, start to finish, walked live.** Guide draft: docs/launch/cys/airpods-test-guide-2026-11-01.md (bundle com.my4mlife.countyourselfskinny, iOS 17+, no team preset → Personal Team; HealthKit capability may block free-team signing → drop it from the test build if Xcode complains). ALSO walk TJ through **Apple Developer Program enrollment** ($99/yr) for the native app: decide Individual (fast, his name on the App Store) vs Organization (My4MLife entity name on the store; needs a D-U-N-S number, can take days) — TJ does the sign-up himself (Claude never creates accounts/enters credentials).
- **2026-10-30 BOOK v24 (319pp, was 315) — PUSH PATCH SECTION (TJ).** New Ch13 section '## Delivery Is Half the Prescription: The Push Patch' (~1,400 words: pill/injection/IV losses, area-under-the-curve, iontophoresis, NAD+ primer, manufacturer AUC data 276% vs daily 50 mg injections / 163% vs 500 mg weekly IV, MeScreen n=30 mitochondrial efficiency, KPV+NAD n=120 hs-CRP 82.8%/94%, honest caveat: manufacturer internal, not peer-reviewed; prescription via network physician; www.my4mlife.com) + Ch17 NAD+ paragraph. Sources: ~/Downloads 'GENESIS 2026 - PUSH PATCH CLINICIAN INTRO.pdf' (AUC slide) + 'Push Patch Study Results.pdf'. **Names 'Push Patch' in print = TJ-directed exception to the de-brand print policy.** Review PDF docs/book/review/v24-push-patch-section.pdf (pp. 216–220, 263). Outputs: v24 color + B&W PDFs, Kindle docx, paperback wraps re-spun (B&W spine 0.718in, color 0.749in); Desktop KDP-UPLOAD v24 (v23 removed); S3 begin-with-the-end-in-mind.pdf = v24 (2,154,398 bytes) → all welcome emails (audit-complete, protege-signup) now send v24. Hardcover wrap still NOT re-spun. Review found: UD = full Ch3; CYS = one-sentence pointer in Ch11 chew rule. TJ uploading Kindle + paperback v24.
- **2026-10-30 APP: CALENDAR NOW PACES THE PROGRAM (TJ).** Bryan (cohort beta, signup Mon 2026-09-21) was stuck on Week 3 for ~3 weeks: MissionControl/App capped the week at profile.weekUnlocked, which only rose when the member ticked 'I attended live or watched the recording' (last tick Oct 5; Events table is empty so the call card gives no prompt). Grid showed Oct 5–11 → looked frozen. Fix: new `memberWeek(createdAt, now)` in apps/clientportal/src/lib/program.ts (= calendar week from signup Monday, capped at 12; tests in program.test.ts); MissionControl + App.svelte use it; call tick is still recorded (weeklyZoomAttestedAt) but no longer writes/gates weekUnlocked. Bryan now on Week 6; his taps (97, incl. Oct 13 + Oct 28) intact. Deployed apps/clientportal; vitest 280 pass / 7 known pre-existing failures (client.test, nudge triggers, AuthGate).
- **2026-10-30 METABOLIC PUSH PATCH REPRICED $650 → $795 (TJ).** Cost is $280 (TJ discount; $350 list); Brian's order netted ~$80. New Stripe prices (lookup_key push-patch-nad-motsc-ghk transferred): live price_1UWKIDBSbDAyoIVyHsuS3k3W, test price_1UWKIABSbDAyoIVyCf2ZF03P; old $650 prices left unarchived but unreferenced. infra/scripts/stripe-push-patch-prices.mjs now reprices when the catalog amount differs (new price + transfer_lookup_key). OCT2026 still applies (TJ): Metabolic $795 → $545; banner + 'Every blend' line updated. Redeployed push-patch-intake, create-checkout-session (bundles verified to carry the new live price id), website. **Then NAD+ Restore $650 → $700** (live price_1UWKRVBSbDAyoIVykyehfkqV, test price_1UWKRSBSbDAyoIVypg1TPI0x; OCT2026 → $450). **Per-order cost = product + $35 shipping (we pay shipping on every order);** Metabolic/Restore product cost $280 (TJ discount). Other blends unchanged.
- **2026-10-30 ELECTROLYTE SWAP → DR. BERG (TJ).** Ultima Replenisher (B01IIGL894) replaced everywhere by **Dr. Berg Zero Sugar Hydration, Lemonade, 100 servings, ASIN B08G9QL29W** ($47.99, sold by Dr. Berg Products; ingredients: Ca lactate, Mg citrate, pink Himalayan salt (40 mg Na), K citrate 1,000 mg, trace mineral complex, citric acid, flavor, stevia leaf — passes no-weak-links under the stevia hydration exception). Changed: /stack (row + Week 1 cart ASIN), /weekly-picks, /solutions/morning-routine InterimPickCard, app TodayView strength note; front-door chat index rebuilt + redeployed (chat now recommends Dr. Berg). Copy says 'zero sugar' (not 'zero calories' — unverified). Logbook print stays de-branded. Deployed website, clientportal, front-door-chat; verified live.
- **2026-10-29 PUSH PATCH CONVERSION CHECK + OCT2026 BANNER.** Funnel since Oct 20 (real, tests excluded): 0 health forms started, 1 paid checkout (Kyla). People aren't clicking Buy (or aren't arriving) — server keeps no visit logs (CloudFront logging off on E3J19LI34BC2VR); only PostHog has visits (no API key in AWS; TJ to check us.posthog.com Web analytics → /go/push-patch by utm_source). Ideas given to TJ: ask 3 of the 9 why; reposition as "the prescribed version" vs research peptides; "Text Dr. TJ"/10-min call second CTA; 30-s testimonial videos (TJ, Kyla, Paul); B2B referral offer to clinics/med spas already selling injections. **OCT2026 banner LIVE at top of /go/push-patch** (b2439b9e): website/src/components/PromoBanner.astro, copy-code button, auto-hides after 2026-11-01T04:59:59Z (build-time + client-side). TJ rule change: public offers may show on /go/push-patch only. **Page v2 LIVE 2026-10-29 (8c929e49, PP_V2_APPROVED=true; TJ approved 817-995-3103 for Text Dr. TJ); verified live on mobile (no overflow, 7 Buy buttons, sms link, no console errors). Was:** hero 'The prescribed version.' + chips + 'Questions first? Text Dr. TJ' (sms:+18179953103, TODO-TJ-CONFIRM publishing the number) + 'Research peptides vs. the Push Patch' comparison; screenshots docs/launch/push-patch/v2-preview/. Go live = PP_V2_APPROVED=true + website/deploy.sh. 'In the box' line aligned 2026-10-30 to 'The manufacturer lab-tests every active ingredient' (TJ confirmed). PostHog: tracking live on the page (phc_ ingest key) but no read access — TJ to sign in in the browser pane or save a personal API key to SSM /my4mlife/posthog/personal-api-key (clipboard command given).

### Standing rules (non-negotiable)
main branch only, primary checkout, no worktrees · pnpm only · deploy ONLY via each package's infra/deploy.sh / website/deploy.sh · lambdas esbuild, modules < 100 lines · Bedrock only (never @anthropic-ai/sdk) · plans via /plan, TDD, delegate to subagents (haiku lookups, sonnet code, opus review) · never delete data (TJ runs infra/scripts/cleanup-test-accounts.sh; bryan@bryanshoemaker.com is a LIVE patient) · Dr. TJ = Doctor of Chiropractic, never "physician"; customer surfaces say "our network's licensed physicians" (never a group or doctor name) · Biome NS Rx ingredients never on customer surfaces (BPC-157 IS allowed for Push Patch) · buyer-facing name is "Push Patch" (never "Genesis Push Patch") · no Amazon/affiliate links in email bodies · no "men and women", no age ranges, no emoji in member UI · identity/dignity tagline on every My4MLife surface EXCEPT the Push Patch pages and Push Patch not-cleared/refund/reminder emails (the welcome email keeps it + a "brought to you by My4MLife" line) · every funnel captures contacts (memory feedback_capture_every_contact.md) · commit + push at every stopping point (trailer "Co-Authored-By: Claude <model> <noreply@anthropic.com>") and keep this block current.

### Queue (in order)
0. ~~**F&F sends**~~ — **DONE** (TJ 2026-10-19: everyone named so far has been sent — Elen 10-07, batch 2 ×8 + warm list ×42 on 10-13). Re-open only when TJ names new people (2026-11-14: Gmail connector checked working in session; no new names yet). Gmail connector now INSTALLED (2026-10-19, drtj@my4mlife.com) — lookups only. Pattern was: TJ names people → look each up in Gmail (the address he actually corresponds with; show options if ambiguous) → preview list with greetings → on "send", one email each (same copy and link as Elen's; the built payload pattern: html + text, link button "See the Push Patch blends →", utm_content=friends-family).
1. **Shared customer list (Contact table) — audit** every email entry point (assessment/audit-complete + protege-signup, cohort, all purchases via create-checkout-session + order-handler-core, /consult intake, contact/lead forms, /go/* pages, inbound-handler). Known gap: order-handler-core only sets lastPurchaseAt/LTV on Contact (no email/name/source/product). Contact: PK contactId; GSIs byEmail, byStripeCustomer, byLifecycle.
2. **Shared contact-upsert helper** (lambdas/_shared): email, name, phone, source, firstSeenAt, events/purchases, tags, LTV, marketingConsent {status, at, source}; additive only; NO PHI; resolveContactId for ids. Wire every path.
3. **Push Patch capture — DEPLOYED 2026-10-19 (TJ go in session).** Live: abandoned-intake nudge ON (push-patch-reminder ABANDONED_CART_ENABLED=true; copy APPROVED, docs/launch/push-patch/abandoned-cart-copy.md; one email per person, 60 min–7 days after the health form, skips payers); email-sender writes a 'lead' Contact for coaching-application / contact / referral / request-app-homepage (CONTACT_TABLE env); order-handler maps Stripe promo consent → Contact.marketingConsent. **Stripe promo checkbox ON 2026-10-19 ~16:50Z** (TJ accepted Stripe's promo terms; STRIPE_PROMO_CONSENT=on in push-patch-intake deploy.sh, deployed; preflight + live smoke pre-intake → session consent_collection.promotions='auto', status open, then expired). Was: Stripe rejects consent_collection.promotions until the promo terms are accepted at https://dashboard.stripe.com/settings/checkout. The first deploy broke live pre-intake checkout for ~1 min (only the smoke test hit it, 0 real customers) → now gated behind STRIPE_PROMO_CONSENT=on (d9eff034). **TJ to do:** accept the terms in Stripe → add `"STRIPE_PROMO_CONSENT":"on"` to the env JSON in lambdas/push-patch-intake/infra/deploy.sh → redeploy → smoke a pre-intake. Smokes: pre-intake checkout OK after fix; contact form → Contact lead form:contact; reminder sweep clean (all 0). **Test rows for TJ's cleanup:** drtj+ppsmoke1019@my4mlife.com (Contact lead + 2 pending-intake rows, ttl 30d; it WILL get one abandoned-cart nudge ~60–75 min after 16:15Z, a live end-to-end test of the email), drtj+formsmoke1019@my4mlife.com (Contact lead). Known YELLOW: nudge has no unsubscribe/postal address; the public form endpoint has no captcha.
4. **Backfill — APPLIED 2026-10-19 (TJ OK).** Re-ran dry run (unchanged: Stripe 7 → 1 new, Cognito 26 → 2 new, PatientRecords 11 → 4 new, 3 without a valid email) then `--apply`: 44 upserts, 0 errors; follow-up dry run 0 new. Existing rows got only additive changes (backfill:* source, empty names filled, paid Stripe buyers promoted to customer; no LTV). CLI: `pnpm --filter @my4mlife/contact-backfill backfill -- --dry-run` (re-runnable, idempotent).
5. ~~**Segment exports**~~ — **DONE** 2026-10-22 overnight (commit 8f7374b1; CSV, never committed).
6. ~~**Uninsured Decade calculator gate**~~ — **LIVE 2026-11-14** (see block at top; 3 copy questions still open) (/go/uninsured-decade): free inputs + headline, then first name + email unlock the full breakdown + emailed PDF report; optional "send a copy to my advisor"; Contact source "uninsured-decade-calculator".
6b. **Provider roster + signer selection:** provider list (name, credentials, review inbox, default); "Signing as" picker on the physician confirm page and admin Approve; the chosen provider fills BOTH the Genesis clinician field and the signature line.
7. **Gmail contact harvest (when TJ's Google Takeout downloads arrive in ~/Downloads):** parse locally (never upload), group warm / lukewarm / drop, names from Contacts then display names ("Hi there," fallback), TJ reviews; warm → mail-merge ~100/day from his Gmail; rest → My4MLife list with unsubscribe. Delete the export files afterward.
8. **Red-light/green-light review (opus)** of 1–6b, then deploy and smoke-test each entry point.

### Waiting on TJ
- First real (friends-and-family) orders → watch provider email, Approve, Genesis email, Bill.com invoice at drtj@my4mlife.com.
- Google Takeout exports (personal Gmail + drtj@essentialmanage.com; Mail + Contacts).
- Ops-agent request_approval has never sent (wrong function name) — fixing it starts real approval emails; needs TJ's OK.
- Marketing launch (LinkedIn first, then Facebook) after the first orders succeed; weekly UTM report by platform/angle.

## ⚡ 2026-10-01 — APPROVAL-QUEUE LINKS FIXED + SCANNER-SAFE (deployed)
- `lambdas/approval-queue`: approve/deny links pointed at `api.my4mlife.com`, which has **no DNS record** (and no API Gateway custom domain), so every link was dead. Base URL now comes from `APPROVAL_BASE_URL` set in `infra/deploy.sh`, defaulting to `https://v9svm8ds74.execute-api.us-east-2.amazonaws.com`.
- `/api/approve` used to act on GET, so Outlook Safe Links or a Gmail preview could have approved or denied on its own. Now: **GET = confirm page only; POST (form) = records the decision**, the same pattern as push-patch-decision. Also enforces the row's `expiresAt` (410), and a double-click race shows "Already decided" instead of a 500.
- Deployed via `infra/deploy.sh` (POST route created). Verified live with a throwaway row: 2× GET left it pending → POST denied it → repeat POST "Already denied" → bad token 400. Row deleted. **No email sent.**
- OPEN: (1) `GET`/`POST /api/approve` throttles (1 rps / 3 burst) were added to `infra/api-throttling.sh` in 21edde3c. They are **not applied yet** and go live when the Push Patch set deploys, because the script fails until the push-patch routes exist. (2) ops-agent `request_approval` invokes `my4mlife-approval-queue` (doesn't exist; the real one is `-dispatch`) with `{approvalId, action, reason}` (dispatch wants `summary`, `preview`). The error is swallowed, so **no approval email has ever been sent**. Fixing it turns on real emails to drtj@my4mlife.com, so it needs TJ's OK. Main session has raised it with TJ; don't fix until he says so. (3) Optional: `api.my4mlife.com` as an API GW custom domain (ACM + Route 53). Not done; needs TJ's OK.

## ⚡ 2026-10-02 — PUSH PATCH ASYNC VISIT: DEPLOYED (all 13 runbook steps) — awaiting TJ's two end-to-end tests
- Runbook: docs/launch/push-patch/deploy-runbook-2026-10-02.md (website deployed BEFORE checkout to avoid a Buy outage). Smoke checks all pass: safety check 400/403, wear 400, live session carries screen_* metadata (verified in Stripe), intake 400/402 + CORS, decision bad token 403, contact-form relay closed (400), refund resolver Admins-gated + not_found, reminder sweep scanned 0, rule ENABLED rate(15 minutes), 6 throttles applied, SSM /my4mlife/genesis/practice written (Oscar Molina / MD Specialty Group …), admin app redeployed (drtj@my4mlife.com is in Admins).
- New since 10-01: pre-payment safety check (knockouts: seizures, pacemaker/implanted device, pregnancy; placement notes; reusable per lane), decline = refund pending (10 business days) + admin Issue refund button + 7-business-day TJ reminder, Genesis order-form PDF auto-filled on approve (GENESIS_ORDER_EMAIL=drtj@my4mlife.com until TJ's test, then orders@novobioalliance.com), patient emails from support@my4mlife.com (forwards to drtj@my4mlife.com for now), shipping copy 1–3 + 3–5 business days.
- 2026-10-03: private $2 test link live (infra/scripts/push-patch-test-token.sh; expires 2026-10-06; REVOKE after tests). TJ's first test exposed: one-tap "None of these apply" let him skip reading → safety check now six explicit Yes/No (deployed); physician feedback → packet/provider email list all six answers, ship-to, no empty "{}" blocks, TEST ORDER banner (deployed).
- 2026-10-03: Test A APPROVED via physician link 11:10Z (welcome + Genesis PDF sent to drtj@my4mlife.com). TJ had first changed the status by hand in the admin app (bypasses emails) → test order reset; admin app now has a Push Patch panel (paid at checkout, Approve/Decline through the shared decision core in lambdas/_shared/push-patch-decision-core, no status menu/charge panel), resolver decidePushPatchAdmin + lambda my4mlife-push-patch-decide-admin. GENESIS_ORDER_EMAIL lives in BOTH push-patch-decision and push-patch-decide-admin deploy scripts.
- 2026-10-03 RESULT: BOTH END-TO-END TESTS PASSED. A: $2 → intake → physician Approve → welcome + one-page Genesis PDF (to drtj@my4mlife.com). B: $2 → decline (physician link) → admin Issue refund → Stripe refund once ($2) → record "refunded" → refund email. Bugs fixed along the way: refund finalize sent an unused ExpressionAttributeName (DynamoDB ValidationException) → fixed + guard test; safety check now 5 explicit numbered questions (v2; metal implant merged into the suitable-area knockout) with counter + jump-to-missing; modal scroll on iOS/short laptops; Genesis PDF = Push Patch page only; Push Patch pages say "Push Patch" (no "Genesis") and carry no identity/dignity tagline; Stripe Link kept. $2 test link REVOKED (verified: old link charges full price).
- OPEN: (1) TJ to confirm with Genesis that the one-page form (with billing + "Electronically signed — Oscar Molina" in the notes; red "internal use only" line printed on the template) works → then set GENESIS_ORDER_EMAIL=orders@novobioalliance.com in lambdas/push-patch-decision/infra/deploy.sh AND lambdas/push-patch-decide-admin/infra/deploy.sh and redeploy both. (2) Test A's $2 charge was not refunded (TJ's choice; refund in Stripe dashboard if wanted). (3) TJ: drop the identity/dignity tagline from Push Patch patient emails too? (4) Sunday 2026-10-04 evening: free marketing + ad copy (docs/plan/push-patch-marketing-2026-10-01.md).
- (superseded) NEXT: TJ test A (approve) + test B (decline → admin refund) per runbook §3–4; then switch GENESIS_ORDER_EMAIL to orders@novobioalliance.com in lambdas/push-patch-decision/infra/deploy.sh and redeploy. Sunday 2026-10-04 evening: free marketing + ad copy session.

## (history) 2026-10-01 — PUSH PATCH ASYNC VISIT: BUILT
- Flow: pay (one tap) → /go/push-patch/thank-you = 2-min intake → POST /api/push-patch-intake (lambdas/push-patch-intake) → clinical packet + provider email to SSM /my4mlife/provider/email with signed Approve/Decline links → /api/push-patch-decision (GET confirm page, POST acts; scanner-safe) → approve = encounter script-written + welcome email + order email to PUSH_PATCH_FULFILLMENT_EMAIL; decline = claim declined → Stripe refund. Reminders: lambdas/push-patch-reminder every 15 min (30 min + 24 h) until intakeSubmittedAt. Order-handler now writes PUSH_PATCH_PENDING# marker instead of emailing the order at payment.
- Tests: intake 64, decision 27, reminder 9, order-handler-core 21, checkout 21 — all green. Opus review done; fixes committed (8df242bb). Plan: docs/plan/push-patch-async-visit-2026-10-01.md. Copy for TJ: docs/launch/push-patch/async-visit-copy.md.
- 2026-10-02 additions: intake confirms/corrects ship-to (GET /api/push-patch-intake prefill; encounter.shipTo); approve path fills Genesis's order-form PDF (lambdas/push-patch-decision/assets/genesis-order-form-2026.pdf) and emails it with "encrypt" in the subject to GENESIS_ORDER_EMAIL (deploy.sh = drtj@my4mlife.com for TJ's first test; then orders@novobioalliance.com); email-sender gained attachments. Practice constants live in SSM /my4mlife/genesis/practice (JSON: clinician, practice, practice_phone, payment_email, billing, placer, placer_phone, salesrep, physician_signature?, microneedling_per_order?) — NOT created yet; until it exists every approved order goes to TJ only as "[ACTION NEEDED]". Shipping copy: prepared 1–3 business days + ground 3–5.
- DEPLOY AS A SET, in order: email-sender, push-patch-intake, push-patch-decision, push-patch-reminder, order-handler + stripe-events-retry, then infra/api-throttling.sh, then website. DO NOT deploy order-handler alone (orders would stop emailing at payment before the approval path exists).
- Open: TJ copy calls ([TJ CONFIRM]s: shipping time, sender address, screening-yes routing, pregnancy question, refund timing, consent wording); provider subject includes initial+last name (TJ call); Genesis order address; dead module order-handler-core/src/push-patch-notify.ts; approval-queue links use non-resolving api.my4mlife.com (separate task).

## ⚡ 2026-10-01 — GENESIS PUSH PATCH: LIVE (direct-buy, no visit)
- **Live:** https://my4mlife.com/go/push-patch (standalone look, "Stop sticking yourself.", 276% NAD+ hero badge, 7 blends each with its own Buy button) → Stripe Checkout → /go/push-patch/thank-you. Also in the main site Services menu. Plan: docs/plan/push-patch-2026-09-30.md; copy: docs/launch/push-patch/lp-copy.md.
- **TJ decisions:** $650 (six NAD+ blends) / $550 (Glutathione Glow); 12-hour only; no clinician step; all sales final; no shipping details on the page; our own headline. Zero-friction buy is the overriding requirement.
- **Stripe:** 7 products × live/test created by infra/scripts/stripe-push-patch-prices.mjs (idempotent; lookup_key = skuId); IDs in lambdas/create-checkout-session/src/push-patch-prices.json. Checkout route is POST /api/create-checkout-session {skuId}; wear defaults to 12h, 14h rejected; no phone field; US shipping.
- **Fulfillment:** order-handler emails PUSH_PATCH_FULFILLMENT_EMAIL (now drtj@my4mlife.com; set in lambdas/order-handler/infra/deploy.sh and lambdas/stripe-events-retry/infra/deploy.sh) with blend, wear, ship-to, order id. Switch to Genesis's address when they drop-ship, then redeploy both.
- **Chat:** BPC-157/glutamine/aloe now blocked only alongside Biome NS Rx / Gut-Brain Rx. Patch page is not in the chat corpus yet.
- **Verified 2026-10-01:** clicking a Buy button on the live page opens Stripe with "Push Patch — Wolverine (6-week set) $650"; Glutathione session read back from Stripe = $550, correct URLs/metadata; wear 14h → 400.
- **Model corrected 2026-10-01 (TJ):** Genesis = lab/pharmacy (clinician-only, no public prices, no promotion); My4MLife markets + charges at checkout (no approval gate); Genesis drop-ships to the patient from day one (order address still needed — TJ pulling Genesis's order form so checkout captures every field they need); auto-ship every 6 weeks after the first order (to build). Names: Enhanced Glow, Glutathione Radiance. Cookie banner removed sitewide. LP now has IFU setup steps + "Who should not use" line. Genesis site research: docs/launch/push-patch/genesis-site-research-2026-10-01.md.
- **Marketing:** zero-dollar rollout plan written (docs/plan/push-patch-marketing-2026-10-01.md): Gate 0 checklist, ranked channels, platform-risk rules, UTM/vanity links, 14-day calendar, ready-to-post Day-1 assets, 7 yes/no decisions for TJ. Nothing posted or sent.
- **Fulfillment roadmap (proposed to TJ, not built):** admin "mark shipped + tracking" button → buyer shipped email; later switch PUSH_PATCH_FULFILLMENT_EMAIL to Genesis (cc TJ); tracking back from Genesis; week-5 reorder email.
- **OPEN:** TJ real-card test purchase + refund to confirm the fulfillment email; prep/application steps on the page ("Prepare the pad" is still generic); Artlist "applying at home" photo; zero-dollar marketing rollout plan (docs/plan/push-patch-marketing-2026-10-01.md).

## ⚡ 2026-09-30 — BIOME NS ULTRA "IN DEVELOPMENT" SWEEP (DEPLOYED 2026-10-01 with the Push Patch launch)
- 17 pages reworded so Ultra reads as in development and points to /solutions/gut for the interim gut kit: blog/eliminate-the-insulting-behavior-{gut,weight,environment}, blog/what-to-expect-first-month-glp1 (incl. FAQ JSON-LD), blog/semaglutide-vs-tirzepatide, pillars/mitigate, solutions/{allergies,weight,dental,pain-chronic,substance-use}, about, protocols, biomeaxisforge, fast-start, go/gut-repair.
- **/go/gut-repair had live Stripe "Order now $149 / Subscribe $129/mo" buttons for Ultra.** Replaced with an interim-gut-kit card linking /solutions/gut; checkout script removed (restore from git when Ultra ships). lambdas/create-checkout-session still accepts biome-ns-ultra SKUs — nothing on the site calls it now.
- Also removed two Rx-ingredient mentions (BPC-157 on solutions/allergies + solutions/weight).
- Left as-is (name only, or TJ's call): terms.astro supplement-line list, protocols meta title/description, /cart SKU data (already available:false), unused data/audit-solutions.ts.
- DEPLOYED 2026-10-01 (shipped with the Push Patch site deploy, because the live /go/gut-repair was still selling Ultra via Stripe). Chat re-indexed + deployed; golden 44/44. TJ to skim the 17-page before/after list when convenient.

## ⚡ 2026-09-29 — AI FRONT DOOR LAUNCHED + INTERIM GUT KIT (deployed)
- **Ask Dr. TJ's AI: LAUNCHED (TJ approved).** Live on my4mlife.com on the full index (1,667 chunks). Golden set 44/44 on two consecutive runs. TJ approved the 10 flagged FAQ answers (FAQ #18 reworded: $249 covers basic labs; extra labs may cost more) and red-penned 20 live answers: keep the "different door" line for already-diagnosed visitors. Review sheet: docs/plan/ai-front-door-tj-review-2026-09-29.md.
- **Chat safety layers added today:** fixed facts (4Ms, MindSpan Score, 7-minute assessment, "NBCE-certified since 1994"); guard labels price / age / ultra / board-certified; up to two corrective rewrites with accumulated notes; deterministic exits (src/route.ts; "where do I start" and credential questions → /assessment). Re-index after any FAQ/site change: `pnpm run build-index` (reuses vectors, seconds), then lambdas/front-door-chat/infra/deploy.sh (now waits for any in-flight Lambda update).
- **Interim gut kit (TJ, 2026-09-29): Biome NS Ultra is NOT in inventory.** OTC gut step = two Ancient Nutrition products ordered together: Bone Broth Collagen Pure B01JZP1NXI + Multi Collagen Gut Restore capsules B08572GG7L (both pass no-weak-links). Replaced Gut Restore tub B07D41J92B on /solutions/gut (new OtcRxTopOptions `otcKit` prop, one order button per product) and the /stack Week 1 row + cart. The chat now says Ultra is in development and hard-blocks any "Ultra available" claim.
- **DONE 2026-09-30 (see above):** ~15 other pages still described Biome NS Ultra as current (blog/eliminate-the-insulting-behavior-*, pillars/mitigate, fast-start, solutions/allergies|weight|dental|pain-chronic|substance-use, about, protocols, biomeaxisforge, blog/what-to-expect-first-month-glp1, blog/semaglutide-vs-tirzepatide) — needs a sweep to "in development; start with the gut kit".
- Bryan: TJ CONFIRMED script-written is intentional; Confirm charge $125 when the pharmacy order is placed.

## ⚡ 2026-09-28 — PROVIDER HAND-OFF — LIVE

"Send to provider" is real. It no longer just flips the encounter state: it
enforces the consent gate, generates the clinical packet, emails the provider
inbox, stamps the encounter and writes an audit row.

- **Mutation:** `sendToProviderAdmin(contactId: ID!, encounterId: ID!): ProviderHandoffResultAdmin!`
  (`ok`, `sentTo`, `packetUrl`, `error`), Admins group only, direct Lambda data
  source `ProviderHandoffDS` → `my4mlife-provider-handoff`, resolver
  `infra/clientportal/cdk/resolvers/sendToProviderAdmin.js` (mirrors
  `sendConsentRequestAdmin.js`; validated with `aws appsync evaluate-code`).
- **New Lambda `lambdas/provider-handoff`** — `config.ts` (SSM, 5-min cache) /
  `packet.ts` / `mail.ts` / `store.ts` / `handler.ts`, 19 unit tests green with
  DDB, Lambda and SSM mocked. Deploy: `lambdas/provider-handoff/infra/deploy.sh`.
- **Provider inbox = SSM `/my4mlife/provider/email` = `drtj@mdspecialtygroup.com`.**
  The deploy script OWNS that value (`aws ssm put-parameter --overwrite`) — that
  is the IaC path; never edit it in the console. To change the provider, edit
  `PROVIDER_EMAIL` in the deploy script and re-run it (or export `PROVIDER_EMAIL`).
- **The packet renderer is NOT duplicated.** provider-handoff invokes
  `my4mlife-export-clinical-packet` with its AppSync event shape and uses the
  presigned URL it returns, so the provider reads exactly what the coordinator's
  "Export clinical packet" button produces. `packetKey` mirrors that function's
  S3 layout: `clinical-packets/<contactId>/<encounterId>.html`, 7-day link.
- **Provider email** — subject `[Provider review] <First Last> — <laneLabel>`,
  CC `drtj@my4mlife.com`, Dr. TJ voice, no clinical detail in the body (name +
  lane label only; never a formula or active-ingredient name — there is a unit
  test asserting that). Body: who, the lane, "Asynchronous review requested.",
  the packet link with "the link expires in 7 days", then "Reply to this email
  with approved / declined / needs info; the coordinator will handle the patient
  and the charge." No identity/dignity tagline on provider mail.
- **email-sender** gained an optional `cc` on the `info` kind (a Mailgun form
  field). Everything else about it is unchanged.
- **Encounter stamps:** `state = 'sent-to-provider'`, `providerSentTo`,
  `providerSentAt`, `packetKey` (SET-only Update — other attributes survive).
  Audit row `provider.sent` with `sentTo`, `packetKey` and `resend`, append-only.
  All three fields are on `EncounterAdmin` and returned by `getPatientRecordAdmin`.
- **Consent gate, twice.** `updateEncounterStateAdmin`'s pipeline gate is
  untouched; provider-handoff independently re-checks `consent-npp-v1` +
  `consent-phi-auth-v1` on the record and refuses with
  "Consent required: NPP + Patient Authorization not signed".
- **Admin UI** (`PatientsAdmin.svelte`): the "Send to provider" advance button
  now calls the mutation instead of the bare state flip (every other transition
  is unchanged, still disabled until both signatures are green). Once sent:
  "Sent to <email> on <date>", a "Packet link" for the fresh presigned URL, and
  **"Re-send to provider"** — regenerates the packet, emails again, appends
  another audit row.
- **E2E (synthetic only):** `drtj+handofftest@my4mlife.com`,
  contactId `575ee90c-5f53-5698-aa85-20fcbe41af6f`, encounter
  `d34e2632-297e-4bb1-8218-6911c3339962`. Created via the intake endpoint with
  both consents; lane stamped Biome NS Rx. Direct `aws lambda invoke` →
  `ok:true, sentTo drtj@mdspecialtygroup.com` + packet URL; encounter stamped
  `sent-to-provider` / providerSentTo / providerSentAt / packetKey; audit rows
  `provider.sent` resend=false then resend=true on the second call; email-sender
  logs clean. Consent gate verified live by removing the consents and re-running
  (refused), then restoring them. Bryan (73c97bdd-…) and drtj@my4mlife.com were
  never touched.
- **TJ to clean:** `drtj+handofftest@my4mlife.com` — added as **slot 6** of
  `infra/scripts/cleanup-test-accounts.sh`. Post-incident rules honoured: its
  contactId is DERIVED at run time via uuidv5 (never hardcoded) and Cognito is
  resolved by an email lookup, not a hardcoded sub. Slots 1–5 untouched.
  Dry-run verified: 7 PatientRecords items, 0 Contact / Users / Cognito /
  Conversations. Run
  `infra/scripts/cleanup-test-accounts.sh --execute --only drtj+handofftest@my4mlife.com`.
- **Left open:** the provider's reply is still read by a human — there is no
  inbound parse that advances the encounter to `script-written` automatically.

## ⚡ 2026-09-24 — MEALS MONTH 1 PAGES LIVE (deployed)
- **Live:** `/meals` (index: the rule, Break the fast, links to all four weeks) + `/meals/week-1` … `/meals/week-4`.
- **Single source of truth:** `website/src/data/meals.ts` — 12 recipes (title, hook, hands-on, protein, net carbs, ingredients, ≤8-step method), the 3 first-meal rotations (A/B/C), the fasting default, and BUY_LINKS. Edit recipes there only; one template `website/src/pages/meals/[week].astro` renders all four weeks.
- **Plan name is "high-protein, low-carb."** "Keto" appears ONLY as the per-recipe *Keto-compatible* mark. No seed oils/sugar/flour in any recipe; no alcohol anywhere (tea on the table).
- **Video buttons:** `video?: string` per recipe. None set yet → NO video button renders (no "coming soon"). Add the YouTube URL to the recipe in meals.ts and the button appears; PostHog `meals_video_<slug>` already wired.
- **Buy row (3 buttons per recipe):** Meat → ButcherBox `https://www.butcherbox.com/` and Pantry → Thrive Market `https://thrivemarket.com/` are PLACEHOLDERS marked `data-affiliate="pending"` — swap in the Impact.com tracking links when TJ's accounts exist. Everything else → `/weekly-picks` (our own hosted pantry page; no Amazon search links on meals pages).
- **PostHog:** `meals_buy_butcherbox` / `meals_buy_thrive` / `meals_buy_amazon`, `meals_video_<slug>`.
- **Nav:** "Meals" added to Footer → Explore (next to Your Stack); `/stack` carries a one-line link to `/meals`.
- **Verified:** `pnpm build` clean (102 pages), deployed via website/deploy.sh, `/meals` + `/meals/week-1` + `/meals/week-4` return 200 and contain "Break the fast"; 375px mobile scrollWidth === innerWidth === 375, no horizontal overflow.
- **Open:** ButcherBox + Thrive affiliate links; 12 cooking videos (Keto Cattle Baron); macros are estimates until the actual cuts are known.

## ⚡ 2026-09-24 — YOUR STACK PAGE (/stack) + D3 BRIDGE (deployed)

The page the welcome + plan emails point at is live: **https://my4mlife.com/stack** — the map from the Logbook's generic protocol rows to the exact Amazon product, one click each.

- **New page `website/src/pages/stack.astro`** (public, no login, BaseLayout, title "Your Stack"). Row names and order are copied verbatim from the Week 1 Daily Stack Card in `docs/cohort-workbook/draft/_MASTER.md` §3.2, so a reader holding the printed card finds every line in the same order. Seven Week 1 rows (gut-barrier probiotic / D3 + K2 / creatine / electrolytes / omega-3 + ubiquinol / sleep-support / magnesium L-threonate), eight products. "Added in Week 3" is a collapsed `<details>` with Thorne Methyl-Guard Plus and a line saying Week 2 adds nothing new.
- **One-click cart:** big primary button → `https://www.amazon.com/gp/aws/cart/add.html?AssociateTag=my4lifeamz-20&ASIN.1..8` with all eight Week 1 ASINs, `rel="nofollow sponsored noopener"`. Cost line is labelled an estimate (~$300, most bottles run 2–3 months).
- **ASINs (10, gut row swapped 2026-09-29):** B01JZP1NXI, B08572GG7L, B07NXW4GW7, B07978VPPH, B01IIGL894, B06XPPP4M2, B00743BYPQ, B0015SXPI0, B006P536E6 (Week 1) + B00O5AHC4S (Week 3). All verified present on the live page.
- **PostHog:** `stack_cart_all` on the cart button, `stack_item_<slug>` on each product link (women.astro/men.astro pattern).
- **D3 bridge:** Sports Research Vitamin D3 + K2 (B07NXW4GW7, bridges to ArmorVita) added as an `InterimPickCard` on `website/src/pages/pillars/mitigate.astro` (new section before App Delivery) and on `website/src/pages/solutions/nutritional-supplements.astro` **above** the omega section. Copy states 5,000 IU D3 + 100 mcg K2 as MK-7 in coconut oil, nothing else; boron and astaxanthin join when ArmorVita ships.
- **Links in:** "Your Stack" added to the Footer Explore column; "See the whole Week 1 stack on one page →" at the bottom of /solutions/nutritional-supplements and under the mitigate D3 card.
- **Verified:** `pnpm build` clean (97 pages), deployed via `website/deploy.sh`, curl 200 on /stack with all 9 ASINs + cart URL, screenshots at desktop and 375px, `scrollWidth === innerWidth` at both.

## ⚡ 2026-09-24 — STACK + MEALS LINKS IN WELCOME + PLAN EMAILS (deployed)

Both transactional emails now point at the two hosted pages `https://my4mlife.com/stack` and `https://my4mlife.com/meals/week-1` (stack built in parallel in website/; meals page also being built in parallel in website/ — `website/src/data/meals.ts` + `website/src/pages/meals/` untouched by this change, not our lambda work). **HARD RULE reaffirmed in code comments and tests: no Amazon link, tagged or untagged, may ever appear in an email body (Amazon Associates ToS).** The tagged links live only on /stack; meals links only point at the hosted /meals page, never Amazon.

- **lambdas/audit-complete** — `src/stackCard.ts` exports `STACK_URL` + new `MEALS_URL` (`/meals/week-1?utm_source=welcome`); `buildStackCard()` now renders one card with two buttons — "See Your Stack →" and a new "See Your Meals →" under heading "Your meals for the month". `handler.ts` untouched (still just calls `buildStackCard()`, 0 lines changed). Tests extended to assert the meals link is present and `amazon.com` still appears nowhere in the email HTML. 28 tests green. Deployed via `lambdas/audit-complete/infra/deploy.sh` (LastModified 2026-09-24T22:59:07Z).
- **lambdas/plan-of-action** — `src/render.ts` exports new `MEALS_URL` (`/meals/week-1?utm_source=plan`); the automatic closing block heading changed to "Your stack and your meals, one click" with two links (stack + meals), still above the DISCLAIMER. `src/prompt.ts` adds `ALLOWED_PATH_PREFIXES = ['/meals']`; `validateLinks()` in `render.ts` now accepts an exact `ALLOWED_PATHS` match **or** anything under an `ALLOWED_PATH_PREFIXES` entry (e.g. `/meals/week-2`, `/meals/week-3`, ...) so per-week links validate without enumerating every week. 3 new tests (12 total green, including a rejection test for a lookalike path like `/mealsomething`). Deployed via `lambdas/plan-of-action/infra/deploy.sh` (LastModified 2026-09-24T22:59:20Z).
- No emails sent, no users created, no DynamoDB writes during this change.

### 2026-09-24 (earlier) — STACK LINK IN WELCOME + PLAN EMAILS (deployed)

Both transactional emails now point at the single hosted product page `https://my4mlife.com/stack` (being built in parallel in website/). **HARD RULE reaffirmed in code comments and tests: no Amazon link, tagged or untagged, may ever appear in an email body (Amazon Associates ToS).** The tagged links live only on /stack.

- **lambdas/audit-complete** — new module `src/stackCard.ts` (14 lines) exports `STACK_URL` + `buildStackCard()`; `src/handler.ts` imports it and renders the card as the fifth card, after the app card (handler 514 → 516 lines). Card: eyebrow "Your Week 1 Stack" / title "Every product on one page" / button "See Your Stack →" → `/stack?utm_source=welcome`. Tests assert the link is present and that `amazon.com` appears nowhere in the email HTML. 28 tests green. Deployed via `lambdas/audit-complete/infra/deploy.sh` (LastModified 2026-09-24T12:46:16Z).
- **lambdas/plan-of-action** — `src/render.ts` (77 → 88 lines) exports `STACK_URL` (`/stack?utm_source=plan`) and appends a standard closing block — heading "Your stack, one click" + one sentence + the link — to **every** plan, html and text, **above** the DISCLAIMER (TJ chose automatic, not optional; disclaimer untouched). `/stack` added to `ALLOWED_PATHS` in `src/prompt.ts` so the drafting model may also cite it inside a plan and `validateLinks()` accepts it. 2 new tests (9 total green). Deployed via `lambdas/plan-of-action/infra/deploy.sh` (LastModified 2026-09-24T12:46:31Z).
- No emails sent, no users created, no DynamoDB writes during this change.

## ⚡ 2026-09-23 — ELECTROLYTE PROTOCOL: APP + LOGBOOK v10

New protocol (TJ approved 2026-09-23): electrolytes are a **named part of the stack**, used around the fasted strength workout. Training days: half a scoop with 5 g creatine in 16 oz of water before the fasted lift, the other half after — it also blunts appetite if you want to push the fast further into the day. Non-training days: creatine with breakfast as before.

- **Product (SUPERSEDED 2026-10-30 → Dr. Berg Zero Sugar Hydration Lemonade 100-serving, B08G9QL29W):** was Ultima Replenisher (Grape, 90-serving canister, ASIN B01IIGL894) — zero calories, zero sugar, 55 mg sodium, potassium + magnesium citrates, stevia leaf (**stevia is an approved exception for flavored hydration only**). **Never claim sea-salt sourcing; LMNT is out and must not be mentioned.**
- **App (apps/clientportal, deployed):** `src/lib/renderer.ts` — new `stackElectrolyteNote()` appended inside `renderSupplementsPanel()`, so the electrolyte line prints under the Month 1 Supplement Stack on **both** the Week 3 and Regen tabs (product named — the app keeps live names). `src/lib/components/TodayView.svelte` — the strength-session "Form" expander now carries the training-day split. Tests 220 pass / 7 fail (the known baseline: client.test.ts, AuthGate.test.ts, nudge/triggers.test.ts). Built + deployed via `apps/clientportal/deploy.sh`.
- **Logbook v10 (155pp → 156pp):** `docs/cohort-workbook/The-Logbook-Month-1-v10.pdf` (2,074,346 bytes). Six edits in `draft/_MASTER.md`: stack-table creatine row + new electrolyte row, the 7 daily checklists, the weekly grid row, the §4.2 pre-workout note, the Creatine reference section's "What it pairs with", and a "until the blend ships" sentence on the pre-workout-blend section. **De-branded print rule honoured** — printed as "electrolyte powder (zero-calorie, low-sodium; see my4mlife.com for the one we use)", zero brand names. Identity/dignity tagline unchanged (9×). Audit: `docs/audit/logbook-v10-electrolytes-2026-09-23.md`.
- **S3 refresh rule honoured:** both keys re-uploaded and verified via `head-object` — `the-logbook-month1.pdf` and `cohort-workbook-month1.pdf` each **2,067,989 → 2,074,346 bytes**.
- **App shop-stack CTA (2026-09-24):** `src/lib/renderer.ts` — new `shopStackButton()` links to `https://my4mlife.com/stack?utm_source=app` (new tab, PostHog `app_shop_stack` if `window.posthog` present); rendered at the top of `renderSupplementsPanel()` (Week 3 + Regen tabs) and in Week 1's Mitigate section. Tests extended in `renderer.sex.test.ts`. Built + deployed via `apps/clientportal/deploy.sh`.
- Stack-table page (p.26) inspected as an image: the table still fits on one page.

## ⚡ 2026-09-22 — APP BRANCHES ON SEX + WEEK 3 WOMEN'S BLOCK (deployed)

§5 of docs/plan/all-genders-midlife-reframe-2026-09-22.md, built on the `sex` field captured earlier the same day. apps/clientportal only.

- **Helper:** `apps/clientportal/src/lib/sex.ts` — `who(sex)` returns one copy pack (labels, placeholders, closing line, commitment sentence, stack note, and which Week 3 tracks to show). `normalizeSex()` accepts only `'female' | 'male'`; anything else is unknown and gets the paired copy that shipped before this change. `readCachedSex()/cacheSex()` keep the last value in localStorage `my4m-sex-v1` so the first render (before the profile lands) is already right.
- **Wiring:** `sex` added to `PROFILE_FIELDS` in `src/lib/api/operations.ts` (+ `UserProfile.sex` in generated.ts). App.svelte sets `userSex` from the profile and passes it on `RenderContext.sex`; `renderW3/renderW4/renderRegen` take it as a param. No PHI logged — the value is never put in the `[profile] loaded` diag.
- **Branched copy:** Week 1 "why" label, accountability placeholder, identity statement label+placeholder; Week 3 identity-evolve; Week 4 closing line, present-tense hint, identity placeholder, graduation commitment sentence, MOTIVATE reflection question.
- **Week 3 hormones (new, equal weight):** `renderW3Hormones()` — the ED canary (men) and the perimenopause canary (women), each with a ten-marker 0–10 honesty self-rating, a running total out of 100, her/his lab lane, and the same single decision (engage the Rx consult lane, or stay OTC and reassess in 90 days) with a booking link. Unknown sex shows BOTH tracks, as the printed Logbook does. Voice taken from docs/cohort-workbook/draft/_MASTER.md Week 3 (read only, not edited).
- **Storage keys added** (all inside `weekReflections`, so they persist and sync through the existing portalField → saveWorkbook path; no schema change): `w3_ed_m1..m10`, `w3_ed_lab_{total_t,free_t,shbg,e2,dheas,bp,lipids,a1c}`, `w3_ed_decision`, `w3_ed_decision_note`; `w3_peri_m1..m10`, `w3_peri_lab_{e2,progesterone,fsh,total_t,free_t,shbg,tsh,cortisol,dheas,bp,lipids,a1c}`, `w3_peri_decision`, `w3_peri_decision_note`.
- **Stack reference:** the Month 1 supplement panel (Week 3 + Regen tabs) now carries a sex-matched hormone note — labs first, physician-led; the women's line names estradiol/progesterone/testosterone in women.
- **Deleted** `apps/clientportal/src/app.js.legacy` (nothing imported it; tsconfig exclude + README updated).
- **Tests:** `src/lib/sex.test.ts` (6) + `src/lib/renderer.sex.test.ts` (12), all green. Full suite 220 pass / 7 fail — the 7 are the known pre-existing failures in client.test.ts, AuthGate.test.ts, nudge/triggers.test.ts.
- **Deployed** via apps/clientportal/deploy.sh (CloudFront E2RJ7NRPD4MN2X invalidated).
- **Left open:** existing profiles still have no `sex`, so anyone who signed up before 2026-09-22 sees the paired copy and both Week 3 tracks — there is no in-app way to set it yet (only /assessment and /consult write it). MissionControl/TodayView copy is ungendered and was left alone.

## ⚡ 2026-09-22 — SEX CAPTURED ON PROFILE (deployed)

First item of docs/plan/all-genders-midlife-reframe-2026-09-22.md §8 — everything that branches on sex depends on this. Field name is `sex` everywhere; values are exactly `'female' | 'male'` (never anything else; invalid values are dropped, never logged).

- **/assessment** — required one-tap radio group `name="sex"` ("So the program speaks to you" → Woman / Man) at the top of the questions screen. Pre-filled from `?sex=female|male`, else from sessionStorage `my4m_prefill.sex`. Persisted in localStorage `public-assessment-v2` under `sex`. Blocks submit until chosen, and is sent as `sex` in the POST to `/api/audit-complete` (alongside firstName/email/scores).
- **/consult** — existing Step-1 `[data-q="sex"]` select is now pre-selected from `?sex=`, else from sessionStorage/localStorage `my4m_prefill.sex`. Already flowed to `/api/patient-record-intake` as `demographics.sex` (unchanged). On success the hand-off now writes `sex` into sessionStorage `my4m_prefill` so /assessment arrives pre-filled.
- **lambdas/audit-complete** — `sex` parsed and validated to the two values, written to the Users (UserProfile) row as attribute `sex` via the existing UpdateCommand; omitted entirely when absent. 3 new unit tests (28 total green). Deployed via lambdas/audit-complete/infra/deploy.sh. Handler was already 508 lines (pre-existing); grew ~7.
- **AppSync** — `UserProfile.sex: String` added to infra/clientportal/appsync/schema.graphql. getMyProfile is a pass-through pipeline resolver, so no resolver JS changed (no APPSYNC_JS to validate). Deployed via infra/clientportal/deploy.sh (ApiStack schema update only).
- Website deployed; verified live: `/assessment?sex=female` pre-checks Woman, `/consult?sex=male` pre-selects Male.
- **Not done (deliberately):** app renderer copy does not branch on `sex` yet, /women and /men doors do not exist yet, and existing profiles have no `sex` (absent = unknown; keep a fallback in any consumer).

## ⚡ 2026-09-28 — CARD ON FILE AT CONSENT TIME — LIVE

The e-sign page now has a second step: after the two consents are signed, the same
page captures a card (Stripe SetupIntent, `usage: 'off_session'`) and writes
`record.cardOnFile` in the exact shape `charge-on-approval` already reads. Nothing is
charged there — the coordinator still charges it later via "Confirm charge".

- **Mutation:** `sendConsentRequestAdmin(contactId: ID!, encounterId: ID!, lane: String, priceCents: Int): ConsentRequestResultAdmin!`
  (result now also returns `lane laneLabel priceCents`).
- **Lanes** (`lanes.ts`, duplicated verbatim in both consent Lambdas + mirrored in PatientsAdmin.svelte):
  `leaky-gut` → "Biome NS Rx" (default 12500) · `weight-loss` → "GLP-1 program" ·
  `gh-peptide` → "Tesamorelin program" · `testosterone-ed` → "Testosterone program" ·
  `menopause-hrt` → "Menopause & HRT program". Only leaky-gut carries a default price.
- **consent-request** stamps `lane` / `laneLabel` / `priceCents` on the encounter item
  (SET-only UpdateCommand; needed `dynamodb:UpdateItem` added to its role) and the email
  now names the product: "…between you and your Biome NS Rx prescription review… After you
  sign, you'll save a card for your prescription ($125 per 30-day supply). Nothing is
  charged until the physician approves."
- **consent-sign** — new modules `lanes.ts`, `card.ts` (step-2 HTML + Stripe.js Payment
  Element), `stripeSetup.ts` (SetupIntent create / verify), `cardFlow.ts` (orchestration).
  Consents are still written FIRST, so a signature is never lost; `renderSuccess` is gone
  and the POST now falls through to the card step. **Abandon-and-return:** a GET with
  consents present but no card shows the card step again instead of "Already signed".
  POST `?…&step=card` re-verifies the HMAC token, retrieves the SetupIntent from Stripe,
  and requires `status === 'succeeded'` **and** `metadata.contactId` to match before
  merging `cardOnFile` (bootstrap + nested SET — other fields survive), writing audit
  `card.saved`, and emailing drtj@ "[Card saved] <name> — <laneLabel>". Only brand/last4
  ever leave Stripe.
- **Stripe mode:** `CONSENT_STRIPE_MODE`, default **live**; deploy.sh always writes "live".
  `test` exists only for a deliberate manual E2E invocation. consent-sign's role now also
  reads the `all-stripe-keys` secret.
- **Admin:** a lane `<select>` + price input sit above "Send consent forms"; once the
  encounter is stamped the panel shows `Lane: Biome NS Rx · $125/30d`. The consent
  checklist gained a fifth row **"Card on file"** (✓ visa ····4242 · 2026-09-28 / ✗ Not on
  file). **The provider hand-off gate is unchanged — consents only, never the card.**
- **E2E PROVEN** end-to-end on synthetic `drtj+cardtest@my4mlife.com` with
  `CONSENT_STRIPE_MODE=test` and card 4242 4242 4242 4242: consent request (lane
  leaky-gut/12500) → lane on encounter → sign → card step titled "Biome NS Rx — $125 per
  30-day supply" → Save my card → "Signed and saved." → `cardOnFile = {cus_VLMVxyGfRYcuSQ,
  pm_1UKfmk…, seti_1UKfmO…, visa, 4242}` verified in DynamoDB. Lambda then redeployed via
  its deploy.sh — **CONSENT_STRIPE_MODE is back to `live` (verified)**.
- **TJ to clean:** synthetic record `drtj+cardtest@my4mlife.com`
  (contactId `2ae9bc79-6c72-5b2c-8e2e-0505e6b8dac9`). `cleanup-test-accounts.sh` rejects it
  (`--only` validates against a hardcoded TARGET_EMAILS list), so either add it there or
  delete the PatientRecords items for that contactId by hand. Also two stray **live-mode**
  Stripe Customers + empty SetupIntents were created by an early unmocked test run before
  the Stripe client was mocked — no card, no charge, harmless, but worth deleting.

## ⚡ 2026-09-22 (later) — STAGE-2 HIPAA E-SIGN + PROVIDER GATE LIVE (…ab720b2c, deployed)

- **Finding:** no DocuSign integration ever existed (June plan = manual send; never built). Replaced with an OWNED e-sign page — E-SIGN-valid, $0, full audit trail. Plan: docs/plan/consent-esign-gate-2026-09-22.md.
- **Flow:** Admin → Patients → Consent checklist → "Send consent forms" (`sendConsentRequestAdmin` → `my4mlife-consent-request`) → patient gets HMAC link → `my4mlife-consent-sign` Function URL (https://tqjmhvuegafgaxrobkybqozei40ftzak.lambda-url.us-east-2.on.aws/) renders NPP + Patient Authorization (legal text generated from docs/legal, LEGAL_VERSION 2026-09), two acknowledgments + typed legal name → writes `consents['consent-npp-v1']` + `['consent-phi-auth-v1']` (typedName, ip, UA) + audit `consent.signed`; copies emailed to patient + drtj@.
- **Gate:** `updateEncounterStateAdmin(toState:'sent-to-provider')` is now a PIPELINE resolver (getRecordConsents → update) rejecting `ConsentRequired` unless both signed; admin UI disables the button until ready. Sign URL published to SSM `/my4mlife/consent/sign-url`; secret `consent-sign-hmac-key` (JSON {key}).
- **E2E proven on synthetic drtj+consenttest@ then cleaned:** request → sign page → sign → both consents stored → gate lifts. Review caught 4 real defects pre-launch (secret JSON mismatch, missing SSM seam, nested-map write on records w/o consents, `Boolean()` invalid in APPSYNC_JS — use `aws appsync evaluate-code` to validate resolvers before CDK deploy).
- Bryan: contact consent + assessment consents only (correct for Stage 1). When a lane is chosen: Send consent forms → he signs → hand-off unblocked.
- Follow-up (pre-existing): resolver TRANSITIONS table and shared canTransition are separate copies — keep in sync.

## ⚡ 2026-09-22 SESSION — BOOK v23 — MIDLIFE + ELENA + QUESTION-NINE FIX

**v23 supersedes v22 (TJ never read v22 — he reviews v23).** 302pp → **315pp** (+13).

- **"Question nine" fixed in all three places** (Ch19 close ×2, back-matter Your Next Step ×1) → "the already-diagnosed question at the end of the assessment". It was never question nine; it is the gate card after the 20 scored questions.
- **QR codes:** one QR to the homepage, unchanged, both occurrences. Back-matter QR now carries one line under the caption: "Choose the door for you — women or men — and the site does the rest."
- **Chapter 18 — second week added.** James lowered fifty-eight → **fifty-two** (father 83→78, married 31→28 yrs, "most of his forties", 1994→1998). NEW section **"## One Week, Another Life"** — Elena, 46, runs a regional medical-device sales team, husband Marcus, two teenagers; started 7 weeks ago after her mother (74) asked at Sunday dinner what year it was. Top three: sleep, gut, hormones. Her lane = **Menopause & HRT via the care coordinator, async labs, a licensed prescriber decides** — no live visit, no brand names, "regenerative therapies" only. ~3,000 words, Monday→Sunday, chew rule once, ends on the sister-in-law asking what she is actually doing. **Elena starts on p.278** (James p.266). Chapter intro now promises two people; "What Comes Next" and the Ch17 pointer both refer to both weeks; TOC line ("The Loop Closes") now reads "Two real weeks".
- **Midlife spine** — "Alzheimer's is a disease that shows up when you're older. It starts in midlife." inserted exactly twice: **Opening (p.20)** and **Ch4 "Why now" (p.58)**, each with the modifiable-risk list (hearing, BP, LDL, weight, alcohol, inactivity, depression, isolation, sleep) in TJ's voice, no study named.
- **"Peak-power decade" retired** (3 generic uses reframed to midlife). "Executive" left alone — every remaining use is either Covey/executive-assistant/executive-function, all correct. No age range printed; no new "men and women" (the 4 author's-note occurrences untouched).
- **Outputs:** color PDF + B&W paperback PDF (both 315pp), Kindle docx regenerated via `build_ebook_docx.py`. **Paperback wraps re-spun: B&W spine 0.709in (page 12.959×9.25), color spine 0.739in (page 12.989×9.25).** Formula: pages × 0.002252 (B&W) / × 0.002347 (color).
- **Hardcover wrap NOT re-spun** (still sized ~259pp; interior is now 315). Needs a manual re-spin + KDP previewer check before any hardcover upload — the v22 pipeline did not do it either.
- **Desktop (v22 copies removed):** `KDP-UPLOAD — hardcover-color-interior-v23.pdf`, `— paperback-color-interior-v23.pdf`, `— paperback-bw-interior-v23.pdf`, `— paperback-bw-COVER-v23.pdf`, `— paperback-color-COVER-v23.pdf`, `— kindle-ebook-v23.docx`.
- **S3 refreshed:** `s3://my4mlife-digital-fulfillment/begin-with-the-end-in-mind.pdf` = v23 (2,124,552 bytes, was 2,051,153).
- Upload **v23** to KDP after TJ's review (v20/v21/v22 were never uploaded).

## ⚡ 2026-09-22 SESSION — BOOK ONE v22 (302pp, 19 chapters) — awaiting TJ review

- **NEW Chapter 3 — The Uninsured Decade** (2,900 words; inserted after Ch2; "Why You, Why Now" → Ch4; all later chapters +1; in-text refs, "How this book is built" ranges, and render.py emblem keys shifted; new ledger emblem for Ch3). Stats+cost only, from docs/book-uninsured-decade/source/figures-verified-2026-09-07.md: 42%/35%/48% lifetime risk (Nature Med 2025), ~66% couple, $405K lifetime (70% families), CareScout 2025 costs, Medicare $0 custodial, LTC-insurance collapse, caregiver toll (1999 JAMA 63%), 45% population ceiling vs 30% individual working assumption. Opens with TJ's "disease of middle age" line for the 30-yr-old reader. One-sentence pointer to the companion book.
- **Ch11 (Nutrition): "Count to 32: The Chew Rule"** section before The Eating Window (Iowa State RCT; one-sentence pointer to *Count Yourself Skinny*).
- **"Start Monday" front page** (7 actions, after "How this book is built", before Dedication) + **"Your Numbers" back page** (22-measure table, general ranges, before Glossary).
- Outputs: v22 color + BW PDFs (302pp), Kindle docx regenerated; Desktop KDP-UPLOAD = v22 interiors + re-spun paperback covers (B&W 0.680in, color 0.709in); older Desktop copies removed. Hardcover wrap NOT re-spun (was sized ~259pp; now 302 — likely needs re-spin before hardcover upload; check KDP previewer). S3 fulfillment = v22.
- v20/v21 were never uploaded to KDP; **upload v22** after TJ's review.
- TJ review asks: read Ch3 (docs/book/Begin-with-the-End-in-Mind-v22.pdf p.54ff), Start Monday (p.7), Your Numbers (p.288). NOTE: sister-in-law's foreword = *The Uninsured Decade* ONLY (TJ 2026-09-22); book one keeps its existing foreword.

## ⚡ 2026-09-22 — LOGBOOK v9 — MIDLIFE + WOMEN'S CANARY

- **The Logbook v9 rendered + shipped: 154pp → 155pp.** `docs/cohort-workbook/The-Logbook-Month-1-v9.pdf` (2,067,989 bytes). Source of truth = `docs/cohort-workbook/draft/_MASTER.md`. Audit: `docs/audit/gender-sweep-logbook-v9-2026-09-22.md`. Driven by `docs/plan/all-genders-midlife-reframe-2026-09-22.md` §6.
- **Midlife spine added to the opening author's note** ("Who This Logbook Is For"): *"Alzheimer's is a disease that shows up when you're older. It starts in midlife."* + why that moves the starting age. **"Peak-power decade" gone** (→ "their forties and fifties"); `_voice-brief.md` audience line no longer prints an age range. "Executive ×3" was a *site* count, not the logbook — only clinical "executive function" appears here, left alone.
- **Week 3 women's track now at full equal weight.** Heading → **"For women — the perimenopause canary"**; 2 new Dr. TJ-voice paragraphs (first readable signal; estrogen/progesterone/sleep architecture/metabolism move together; **a cognitive event, not only a comfort one**); new **"The one decision this month"** block closing §5.3b (Menopause & HRT lane via care coordinator, or OTC + 90-day reassess). Same block mirrored onto the men's §5.3 (Testosterone & ED lane) so neither track is heavier. §5.2b ten markers, §5.3b four domains and the women's lab lane in §5.4 all kept from v6.
- **S3 refresh rule honoured:** both keys re-uploaded and verified via `head-object` — `the-logbook-month1.pdf` and `cohort-workbook-month1.pdf` each **2,056,606 → 2,067,989 bytes**. No key added/renamed → bucket policy not re-run.
- **Open:** `draft/01-09` chapter files are stale copies predating v6 (05 has no §5.2b/§5.3b) — regenerate from `_MASTER.md` or delete them; only exactly-matching lines were synced today.

## ⚡ 2026-09-21 SESSION — FULL GENDER-SPECIFIC SWEEP (site + Logbook + book) + Bryan re-entry day

- **Website:** 53 files / 180 judged rewrites (solutions, blog, pillars, /go/gut-repair, bmi-calculator, protege-signup, links, fast-start, app product page). Sex-specific pages kept (testosterone-ed, menopause-hrt, ED, ED-canary blog, TRT physiology on /solutions/hormones, lane tags). Audit: docs/audit/gender-sweep-website-2026-09-21.md. Deployed.
- **Logbook v8** (154pp, same as v7): rendered _MASTER.md had 3 rewrites (incl. Week 2 identity prompt now "I am a man who ___ / I am a woman who ___ — complete the line that's yours"); stale chapter copies (not rendered) had 47. S3 both keys refreshed. Audit: docs/audit/gender-sweep-logbook-2026-09-21.md.
- **Book one v21** (280pp): 8 residual fixes applied (Ch3/5/9/11), all formats re-rendered, S3 refreshed, Desktop KDP-UPLOAD v21 files (covers unchanged; v20 never uploaded — upload v21). Audit: docs/audit/gender-sweep-book-residual-2026-09-21.md.
- Rule of thumb now documented: never "men and women"; rewrite in second person; keep sex-specific where biology is.
- **Bryan Shoemaker re-entering via /consult today** (slate verified clean; all lambdas green, 0 errors 24h). Expect "[Pre-call brief] Bryan…" email.
- 2026-09-19: CYS competitive analysis (Ododok = only real AirPods rival, 10 wks old, no traction; our moat = program+book+voice, not the counter) docs/plan/cys-competitive-analysis-2026-09-19.md. Uninsured Decade: sister-in-law (estate attorney) read-through; foreword vs co-author pending; channel argument doc docs/launch/uninsured-decade/why-intermediaries-promote-2026-09-19.md. TJ has AirPods → Chew Lab meals next.

## ⚡ 2026-09-17→19 SESSION — Bryan reset, iPhone mic fix, TJ data reset

- **Brian Schumacher = Bryan Shoemaker (bryan@bryanshoemaker.com).** Had taken the assessment 09-02 (no intake). Good call 09-16. TJ chose to CLEAR him entirely and have him re-enter cold via /consult as a friendly live test. Cleared 09-17 via `infra/scripts/cleanup-test-accounts.sh --execute --only bryan@bryanshoemaker.com` (script now has `--only <email>`; Bryan = identity 5). Verified gone. **Watch drtj@ for "[Pre-call brief] Bryan…" when he re-enters.**
- **drtj@mdspecialtygroup.com** test account (re-created 09-14) cleared 09-18 (identity 2 refreshed to new ids + Contact/PatientRecords).
- **TJ's own data reset 09-18** via NEW `infra/scripts/reset-drtj-data.sh --execute`: Contact row + 9 Adherence rows deleted; Users row RESET (audit*/workbook fields removed, weekUnlocked=1, name/phone kept); Cognito login + Admins group untouched. VERIFY PASSED. TJ now uses the app for real; he should take the MindSpan assessment with drtj@my4mlife.com (any device).
- **iPhone mic freeze FIXED (91b40d2d, deployed):** in iOS standalone PWA, webkitSpeechRecognition starts but never fires → 6 s watchdog aborts, "Voice isn't available here — type your log instead", mic hides for session; Cancel button while listening; not-allowed/audio-capture handled. TJ confirmed mic works on later test. Full in-app voice on iPhone = native app only.
- App polish deployed 09-16 (SVG icons, one-time top-3 nudge, neutral disabled Log-it). Light theme live since 09-15.
- **Batch 2 punch list DONE.** Open: coach-proxy migrated to Bedrock but never deployed (dormant); intake handler 112 lines; Services dropdown keeps both Peptides + Tesamorelin (TJ decision).
- Next pivot (TJ 09-19): revisit Count Yourself Skinny book + app — see project_count_yourself_skinny memory; CYS book v2 82pp (docs/book-cys), app scaffold + Chew Lab prototype (apps/count-yourself-skinny-ios), Apple Developer enrollment still pending, no meal CSVs yet.

## ⚡ 2026-09-15 SESSION — APP LIGHT RESTYLE + VOICE-FIRST LOG (DEPLOYED 2026-09-15 — pushed b31830a8; log-parse route live + verified; app live)

- Plan: docs/plan/app-light-restyle-voice-log-2026-09-15.md. Local commits (unpushed): light tokens/app.css/component sweep + AA contrast test (5dcba01a), VoiceLog+Chips+speech+logParse (0005c718), lambdas/log-parse (2ce453d4), coach-proxy→Bedrock (fd9bd6e4), review fixes incl. "Same as yesterday" inside VoiceLog (a1e81c28).
- Theme: light clinical ground (bg #f6f7fa, panel #fff, ink #0f172a, navy sidebar #0b1f3a, gold text #7d6010 / fill #d4af5a). Old dark palette preserved under [data-theme="dark"]. 25 AA contrast tests.
- Voice log: device Web Speech → POST /api/log-parse (NEW lambda my4mlife-log-parse, Bedrock Haiku, strict JSON, no PHI) → preview → CONFIRM → setAdherence (idempotent) + localStorage daylog-<date>. Never saves without confirm. Same-as-yesterday button in VoiceLog. Chips for numbers.
- coach-proxy migrated off @anthropic-ai/sdk — but function is NOT deployed in AWS and VITE_COACH_PROXY_URL unset → coach feature dormant; deploy.sh still a stub (intentional).
- Deployed: my4mlife-log-parse (route POST /api/log-parse on v9svm8ds74, CORS ok, sample parse verified) + app (CloudFront E2RJ7NRPD4MN2X). Old dark theme available via [data-theme="dark"] if TJ wants it back.
- 2026-09-16 polish (e448aaeb + follow-up): SVG line icons replace all emoji in nav/cards; top-3 nudge shows once (`nudge-seen-top3-v1`); VoiceLog placeholder reads as example, disabled Log-it neutral (was mistaken for washed-out primary — it was disabled because placeholder ≠ input). TJ live-tested dashboard on Surface + phone via screenshots.

## ⚡ 2026-09-14 SESSION — TJ test pass → punch-list batch 1 SHIPPED (…4ffaad0e, deployed website + audit-complete + email-sender + app)

- Test accounts cleaned by TJ via `infra/scripts/cleanup-test-accounts.sh --execute` (tjshcacs@gmail, drtj@mdspecialtygroup, tjmundheim@genesisregenerative, drtj+intaketest). drtj@my4mlife.com kept. Script fixed for macOS bash 3.2 (no mapfile) + idempotent.
- Punch list: docs/plan/punch-list-2026-09-14.md. Batch 1 live: two-door hero (call / assessment; cards off front page in coordinator mode); intake memory (localStorage my4m_intake → "You're all set… add a note", consult-note email branch); results page leads with the call; welcome email intake-aware CTA (COORDINATOR_MODE env on audit-complete; never links Rx questionnaires); Gut-Brain timing caption; Peptides card/nav (Tesamorelin page stays under Services); standard tagline in hero; dashboard top box = "Protocol Score — this week", MindSpan Score = baseline; wording sweep.
- **Batch 2 NEXT:** app restyle (dark navy near-black on Surface; red-on-blue, blue-on-blue contrast failures; apply enterprise A+C hybrid) + voice-first logging ("Tell Dr. TJ's AI" mic log via Bedrock, Same-as-yesterday, chips; <30 s/day, mid-workout). PWA can't read Apple Health.
- Flags: Services dropdown lists both Peptides Rx and Tesamorelin (TJ decide); billing reassurance strip hidden with cards in coordinator mode.
- New talking point (memory project_middle_age_disease_talking_point): "Alzheimer's is a disease of middle age that presents when we're older; prevention must be applied earlier" → Uninsured Decade book + Mind/Motivate pillars.

## ⚡ 2026-09-11 SESSION — INTERIM COORDINATOR MODE LIVE (9c1b1e4d · ebd7ec91, deployed)

- **TJ decision:** until 50-state telemedicine fulfillment exists (testosterone live-visit requirement), EVERY front-door path → free, no-card care-coordinator intake at /consult → TJ calls. Direct-buy/Stripe lanes KEPT, unlinked (reachable by direct URL, noindex).
- **One flag:** `website/src/lib/siteMode.ts` `COORDINATOR_MODE = true` (+ `consultHref(lane)`). Flip to false → previous direct-buy site returns byte-for-byte (verified by review). Affects: homepage (single CTA "Free care coordinator call — find out exactly what you need"; cards = "What we help with" → /consult?lane=), Navbar top links + Services rxItems, StickyMobileCta, 7 /rx pages (CTA/price/disclosure), 7 questionnaires (interim note), /go/gut-repair LP.
- **Qualifying flow:** /consult intake (?lane= pre-checks curiosity) → success screen "One more step (7 min): MindSpan assessment" → /assessment?from=consult with name/email/phone handed off via sessionStorage (NOT URL — PostHog pageviews would have captured PII). audit-complete now fires `{kind:'assessment-complete', contactId}` to coordinator-brief (Event invoke, try/catch) → brief regenerates for the latest care-coordinator encounter, email subject "[Pre-call brief — updated with MindSpan] …"; no encounter → `{skipped:true}`.
- Branding: homepage attribution + meta now "Dr. TJ" (no ", DC").
- Also repaired: 6 stale audit-complete tests (predated the server-derived contactId fix) — 21/21 green now.
- **Follow-ups:** coordinator-brief lookup doesn't page LastEvaluatedKey (irrelevant at volume); /rx/peptides lists peptide names (catalog page — fine unless TJ objects); `lambdas/coach-proxy` direct Anthropic SDK (rule violation) still open.
- **Brian Schumacher (call 9/16):** send him to https://www.my4mlife.com/consult — intake → assessment → brief lands in drtj@ automatically.

## ⚡ 2026-09-10 SESSION — CARE-COORDINATOR LOOP LIVE (intake → pre-call brief → plan-of-action email)

- **TJ directive "back to basics":** proper intake → proper coordinator visit → proper direction, delivered automatically. First real user: **Brian Schumacher, call Wed 2026-09-16** — send him to https://www.my4mlife.com/consult (NOT the old 6-field form).
- **SHIPPED + DEPLOYED (9b1fd4e9 · 149c9c23 · f7732d9b):** `/consult` = 5-step Care Coordinator Intake, no card (identity · why now/curiosity/refusals/budget · health history · lifestyle · review+consent) → contact-form (lead email + confirmation) + patient-record-intake (category `care-coordinator`). patient-record-intake now invokes **`my4mlife-coordinator-brief`** → Bedrock Haiku → `brief#<enc>` on PatientRecords + email to drtj@ "[Pre-call brief] <name> — <top lane> — call <bestTime>" (pulls MindSpan intakeAnswers/auditTop3 from Contact when present). **`my4mlife-plan-of-action`**: draft (Bedrock, coordinator notes + brief) → `plan#<enc>`; send = upsert 'sending' → email patient from info@ (link allowlist my4mlife.com only; DISCLAIMER always appended) → 'sent' + audit + "[Plan sent]" copy to drtj@. AppSync: BriefAdmin/PlanAdmin, `briefs`/`plans` on PatientRecordAdmin, mutations generateCoordinatorBriefAdmin / draftPlanOfActionAdmin / sendPlanOfActionAdmin (Admins). Admin app → Patients → encounter: **Pre-call brief** panel (Generate/Regenerate) + **Plan of action** panel (notes → Draft with AI → edit → Send to patient). Plan: docs/plan/care-coordinator-intake-brief-plan-2026-09-10.md.
- **E2E PROVEN 2026-09-10 19:59Z** on test record drtj+intaketest@ (contactId 3f4823b2-…, enc 92393288-…): brief stored (lanes Gut-Brain Rx, GLP-1, OTC foundation), plan drafted, plan sent (state sent, audit rows). Three emails fired. Test rows left in PatientRecords (harmless; delete if desired).
- **BRIAN CALL-DAY RUNBOOK:** (1) he completes /consult → TJ gets "[Pre-call brief]" email within ~1 min; (2) before the call read it (or app.my4mlife.com → Admin → Patients → his encounter → Pre-call brief); (3) after the call: Plan of action panel → type what you told him → Draft with AI → edit → Send to patient → he gets the email, TJ gets the copy.
- **Fixes found by review/E2E (all applied):** AWSJSON double-encoding of brief; listPatientRecordsAdmin missing briefs/plans (would 500); demographics.email now stamped on every intake (rx funnels too); markPlanSent set a partition key (DynamoDB rejects) + store-before-send reorder; Bedrock IAM parity (aws-marketplace:ViewSubscriptions/Subscribe) — first invoke after deploy can fail ~5 min on propagation.
- **FLAGS for TJ:** (a) success screen says "Dr. TJ will call you <bestTime>" — personal-availability promise; soften to "a care coordinator" if desired. (b) Existing PatientRecords rows predate the demographics.email fix → plan send would throw "no patient email" for them; one-time backfill if needed. (c) **`lambdas/coach-proxy` still imports @anthropic-ai/sdk directly — violates the Bedrock-only rule (pre-existing); migrate.** (d) 15 lambda files exceed the 100-line rule (pre-existing); intake handler is 112.

## ⚡ 2026-09-09 SESSION — AI concierge email DRAFT MODE (code + infra scripts committed, NOT YET DEPLOYED — TJ runs 3 scripts)
- **Plan:** `docs/plan/concierge-email-draft-mode-2026-09-09.md`. Every email to support@/info@ → Google Admin routing copies it to `concierge@inbox.my4mlife.com` → SES inbound (us-east-2, subdomain only; root MX stays Google) → S3 `my4mlife-inbound-mail` → `my4mlife-inbound-handler` → Bedrock Haiku 4.5 (JSON: category/confidence/escalate/reply/internal_note) → draft stored in Conversations → TJ gets `[Concierge draft]` email (via email-sender/Mailgun, SES is sandbox) with **Approve & send** link → `my4mlife-concierge-approve` (function URL + HMAC token) sends via email-sender from info@. `CONCIERGE_MODE=auto` later = auto-send faq/fulfillment/sales ≥0.85 confidence, non-escalated.
- **Prompt sweep done** (`lambdas/inbound-handler/src/system-prompt.ts`): Dr. TJ only + disclaimer, Biome timing WITH meal, Rx moat (no formula), soft-launch pricing (free ×4 / $249 TRT / $249 HRT), MindSpan Assessment, Logbook, no discounts, URL allowlist, bug→escalate behavior, JSON contract.
- **Handler split** into parse/store/draft/notify/token (<100 lines each); unknown senders = `prospect#<email>` and still get a draft; loop guard on own domains/Auto-Submitted.
- **DEPLOYED 2026-09-09 (all 3 scripts run by TJ; APPROVE_URL env fixed by hand + deploy.sh switched to JSON env file). End-to-end test via synthetic S3 event: bug/0.95/escalate → draft stored → notification sent to drtj@ → TJ clicked Approve → reply delivered to outside mailbox (CONFIRMED 2026-09-09). Fix applied en route: NONE-auth function URLs need BOTH lambda:InvokeFunctionUrl and lambda:InvokeFunction (invoked-via-function-url) since Oct 2025 — now in deploy.sh. REMAINING: Google Admin routing rule (step 4, click-by-click in docs/ops/google-routing-concierge.md) — until then no real support@ mail reaches the concierge.**
- **Original deploy order (for redeploys):** `./lambdas/concierge-approve/infra/deploy.sh` → `./lambdas/inbound-handler/infra/deploy.sh` → `./lambdas/inbound-handler/infra/deploy-ses-receiving.sh` → Google Admin routing rule per `docs/ops/google-routing-concierge.md` → test by emailing support@ from an outside account.
- Known nit: approve Lambda sends then marks; a double-click inside ~1s could double-send. Fine for draft mode; fix (claim-then-send) before auto mode.

## ⚡ 2026-09-07 SESSION — NEW DIRECTION: "The Uninsured Decade" money door (FULL GO per TJ)

- **TJ's brainstorm → locked as full-time direction:** reach the original target (executive male earner 50–70, makes household financial decisions, distrustful, unreachable via social) by reframing cognitive decline as an UNINSURABLE financial catastrophe. Frame: Medicare pays $0 custodial care + LTC insurance market collapsed → 4M protocol (~10 hrs/mo, ~$10K/yr) = "the premium paid in hours." Expected-value honest, no prevention claims. Third door in the Hims/Hers pattern (men's flagship / employer / **money**).
- **Distribution = trusted intermediaries, NEVER social begging (TJ verbatim):** wealth advisors, private banks, FPA/estate-planning councils (CE talks), elder-law/CPAs, CEO peer groups (Vistage/Tiger 21/YPO/C12), private clubs, concierge/executive-physical practices, LTC/life agents, HNW direct mail. Target ≈ 20 intermediaries × 50 clients.
- **Deliverables in flight (4 parallel agents, 2026-09-07 evening):** docs/plan/uninsured-decade-channel-plan-2026-09-07.md · docs/book-uninsured-decade/outline.md (~80pp standalone, not inside CYS) · docs/book-uninsured-decade/source/figures-verified-2026-09-07.md · docs/plan/uninsured-decade-calculator-and-talk-spec-2026-09-07.md. Source material (TJ's Cowork "Motivate Section", sourced cost figures) banked at docs/book-uninsured-decade/source/. Memory: project_uninsured_decade_money_door.
- **CYS xcodegen blocker was a zombie** — project builds clean on Xcode 26.6; no TJ install needed.
- **2026-09-08 SHIPPED (all committed to main):** title LOCKED "The Uninsured Decade"; honesty spine approved (no break-even claim, insurance = ruin avoidance); gatekeeper materials GENDER-NEUTRAL, book keeps Dr. TJ's male seat as voice. **Channel 0 added = financial-services dinner seminars (TJ's existing regen-med host relationships; host pays room+marketing; 8-min guest slot + books) — run first.** Deliverables: docs/launch/uninsured-decade/ (speaker sheet md+html, advisor leave-behind md+html, 5 pitch emails + phone script, 8-min dinner script w/ annuity-host variant) · docs/book-uninsured-decade/draft/_MASTER.md (front matter + Part I Ch1–5, ~8k words) · **website /go/uninsured-decade calculator BUILT + browser-verified, NOT YET DEPLOYED** (deploy.sh blocked by permission classifier — TJ runs `bash website/deploy.sh`). Part I flags for TJ: Ch5 "Second Patient" placed at end of Part I (outline had it opening Part II); Ch3 names Genworth/John Hancock with rate-hike %s from public filings (keep named or anonymize?); Ch3 "three questions" insurance sidebar needs a decision. Unverified $ in Part I: adult day ~$9,900/yr. Next: Part II–IV draft, QR handout, TJ to supply dinner-host names.
- **2026-09-08 (later):** lifetime-risk basis corrected to Nature Medicine 2025 (42% single / 35% men / 48% women / ~66% couple); Lancet 45% = labeled population ceiling only; 30% individual default. "The Dividend" (healthspan payout) locked as payout #2 — Part II opens with it. **Tagline standing rule (memory feedback_identity_dignity_tagline):** "Don't lose your identity and your dignity while you still have a choice." on every My4MLife surface — swept into footer, homepage, assessment, clientportal sign-in, new book title page + Ch6, speaker sheets; CYS = bridge point only (last chapter; NOT app home). **Part II drafted + committed** (Ch6–9, ~7.2k words; total draft ~17k). Flags for TJ: Ch8 trainer line ($280/mo = 40% of basket — keep or drop changes every premium figure); Ch8 LTC-premium comparison needs a compliance read; Ch9 physical-activity meta-analysis RRs need named primary cites before print. **LEAD CONCEPTS = POINT OF THE SPEAR:** Chris Wear (owner, TJ's friend), seminar direct-mail ~100K/wk nationwide to annuity/trust/estate hosts; TJ meets him wk of 09-08; brief at docs/launch/uninsured-decade/lead-concepts-meeting-brief.md; memory project_lead_concepts_spear. Website deploy still pending TJ (`bash website/deploy.sh`) — calculator + footer/homepage/assessment tagline changes are all undeployed.
- **DRAFT v1 COMPLETE (2026-09-08, commit after 1849ed01):** docs/book-uninsured-decade/draft/_MASTER.md — 15 chapters + Signing + The Assessment + About the Author + Sources, ~30.7k words (≈120pp at 6×9 vs the 80pp target — TJ to choose: keep long or cut ~10k). Ch9 citations corrected (Iso-Markku 2022 / Feter 2026 / Ngandu 2015 / Qi 2024 / Baker 2025 — docs/…/source/citations-part2-2026-09-08.md). Part III citation pass running → source/citations-part3-2026-09-08.md (6 UNSOURCED tags: gut-brain neurochem, myokines/BDNF, sarcopenia rate, ED sentinel, alcohol/REM, EPA indoor air). Credential rule 2026-09-08: "Dr. TJ" only, no ", DC" on educator surfaces; calculator carries no author name. **TJ review calls outstanding (9):** P1 Ch3 named carriers · Ch3 insurance sidebar · Ch5 placement; P2 Ch8 trainer line · Ch8 LTC-premium comparison; P3 Ch11 "fitter lives longer with it" · Ch10–12 Rx category naming · Ch13 Cindy's near-conversations; P4 Ch14 "already diagnosed" paragraph · Ch15 labs/hormone-panel naming · Ch15 "sleep first" promise. Next: Part III cites → length decision → build pipeline (reuse docs/book/build_ebook_docx.py + render) → cover.
- **2026-09-08 (evening):** calculator inputs fixed — every input drives the ledger (age→onset-year inflation 4%/yr; spend→new money vs $81K basket; hours→hours-to-add; spouse→onset + couple odds); verdict sentence reads the result (a couple in their 60s now clears break-even on dementia alone in most states — Ch9 gets one sentence on this in the length pass). Vagal 90%→~80% corrected sitewide + concierge prompt (flagship book at v21). **Homepage + navbar: Gut-Brain Rx now FIRST, GLP-1 second (TJ after phone review).** **CYS landing page decided:** own page on my4mlife.com (LP template; book button → Amazon; app button only once App Store-listed) — NOT built yet because the CYS book has no KDP/ASIN listing (no-coming-soon rule); build the day the book is live. **WEBSITE DEPLOYED 2026-09-08 (TJ ran deploy.sh; Fable verified live):** calculator /go/uninsured-decade, tagline (footer/homepage/assessment), vagal ~80% fix, Gut-Brain-first reorder, no author name on calculator.
- **DRAFT v2 (2026-09-08 night): 80-page cut DONE** — 15,200 words, 13 chapters (Ch2+3 merged "What Nobody Pays For"; Ch7+8 merged "Ten Hours and $675"), renders to **82pp** (The-Uninsured-Decade-draft-v2.pdf, also on TJ Desktop). Long v1 archived at draft/_MASTER-v1-long-archive.md. Render: part kickers `{.part}` share the chapter page; Sources compact. **NEW LOCK (4) endorse-the-professional-partner** (memory feedback_endorse_the_professional_partner): applied to book (Ch1/2/3/6/7/10/12/13 + Assessment page), dinner script, leave-behind, pitch emails, speaker sheet, plans, Lead Concepts brief, calculator copy. The cut also resolved 3 TJ calls (insurance sidebar → 3 sentences; "fitter lives longer with it" removed; already-diagnosed → 1 sentence). **Remaining TJ calls (6):** Ch2 named carriers (Genworth/John Hancock) · Ch4 placement · Ch6 trainer line · Ch6/7 LTC comparison (now non-ranking) · Ch11 Cindy's near-conversations · Ch13 "sleep first" promise. **FLAG:** subtitle "The one catastrophic risk you cannot buy a policy against" is more absolute than the interior now is — consider "…the one risk no policy can lower" before cover design. Calculator copy changed after the deploy → one more `bash website/deploy.sh` needed (bundle with next change). Next: cover + QR codes + KDP prep once TJ signs off; CYS landing page once CYS book has an ASIN.
- TJ is working the punch list (delivered 2026-09-07, 7 sections; item 8 removed) on 2026-09-08.

## ⚡ 2026-09-02 SESSION — Direct-buy front door + gender-specific pivot (SHIPPED fae167fb + 74edbe90, deployed website + intake lambda)

- **MEN-ONLY (07-03) SUPERSEDED → GENDER-SPECIFIC:** neutral where physiology isn't sex-specific; explicit men (testosterone) / women (menopause). Never scrub men→people; rewrite. Dr. TJ male-perspective voice stays.
- **Front door = direct-buy Rx (Hims/Ro):** homepage treatment picker → /rx page → questionnaire → visit. Lanes: GLP-1 free · Gut-Brain Rx free (retitled leaky-gut; formula never shown) · **NEW /rx/gh-peptide** free (placeholder: tesamorelin OR CJC-1295, TJ to pick; truncal fat + muscle w/ GLP-1) · Testosterone $249 live · **NEW /rx/menopause-hrt** $249 live audio-visual ($129/mo mirror of TRT). Peptides/regenerative → Services only. Plan: docs/plan/direct-buy-front-door-2026-09-02.md.
- Backend: only change = `lambdas/_shared/patient-record` forcedVisitType adds 'menopause-hrt' → audio-visual (TDD). Consult amount is admin-entered at approval (no pricing code).
- Traffic thesis: redesign = landing pad; **Count Yourself Skinny = traffic engine.**
- **GO-LIVE FOLLOW-UPS (reviewer flags):** (1) menopause-hrt questionnaire carries TRT Stripe price IDs — INERT today (charge comes from admin-entered amountCents in charge-on-approval) but must be replaced before any code reads them; (2) gh-peptide questionnaire Step 3 still GLP-1 screening + "no lab work" + tesamorelin off-label wording — revisit when TJ picks the product; (3) hero photos on neutral lanes (/rx/weight-loss dawn-walk, /rx/gh-peptide rowing) still show men — need neutral/dual assets; (4) Navbar has NO rendered Sign In link (pre-existing); (5) intake handler.ts 111 lines (pre-existing >100 rule); (6) Target-weight field on hormone intakes (TRT+menopause) is a GLP-1 template leftover.
- Homepage keeps Amazon book links (Kindle B0H7FJRHXC / Paperback B0H7742SDD / Hardcover B0H75TYF1G) in the free band (TJ 2026-09-02).
- **BOOK v20 SHIPPED (bcc7870f), 280pp:** gender-specific sweep (318 judged edits; Dedication/Foreword/Personal Note untouched; "Who This Book Is For" rewritten: man writing, medicine for everyone, two canaries), NEW Ch7 section "The Other Canary: Perimenopause, Menopause, and the Female Brain" (~2.1k words), NEW Ch9 section "The Regenerative Protein Array: The Signal Without the Cell" (~2.2k words; RPA+Muse = headline config per TJ; brand never named; source notes docs/products/rpa-source-notes-2026-09-02.md), copyright page carried. Paperback wraps re-spun (B&W 0.631in, color 0.657in); hardcover wrap NOT re-spun (sized ~259pp; now 280 — recheck in KDP previewer). S3 fulfillment PDF = v20. Desktop KDP-UPLOAD v20 files staged; v19 was never uploaded (TJ hold) — upload v20 instead. Kindle docx: regenerated via docs/book/build_ebook_docx.py (md→docx generator replaces hand-edits).
- **TESAMORELIN lane LIVE (f98add1f):** /rx/gh-peptide = tesamorelin (not CJC-1295); evidence block w/ sources, 6-question tesamorelin screening, labels sitewide.
- **FLAG for TJ:** book Ch4 (~line 718) still names "oral BPC-157" in the Rx gut protocol — conflicts with the 2026-07-09 "never expose Biome NS Rx formula" rule (pre-existing in v19; left as-is in v20 — TJ decision).
- Women's HRT product line still needs telemed partner prescribing. **CYS APP RUNS ON SIMULATOR (2026-09-02):** Xcode 26.6 + iOS 26.5 runtime installed; iPhone 17 Pro sim UDID DFE0EF33-…; build via MCP build tool OK, launch via `xcrun simctl bootstatus -b` + `simctl install/launch` (MCP launch reports Shutdown — use simctl). Home screen verified. **Chew Lab (v1.5 AirPods prototype) SHIPPED c4428eca:** Sources/Motion/ChewDetector.swift (CMHeadphoneMotionManager; scalar |rotRate|+2·|accel.y|; EMA band-pass 0.8–2.5 Hz; adaptive MAD peak gate k=2.5, min 0.35 s; CSV export) + ChewLabView; graceful on simulator. Device test = TJ opens .xcodeproj, Signing → personal team, Run to iPhone (7-day profile). Next: TJ Apple Developer account (Org if D-U-N-S exists, else Individual) → StoreKit products + offer code; TJ records 2–3 meals via Chew Lab → evaluate CSVs.
- CYS toolchain RESOLVED (verified 2026-09-07): CountYourselfSkinny.xcodeproj is committed (f406b06f) and builds clean with Xcode 26.6 on the iPhone 17 sim. xcodegen/Homebrew still absent but NOT needed (only for regenerating from project.yml). No TJ install action required. Book v2 82pp unchanged.

## ⚡ 2026-08-19 SESSION — Book v19: formal copyright page (all formats)

- **Book v19 built (color + BW paperback + Kindle docx):** new dedicated copyright page (page 2, own page) inserted after title page in `_MASTER.md` and surgically into the ebook docx. Contains: full rights-reserved paragraph, **My4MLife Press imprint**, trademark notice (My4MLife / 4M framework / MindSpan Score / Biome NS), formal medical disclaimer (DC-credential-compliant per branding rules), references pointer to my4mlife.com/science, First Edition 2026, printer line, print run. Old one-line © removed from title page.
- **ISBN intentionally omitted from print** — HTML comment placeholder in `_MASTER.md` copyright block. RECOMMENDED: buy Bowker ISBNs (~$295/10) so publisher of record = My4MLife Press, not "Independently published". Add before/at KDP upload if purchased.
- v19 preserves the v18 "Who This Book Is For" page (men-motivation / 99%-for-everyone) in ALL formats. 262pp both PDFs (+2 vs v18 — covers' spine widths unaffected in practice but re-check if reprinting wraps).
- S3 fulfillment refreshed: `begin-with-the-end-in-mind.pdf` = v19 color.
- TJ intends to upload v19 to KDP (Kindle + paperback + hardcover). Kindle uses the updated ebook docx; both print interiors = v19 PDFs.
- Open credibility ideas (TJ aware, not built): named foreword author instead of "consortium" signature; advance-praise page once real endorsement quotes exist (outreach letters already drafted).

## ⚡ 2026-07-29→08-04 SESSION LEDGER (Fable) — first real Protégé + Logbook rename + Austin

- **FIRST ORGANIC PROTÉGÉ (2026-07-30):** coonan_michael@yahoo.com, Michael, Jacksonville FL phone. Pipeline verified end-to-end: Contact + Cognito + Users profile + Mailgun-delivered welcome email. Top-3: gut 5 / weight 4 / mood 5.
- **All 5 /rx questionnaires were DEAD (JS syntax errors — stray braces + orphan catch) — fixed + deployed (231b649b).** State dropdown + Continue verified live.
- **"Cohort Workbook" → "The Logbook" everywhere (7c1a1e85, deployed):** PDF v5 (139pp) + S3 `the-logbook-month1.pdf` (old key refreshed, same content) + welcome emails + concierge prompt + 11 site pages + app sidebar + `/products/logbook` redirect. Stripe SKU `cohort-workbook` + app storage keys intentionally unchanged. NEVER "workbook" in new copy.
- **Book links split per format (e6b0afa1):** Kindle B0H7FJRHXC / Paperback B0H7742SDD / Hardcover B0H75TYF1G. v17 interiors copied to TJ Desktop as `KDP-UPLOAD — *.pdf` (Desktop copies were stale v16 — repo is source). Covers still valid (259pp vs 258, spine delta negligible).
- **INBOUND EMAIL — support@ CONFIRMED WORKING 2026-09-03** (a Protégé's email to support@my4mlife.com reached drtj@; MX → Google Workspace, alias/catch-all now routes it). **info@ (welcome-email FROM / reply-to) CONFIRMED WORKING 2026-09-05** (TJ test delivered to drtj@). Both public addresses now route to TJ; no open email-routing items. Outbound from info@ needs nothing (SES domain identity verified). SES inbound-handler can't be live (MX points to Google).
- **ops-agent post-event 30-min cron DISABLED** (9,153 no-op Bedrock runs; exhausted daily tokens, starved Mon 7/27 weekly-Zoom run). Weekly Monday rule still ENABLED — will fail gracefully at zoom_create_meeting until Zoom acct exists. Nurture queue still unprovisioned (lead-stage only, no current impact).
- **Austin (7/31 Speed of Light dinner):** Sinicropi follow-up ON HOLD pending TJ debrief. NEW: **Landen Fredrick** (CEO Mannatech + M5M chair) demanded follow-up. Mannatech: going-concern 10-Q, –$5.6M equity, ~$10M mkt cap, Nasdaq notice, 16% insider loans, Americas –25.6%. Strategy: advisory/licensing angles, never distributor; TJ has the leverage (Rx layer). Memory: project_sinicropi_speaker_track.
- **TJ priority list delivered 2026-08-03** (Austin follow-ups → Google aliases → Zoom Pro → live $149 test → first admin sign-in → KDP v17 upload → ConnectedMind URL → photographer → ambassador review). Scouting calendar: docs/launch/speaking/scouting-calendar-aug2026.md.

## ▶ NEXT SESSION STARTS HERE

**STATUS 2026-08-09: NEW PROJECT — "COUNT YOURSELF SKINNY" (mass-market prequel book + companion app). Book v1 draft DELIVERED → `docs/book-cys/draft/_MASTER.md` (11 ch, ~5.5k words, de-branded, "Everyone" audience page, ch.11 funnels to assessment). Master plan DELIVERED → `docs/plan/count-yourself-skinny-master-plan-2026-08-09.md`** — science thresholds table (32 chews / 2,500-step floor / 12-16h fasting / 10-min morning light / 7×7 sleep / streak), native-iOS app spec (v1 = 5 counters + "One Walk, Five Boxes" mode, NO ML; v1.5 = AirPods chew counting via CMHeadphoneMotionManager — IMChew research: 91% accuracy; competitor Ododok exists but tiny), monetization ladder (rec: free + $2.99/mo Pro vs TJ's $1.99 instinct — DECISION OPEN; employer Pro-seats as $0-PEPM wedge; funnel to assessment = real engine), hardware affiliate strategy (Apple = App Store featuring not partnership; challenger earbud brands = real co-marketing target, co-branded bundles). Native iOS is a deliberate exception to the Vite-PWA rule (CMHeadphoneMotionManager is iOS-native only). NOTHING BUILT app-side. TJ open decisions: pricing model, title lock, iOS exception approval.

## ▶ PRIOR QUEUE (2026-08-05)

**STATUS 2026-08-05: BRAINSTORM DELIVERED → `docs/plan/employer-edition-brainstorm-2026-08-05.md` — awaiting TJ review.** Covers: one-source/two-renders book mechanics (`render.py --edition` + `<!--ed:-->` markers, mens output byte-identical), chapter-by-chapter delta map (Ch1/3/7/11/13/17/18 + "For the Employer" appendix + preface = canonical disclaimer line), subtitle candidates, /employers page skeleton ($0-PEPM wedge + HR-report-as-product-shot), neutral assessment Q18 + org-code tenant tagging, Logbook Workplace Edition (baseline #05 neutral + workday boxes), Phase-1 HR report = emailed aggregate PDF (min-cohort suppression ~10), build order (book → /employers → enrollment pipe → Logbook → report), 7 open decisions (sub-brand?, exact-$0?, employee pricing vs discounts-killed rule, pilot target, Amazon listing?). Supersedes draft's separate-brand/URL + $2–5 PEPM + B2B-billing-gap items. NOTHING BUILT.

**STATUS 2026-08-05 (part 2, TJ direction): FRONT-MATTER SPEC + RESEARCH DELIVERED → `docs/plan/employer-edition-front-matter-spec-2026-08-05.md`.** Workplace edition = TWO-AUDIENCE book (front sells the employer, body serves the employee). Dedication/foreword CUT; Personal Note trimmed ~8pp→2pp and moved after the business case; page 1 = "The Punchline" bullet page (drafted); new Ch1 Cognitive-Performance-Is-Job-Performance / Ch2 What-Doing-Nothing-Costs / Ch3 Why-This-Costs-You-Nothing; "motivate men/99%" line demoted into the author origin story. 3 parallel research streams captured w/ sources + staleness flags: employer burden (KFF $26,993 family premium 2025, employer share ~$20K; Mercer 6.5%/Aon 9.5%/WTW 9.1% for 2026; CDC 90%-of-spend; IBI $575B/1.5B days; RAND sleep $411B; Harvard insomnia $2,280/employee; ADA diabetes $12,022; Greenberg depression $16,854; NSC fatigue $1,200–3,100; Whitehall II decline-starts-at-45; 55+ = ~24% of workforce), ROI truth (Baicker 2010 6:1 dead → Song/Baicker JAMA 2019+2021 + Illinois QJE 2019 null; selection effect $1,384; RAND/PepsiCo disease-mgmt $3.78:1 vs lifestyle $0.50:1; incentives +20pp w/ diminishing returns >$100–200 = empirical backing for TJ's small-incentive instinct; retention 33–200% of salary; CoreHealth $3.75–5.40 PEPM = the wedge), cognition↔performance (Schmidt-Hunter r=.51/.58 w/ Sackett 2022 downward revision — print "among the strongest," never "the single strongest"; Dawson & Reid 17-19h awake ≈ BAC 0.05; **US POINTER JAMA 2025 structured>self-guided = the book's most important citation**; resistance-training + visceral-fat + gut-brain + perceived-organizational-support carryover evidence). PITCH LINE: "wellness programs don't fail because wellness doesn't work — they fail because employers pay clinical prices for non-clinical products." ALSO SPEC'D (TJ raised): prevention/screening ladder — free (MindSpan + ConnectedMind) / insurance-covered (USPSTF A/B incl. depression screening, $0 cost-share) / cash-pay HSA-FSA (PGx + advanced labs). **PGx: do NOT bill insurance — only ~46% of PGx claims reimburse, 8 of 12 payer policies cover ≤10 drug-gene pairs; cash-pay HSA/FSA on the existing Stripe rail.** Employer-paid screening rejected as default (breaks $0 wedge + ERISA exposure). NOTHING BUILT.

**STATUS 2026-08-05 (part 3, TJ correction — IMPORTANT): THE BUSINESS CASE NEVER GOES IN THE EMPLOYEE'S BOOK.** TJ: employees seeing the cost/savings data will conclude the employer enrolled them to save money, not to help them. Correct, and empirically backed — Nishii/Lepak/Schneider (Personnel Psychology 2008): employee ATTRIBUTIONS about why management adopted a practice drive commitment/satisfaction; wellbeing-attributions build commitment, cost-reduction attributions don't. Handing employees the ROI chapter writes the cost-reduction attribution for them and destroys the retention effect that is the employer's own best argument. → **THREE artifacts now: (1) men's edition unchanged, (2) workplace EMPLOYEE edition — de-gendered, ZERO financials, opens with a warm "Your company opened a door" page (guardrail: never "invested in you"), Personal Note stays near-full length, (3) THE EMPLOYER BRIEF — NEW separate ~20–30pp non-book asset (`docs/employer-brief/`, NOT off _MASTER.md, never in an employee's hands) carrying the Punchline page + Letter to the Employer + the 3 business-case chapters + screening ladder + privacy page.** Brief doubles as /employers page content + speaking leave-behind + pilot follow-up PDF. Deliberate crossover: the Brief TELLS the employer we never show their people the cost argument (trust-builder + filter). Book editions lock still holds (2 editions off the master); Brief is not a third edition. REVISED BUILD ORDER: Employer Brief first (~25pp new writing, fastest, sells everything else) → workplace employee edition (now a LIGHTER lift — delta map + short front matter, not 35–45pp of business case) → /employers page → enrollment pipe → Logbook workplace edition → HR report generator. Also stale-number guardrails for print: never "presenteeism = 10× absenteeism" (2–3× defensible); never "the single strongest predictor" of job performance (Sackett 2022 revision) — use "among the strongest, largest in complex/managerial roles".

**ORIGINAL QUEUE ENTRY: employer/employee edition of *Begin with the End in Mind*** + corresponding website / app / Logbook changes for the workplace target market. Build ON TOP of the existing corporate-wellness vertical draft (docs/plan/corporate-wellness-vertical-draft.md; memory: project_corporate_wellness_draft). Book source: docs/book/draft/_MASTER.md (v17). Logbook source: docs/cohort-workbook/draft/_MASTER.md.

**DIRECTION SET 2026-08-05 (TJ + Fable aligned, pre-brainstorm):**
- TJ's intent: blend corporate approach using everything already built; serve men / women / everyone / employers from one engine. TJ floated a 4-choice homepage; Fable recommended AGAINST a chooser homepage → **Hims/Hers pattern instead**: my4mlife.com stays the men-first flagship untouched; NEW `/employers` front door for the corporate vertical (the de-gendered "everyone" surface); a women's door is a later Hers-style move. TJ to confirm in brainstorm.
- Employer model: **$0 (or near-$0) PEPM as the wedge vs CoreHealth-class competitors** — employees become a company cohort (Protégé mechanics), revenue from existing product/service menu (commerce + Rx), improved and expanded. MindSpan Score + assessment data = the HR outcomes-reporting product.
- Book: **TWO editions only** — current men's edition (unchanged) + one workplace/everyone edition (de-gendered voice, cognitive-performance-is-job-performance framing, employer cohort structure), both from the master source. Not four.
- Canonical disclaimer line (from TJ's tested Facebook post): "I wrote this book to motivate men because they're historically not good at prevention — but 99% of it applies to everyone." Goes in talks, book preface, employer pitch.
- This deliberately amends the men-only HARD commit at the distribution layer (new audiences get their own doors); the men-first flagship voice is NOT softened.

## ⚡ 2026-07-13→14 SESSION LEDGER (Fable) — 20-question assessment + ambassador draft

**20-QUESTION MINDSPAN ASSESSMENT LIVE (spec: ~/Documents/MindSpan-20Q-Assessment-Spec-for-ClaudeCode.md):**
- **Question set:** 20 items grouped by pillar (Mind 6 / Muscle 4 / Mitigate 9 / Motivate 1), 0–5 each, total /100. Bands: 0-15 Sharp / 16-35 Early drift / 36-60 Time for a plan / 61-100 Act now. **Dental folded into #3 → "Hearing, vision & dental"** (TJ 2026-07-14 — oral microbiome = front door of gut-brain axis; keeps format at 20 without diluting gut). Legacy ids preserved for the 8 carried categories (lambda RX_MAP + app factor map keep working). New canonical data: `website/src/data/audit-questions.ts` (AUDIT_PILLARS, DIAGNOSED_QUESTION, AUDIT_BANDS, AUDIT_BONUS_BY_ID) — mirrored in assessment.astro inline script.
- **Ranking (TJ locked):** gut +3, weight +2 (bonus forfeited at raw 0); ties break by question order; **already-diagnosed = Yes/No FLAG outside the audit** — never ranked/scored, transmitted as `already-diagnosed: 0|5` inside scores for downstream compat, Yes → regen-medicine banner on results + rx-rec in email.
- **On-screen results (reviewer feedback via TJ):** score /100 + band + top-3 with /solutions links render immediately on submit — no email wait. Email now also carries a **pillar-grouped table of all 20 scores** (audit-complete `buildBreakdownCard`, payload: breakdown/totalScore/band).
- **ConnectedMind module (results-side, outside audit):** wired per spec (prominent if mood ≥3 or diagnosed=Yes, else quiet link) but **HIDDEN until TJ supplies the consumer URL** — set `CONNECTEDMIND_URL` in assessment.astro (no-coming-soon rule; no dead buttons). App factor 'Mental health & mental wellness' already tagged "Connected Mind".
- **App synced:** data/audit.ts → 21 categories (20 + flag); renderer selectTop3 new rules; AUDIT_ID_TO_FACTOR_NAME extended (mood→Mental health, hearing-vision-dental→Poor dental health, pain-injury→Injury history, bp/sugar/ldl→Excess body fat, social/purpose→Social isolation; smoking-nicotine BLANK — no factor yet); `auditTotals()` scale-aware (/50 legacy vs /100 new, diagnosed excluded); band thresholds percent-based; "10-category" copy swept. localStorage key bumped public-assessment-v1→v2.
- **Sitewide copy sweep:** all "10 questions / 5 minutes" → "20 questions / about 7 minutes" (index ×5, SolutionPage, about, privacy, thank-you, products ×3, fast-start, bmi JSON-LD, go/gut-repair). Rx-page "Five minutes, from your phone" untouched (describes rx questionnaire).
- **E2E VERIFIED LIVE:** browser-driven full run (20 answers + No) → on-screen 44/100 "Time for a plan" + top-3 Gut/Weight/Sleep exactly as computed → Contact row (21 intakeAnswers keys, top3, protege) → results email sent → **found + fixed pre-existing bug: randomPassword could miss a symbol → InvalidPasswordException → Cognito seed silently failed for some real signups** (fixed in audit-complete + protege-signup, redeployed, re-verified user creation). Test identity fully cleaned (Cognito + Contact + Users).
- **Deployed:** website, app.my4mlife.com, audit-complete, protege-signup. One test run polluted PostHog assessment funnel (~1 event set, 2026-07-14).
- **AMBASSADOR PROGRAM DRAFT (do NOT build):** `docs/plan/ambassador-program-draft.md` — subscription-qualified residuals (Ambassador wk13-52 25% / Graduate yr1+ 30% proposed), Protégé/Ambassador/Graduate timeline redefinition, event-discount placeholders, AI back office. Awaiting TJ review. Legacy /referral page ($50-per-consult) must die when this builds.

**OPEN:** TJ: ConnectedMind consumer URL → one-line switch to go live · ambassador draft review · paperback/hardback Amazon URLs · $149 order test · KDP v16 upload. Book appendix still prints the old 10-question assessment (update at next book rev). Smoking factor missing from app factor catalog. Nurture queue got 2 test messages for a deleted contact (worker will warn + no-op).

## ⚡ 2026-07-10 SESSION LEDGER (Fable) — tidy-up sweep (TJ delegation: "I'll work on 1 and 2, you take the rest")

**SHIPPED & LIVE (all committed/pushed/deployed):**
- **Newsletter capture LIVE (was a black hole).** `lambdas/lead-capture` rewritten as merge-upsert: `Contact.newsletter=true` + `newsletterSource` + `newsletterAt`, all creation fields `if_not_exists` (never downgrades a Protégé/customer row); CORS allowlist; deployed via new full `lambdas/lead-capture/infra/deploy.sh` (role scoped to logs + `dynamodb:UpdateItem` on Contact only). Route `POST /api/lead-capture` + OPTIONS on API v9svm8ds74 — live-verified end-to-end (test row created, checked, deleted). `EmailCapture.astro` now POSTs `{email, source}` there IN ADDITION to the drtj notify email. **Subscriber query:** scan Contact for `newsletter=true`.
- **/weekly-picks page LIVE** (`website/src/pages/weekly-picks.astro`) — the hosted tagged-Amazon-links page every Wednesday email must link to (HARD RULE: no tagged links in email bodies). Data-driven: edit the `WEEK` object → rebuild → deploy. First edition: pantry staples + protocol staples (6 tagged links), equipment cross-link, EmailCapture signup band (source `weekly-picks`), Associates disclosure.
- **ED early-signs sweep DONE (site).** ⚠️ LESSON: `oneliner` prop is NOT rendered on `compact` SolutionPage — put copy in visible body. ED canary now in: pillars/mind cognitive card, solutions/cognitive Why-This-Matters list (+ link to /solutions/erectile-dysfunction), solutions/hormones why-list ("bedroom goes quiet first"), low-T blog symptom list. Book (Ch7 + glossary + closing) and workbook (§1 + §9) already carried it. All live-verified post-invalidation.
- **Founder shoot list delivered:** `docs/design/founder-shoot-list.md` — 12 shots, brand grade for the photographer, 40/25/15/10/10 coverage math, A/B plan. TJ books the photographer.
- **Per-route API throttling applied** via new `infra/api-throttling.sh` (idempotent): request-otp/audit-complete/protege-signup/send-app-link = 1 rps burst 3; contact-form/lead-capture/Stripe/patient-record-intake = 2 rps burst 5; stage default stays 10/50. WAF + CAPTCHA still open (cost call for TJ).
- **Old Desktop repo copy DELETED** after final sweep. Recovered first (byte-verified into new repo): `.claude/settings.local.json`, `infra/clientportal/.state.env`, `infra/website/.state.env`, `.secrets-local/admin-demo-auth-password.txt`. Remaining untracked were iCloud "… 2.*" conflict dupes — discarded. Symlink `~/Desktop/Development/LDRGLPRx → ~/Development/LDRGLPRx` intact.
- **(Prior turn, this session:) Programs menu fixed** — dead Buy-the-Book link removed; 3 book formats (Ebook/Paperback/Hardback-for-cohorts) all → Amazon dp/B0H7FJRHXC, no prices (TJ choice); Buy-the-App + Cohort Workbook placeholders removed.

**OPEN / NEXT:**
1. TJ's own tasks: live $149 order test → refund · KDP v16 upload (on his Desktop).
2. **Split book format links** when TJ provides paperback + hardback Amazon URLs (all three currently → the Kindle ASIN page).
3. Wednesday email workflow: first real send should link to /weekly-picks; weekly edit = `WEEK` object in weekly-picks.astro.
4. Logbook v1 full build · homepage flagship Biome band · contextual gut links in services pages · Search Console Rx-term check · ~15 long-tail solution images · blog headers from images/editorial/ · WAF/CAPTCHA.

## ⚡ 2026-07-07→09 SESSION LEDGER (Fable) — audit sweep + measurements + gut-repair guide

**SHIPPED & LIVE this session (all committed/pushed/deployed):**
- **Red/green audit FULLY CLEARED (44 findings).** Multi-agent audit (5 red finders + adversarial verifiers + green team) → 44 confirmed (5 crit / 16 high / 13 med / 10 low). ALL fixed + deployed across website, app, 6 lambdas, 2 AppSync resolvers. Punch list: `docs/audit/red-green-2026-07-07.md`. Criticals: rx SetupIntent re-confirm trap (all 5 questionnaires), charge-on-approval double-charge (Stripe idempotency keys + payment-status guard), stale-v1 welcome PDFs (env vars fixed + verified live), upsertMyProfile privilege escalation (resolver denylist, verified via `aws appsync evaluate-code`), unauth PHI overwrite (merge not blind Put). Program engine now consistent: signup-week anchoring everywhere, partial-first-week Move fairness (`effectiveTarget`), DST-safe `calendarWeek`, retired-id read aliasing, reactive PWA clock, unified grid/Move/score week window.
- **Weekly measurements + morning routine (TJ 2026-07-08).** Dashboard "Today's readings" card (sys/dia/pulse/SpO₂/weight/waist) → `measure-*` Adherence rows w/ numeric `value`; dashboard charts each **week's AVERAGE across all 12 weeks** (sparkline + delta since week 1). Morning routine restored: daily tape row + month dots; weekly aggregate = day-count. New `weeklyAggregate(entries, actionId, anchor, 'average'|'count')` in program.ts (16/16 tests). Legacy single-value vitals table removed. `measure-*` + `morning-routine` in recordAdherence allowlist (resolver deployed).
- **Fast Start Guide to Gut Repair (TJ 2026-07-08).** Standalone 6-page PDF (`docs/guides/fast-start-gut-repair/` — HTML source + PDF), gender-neutral, OTC dosing (Biome NS Ultra 8-ingredient table, 1 scoop 8-12oz water WITH/after first meal) + Rx (oral BPC-157 250–1000mcg physician-set, 4-wk cycle, concurrent) + 7-day fast start + 3-path CTA page + full disclaimer. Live at `s3://my4mlife-digital-fulfillment/fast-start-gut-repair.pdf`. **AUTO-EMAILED with every Biome NS purchase** (order-handler `GUT_REPAIR_GUIDE`, best-effort — never fails the order; 13/13 tests). LP CTA live on `/go/gut-repair`: "✓ Free Fast Start Guide… emailed instantly with every order."
- **Refund policy** fixed: app access = free for Protégé, no subscription.

**OPEN / NEXT (priority order):**
1. **Gut-repair singular repositioning** (TJ's #1, approved to build). Strategy: memory `project_gut_repair_singular_positioning`. Plan: homepage hero leads with gut-repair-for-cognitive-repair; demote GLP-1/testosterone/peptides/regenerative from top-nav (`website/src/components/Navbar.astro` ~lines 84-89, the 5 `nav-rx-item` links) into the **Services** mega-menu as a new "Prescription Therapies" section — KEEP crawlable (SEO: net neutral-to-positive if pages stay built + footer-linked + real `<a href>` + contextual body links; pull Search Console split before finalizing). Homepage hero (`index.astro` ~80-112) still 5-condition framing → rewrite. NOT started in files.
2. **ED early-signs sweep** — add ED to every "early signs of decline" list across site/app/book (homepage founder quote done). Memory `project_ed_canary_thesis`.
3. **Founder photo shoot list** (`docs/design/founder-shoot-list.md`) for founder-hero A/B vs boardroom hero.
4. Audit infra follow-ups (not code): rate-limiting/WAF on public `/api`; CAPTCHA.
5. Long-tail: ~15 solution-page images; blog headers from `images/editorial/`.

**PROCESS NOTES:** (a) LOCKED — stay on Fable, never suggest model switches (memory `user_model_preference_fable`). (b) Background `Agent` subagents stalled repeatedly this session (600s watchdog) — prefer inline work. (c) `infra/clientportal/cdk` needs `pnpm install --ignore-workspace` before `cdk deploy`. (d) Deploy scripts prompt each run — consider allowlisting.

## ⚡ 2026-07-06→07 SESSION LEDGER (Fable) — funnels + app v2 + shakedown
**⚠️ CRITICAL LESSON — repo move stranded untracked files.** `apps/clientportal/.env.local` (VITE_APPSYNC_URL etc.) and `website/.env` (PUBLIC_LEAD_CAPTURE_API_URL) never moved from the old iCloud copy — app deploys on 07-06 shipped with NO API address (every call failed client-side; zero AppSync traffic; app fell back to localStorage ghosts). BOTH files recovered from `Desktop/Development/LDRGLPRx-OLD-DELETE-AFTER-VERIFY` and redeployed. **Do NOT delete the old Desktop copy without a fresh untracked-file sweep.**

**SHIPPED (2026-07-06→07):**
- **PostHog funnels LIVE:** 8 step events wired (assessment: started/questions_completed/contact_reached/submitted; rx: step_reached{1-6}/card_saved/submitted w/ category prop on all 5 questionnaires) + localhost guard on init (dev no longer pollutes prod data). Dashboard built via API: https://us.posthog.com/project/496350/dashboard/1804715 (assessment funnel + rx funnel breakdown-by-category, 30d rolling, 14d window). **A/B slate now unblocked.** TJ has personal API key `fable-funnels` (may delete/recreate).
- **App "Mission Control v2" — 12-week program engine + single-surface dashboard** (apps/clientportal): `lib/program.ts` = 12-Move ladder on 4M month arc (M1 MITIGATE / M2 MUSCLE / M3 MOTIVATE→MIND; W12 = retake assessment), program slot model 312, **MindSpan v2 program-paced scoring** (0.40 cumulative + 0.20 moves + 0.15 rolling-7d + 0.25 inverted risk — ring fills toward 100 across ~12 weeks; fresh member starts ~12-30). `MissionControl.svelte` replaced TodayView: ONE scrolling page (score hero w/ labeled drivers → Move banner w/ cohort line → tappable 7-day grid, **backfillable whole current week** → measurements trend tiles → month dots → 12-week bars → cohort attest (attest bumps weekUnlocked) → Move ladder). Mockups: docs/design/app-week-mockups.html (TJ chose Direction 2 + parts of 3 + gold fill ring).
- **Program targets (TJ locked):** eating window **5 of 7** (up to 2 off-days — breakfast w/ grandkids, walk 30 min after) · strength **3–4×/wk** · walks 2× · dailies = Biome NS Ultra + protein-first. W2 Move = window 5/7; W5 Move = strength ×3. Weekly score total 26; program total 312.
- **Weekly vitals strategy (memory: project_weekly_vitals_strategy):** every metric = baseline (pre-W1) + identical weekly slot ×12 + dashboard trend chart. Instrument = renderer "Weekly Measurements" card (weight/waist/sys/dia/pulse/SpO₂ — push-ups dropped, strength-trend card owns testing), single home on dash tab; MissionControl reads vitalsLog from `4m:workbook:*` localStorage for trend tiles.
- **Legacy renderer cleanup:** risk score display /200→**/50** (10 q × 5) + rescaled copy thresholds; "Welcome back" dash greeting removed; morningTracker (day-buttons/videos/cold-showers) + fastingDailyTracker + Circadian Anchor card + stale progress bars REMOVED (redundant w/ tape); **Month 1 supplements = Biome NS Ultra ONLY** — full stack (SleepRestore/OmegaCN/ArmorVita/NeuroBridge/MitoVita) parked in docs/plan/month1-supplement-stack-parked.md.
- **MindSpan Logbook (paper track):** genre locked — book=Field Guide, paper=Logbook, "shade the ring" self-scoring mechanic (12-segment ring, weekly score /26, thresholds 21 solid / 13 half). Sample week spread: docs/cohort-workbook/logbook/week-spread-sample.{html,pdf} + artifact. Full build AFTER app program locks; add measurements row + baseline page then.
- **Odyssey voyage theme locked** (memory: project_odyssey_voyage_theme): program = heroic crossing not chore list; nautical vocabulary, Greek references sparing; W12 retest = homecoming; ring = circle sailed home.
- **Website:** Graduate tier card removed from homepage (no-coming-soon; re-add when a cohort visibly earns it — note in code) · Protégé band single-card rework · book page count 280→**258** (homepage + welcome email lambda) · ED added to homepage founder-quote early-signs list ("and the bedroom goes quiet first") · founder portrait 340px · nutrition page philosophy-first rework · images-at-top rule applied.
- **TJ test-data wipe procedure (repeatable):** deleted Contact (4) + Users (7 incl. orphans) + Adherence (31) rows for drtj@my4mlife.com / mdspecialtygroup / tjshcacs / tmundheim / genesisregenerative identities. KEPT: Jager's rows, all Cognito users + Admins membership. Device side: iOS Settings→Safari→Advanced→Website Data→delete my4mlife (PWA icon delete does NOT clear storage; app signOut sweep only runs on a working build). PatientRecords had zero TJ matches.
- **New locked rules (memory):** no-alcohol imagery (feedback_no_alcohol_imagery) · weekly-vitals strategy · odyssey theme · ED in every early-signs list (sweep still pending beyond homepage).

**07-07→08 AUDIT FULLY CLEARED:** All 44 confirmed findings (5 crit / 16 high / 13 med / 10 low) fixed + deployed across website, app, 6 lambdas (charge-on-approval, patient-record-intake, protege-signup, audit-complete, create-checkout-session, order-handler) + 2 AppSync resolvers (upsertMyProfile, recordAdherence). Program engine: signup-week anchoring now consistent everywhere, partial-first-week Move fairness (effectiveTarget), DST-safe calendarWeek, retired-id read aliasing (ID_ALIASES), reactive PWA clock, unified grid/Move/score week window, 14/14 tests. Funnels: rx double-submit guards, step-event high-water-mark + total_steps, setup-intent try/catch, intake retry+telemetry, category alignment, assessment submit-on-success + contact dedupe. Lambdas: checkout sku/price validation, order-handler retry-safe fulfillment (deliverOnce markers), audit-complete server-derived contactId + server-stamped consent, recordAdherence actionId allowlist + no-future-date, protege-signup welcome-only-for-new-accounts. Website copy: ED alcohol image → couple-lapel, Graduate/tier cleanup (4 pillars+about+index CSS), protein 30→30-40g, window 5-of-7, no-coming-soon workbook price. Punch list w/ infra follow-ups: docs/audit/red-green-2026-07-07.md. **INFRA TODO (not code): rate-limiting/WAF on public /api; refund-policy 'active subscription' wording (TJ/legal).**

**QUEUED STRATEGY (not started, TJ 2026-07-07):** gut-repair singular positioning — see memory project_gut_repair_singular_positioning. Lead brand as THE cognitive-repair solution via gut repair; demote GLP-1/peptides/TRT under "Services"; only gut-repair gets top-nav landing page; flagship = Biome NS Ultra + Rx. Build AFTER shakedown/audit perfected.

**07-07 RED/GREEN AUDIT (Fable multi-agent, 5 red finders + verifiers + green team):** 44 findings confirmed, 5 refuted → docs/audit/red-green-2026-07-07.md. **All 5 CRITICAL fixed + deployed:** (1) rx SetupIntent re-confirm trap (Back→Next after card save bounced user forever, corrupted funnel) → `if(paymentMethodId)return true` guard in all 5 questionnaires; (2) charge-on-approval double-charge (no idempotency key, non-atomic state) → deterministic Stripe idempotencyKeys + payment-status guard; (3) protege-signup welcome email shipped STALE v1 book/workbook → correct S3 keys in code fallback + deploy.sh env vars (verified live); (4) upsertMyProfile privilege escalation (any user self-set tier/subscription/stripeCustomerId) → resolver denylist, verified via appsync evaluate-code; (5) patient-record-intake unauth PHI overwrite (public endpoint keyed by uuidv5(email), blind Put wiped cardOnFile/consents) → merge UpdateCommand + welcome-email XSS escape. **STILL OPEN: 16 HIGH / 13 MED / 10 LOW** (biggest: program-math week-anchor edge cases incl. Move-1-impossible-after-Monday-signup, more retired-adherence-id writers, rx double-submit + funnel double-fire, order-handler retry no-op, website copy drift [protein 30g, window daily, page count, alcohol wine glasses on ED page, Graduate/tier leftovers]). NOTE: infra/clientportal/cdk is NOT in pnpm workspace — needs `pnpm install --ignore-workspace` before cdk deploy (repo-move casualty).

**07-07 SHAKEDOWN FIXES (deployed):** program clock now anchors to SIGNUP week via profile.createdAt (programAnchor/calendarWeek in program.ts — early attest can no longer shift week 1 into the past); Moves ladder shows per-week Move completion (✓/x-of-y) not adherence %; rolling 7-day covers 3 dailies; Mitigate top-3 auto-fills for ALL 10 audit categories (AUDIT_ID_TO_FACTOR_NAME complete); **Biome NS Ultra = WITH/immediately after first meal** (memory project_biome_timing_rule; ingredient list removed from app; Month 1 = Biome only); THIRD duplicate logging path killed (legacy w1WeekdayRow ids mitigate-biome-ns/mitigate-eating-window/muscle-strength → pointers to dashboard tape; orphan rows migrated/cleaned for TJ's test acct 410b3580…). TJ clean-run test identity: tjmundheim@genesisregenerative.com ("TJm Test").

**STATE AT HANDOFF:** TJ mid-shakedown of the rebuilt app (was retesting as a fresh Protégé; single-surface build deployed but not yet re-verified by him after his Safari-data clear). Tests: 111 pass + 7 pre-existing env failures (client/triggers/AuthGate — see memory). All payment lambdas still LIVE mode.
**OPEN / NEXT:** TJ re-verify app (fresh signup → tape taps → attest → measurements entry) · legacy week 1-4 pages still carry curriculum/reflections/strength/cog-training — decide keep-vs-fold into program surface · logbook full build (after program lock) · founder shoot list (docs/design/founder-shoot-list.md pending) → hero A/B via PostHog · ED early-signs sweep (site/app/book) · /weekly-picks + newsletter list · long-tail solution-page imagery (~15) + blog headers from images/editorial/ · delete old Desktop repo copy ONLY after untracked sweep · KDP v15 upload (TJ) · live $149 order test (TJ).

## ⚡ 2026-07-05→06 SESSION LEDGER (Fable) — imagery pass — read this first
**SITEWIDE PHOTOGRAPHY SHIPPED (TJ generated in Midjourney, Fable reviewed/placed/deployed):** 28 images across 27 pages — homepage hero (boardroom dawn) + all 5 /rx pages + all top-8 master categories + 4 pillars (mitigate got hero-bg) + /consult + stress/alcohol/morning-routine/purpose-goals + sauna/cold-plunge. All at TOP of page, caption below (TJ rule). Production line: TJ runs prompts from `docs/design/midjourney-prompts.md` in order → Fable reviews (hands/logos/text/grade), optimizes ~1800px JPEG q80, places per `docs/design/imagery-map.md`, deploys. Old off-brand pool DELETED (survivors → `images/editorial/` for blog headers).
**NEW LOCKED RULES:** (1) **No alcohol imagery** anywhere — even "untouched glass" metaphors; social scenes show iced/green tea (memory feedback_no_alcohol_imagery). (2) **Images at top of page**, caption directly below. (3) **ED in every early-signs list** (homepage founder quote done; site/app/book sweep PENDING — memory updated in project_ed_canary_thesis). (4) New genres: partner/attraction (tasteful admiration) + product-mood (protocol as luxury object — TJ inventions: magnesium bedroom, relabeled vials, green-tea still life).
**ALSO:** Nutrition page reworked philosophy-first (affiliates OFF public site, 30→30–40g fixed, 9–6 window added, insulting-behavior section). Founder portrait 340px on homepage. Membership.astro discovered to be a 301 → purpose-goals got the cohort image.
**APP REWORK SHIPPED 2026-07-06 (Mission Control v2, TJ-approved Direction 2 from docs/design/app-week-mockups.html):** dashboard = results only (gold ring fills toward 100 across the 12-week program; MindSpan v2 in lib/program.ts = 0.40·cumulative + 0.20·moves + 0.15·rolling7d + 0.25·(100−risk)); Week surface = 7-day tape grid + weekly Move + cohort line; 12-Move ladder on the 4M month arc (W12 = retake assessment); attest advances weekUnlocked. MissionControl.svelte replaced TodayView (file kept, unmounted — its "Why" expanders/affiliate links/bonus targets NOT yet ported). PostHog funnels LIVE: events on assessment + 5 rx questionnaires, dashboard us.posthog.com/project/496350/dashboard/1804715, localhost guarded.
**OPEN:** port TodayView "Why" content into Week surface (TJ call); founder shoot list (docs/design/founder-shoot-list.md, pending) → founder-vs-boardroom hero PostHog A/B; ED early-signs sweep (site/app/book); ~15 long-tail solution pages need images; blog headers from editorial/ pool; PostHog funnels + /weekly-picks still queued from last ledger.

## ⚡ 2026-07-02→05 SESSION LEDGER (Fable) — read this first
**REPO MOVED:** now at `/Users/thomasmundheim/Development/LDRGLPRx` (out of iCloud; symlink at old Desktop path; old copy at Desktop/Development/LDRGLPRx-OLD-DELETE-AFTER-VERIFY — delete after TJ verifies a clean session). Memory copied to the new project dir.

**SHIPPED & LIVE this session (all committed/pushed/deployed):**
- **App "Mission Control" redesign** (app.my4mlife.com): --mc-* tokens + self-hosted Playfair/Inter; TodayView="Daily Brief" w/ **MindSpan Score** hero (lib/mindspan.ts, 27 tests; score=0.45·adherence+0.35·(100−risk)+0.20·streak/14; mounted at top of dash tab); PatientsAdmin="Care Console" (triage lanes, waiting-age, stepper, **charge-confirm gate** = only path to chargeEncounterAdmin, audit trail); retry toasts; branded PWA icons.
- **Messaging spine sitewide** (TJ granted full authority): category claim "The first brain-healthspan platform for men" (gold kicker; FEAR headline restored as hero h1 per TJ) · MindSpan definition strip · CTA verb "Get your MindSpan baseline — free" · MindSpan tie-in line on all 33 solution pages · book v15 + workbook v4 name the score (S3 fulfillment refreshed; **TJ manual: KDP interior re-upload v15**).
- **PostHog LIVE** both surfaces (key phc_qZQ…EYbY): website full (autocapture+replay); app RESTRICTED (pageviews only, no replay/autocapture — PHI, PostHog has no BAA; documented in index.html).
- **/go/gut-repair LP** (template for all /go/*): hideChrome, men-first; Biome NS Ultra **$149 one-time / $129/mo sub** live Stripe checkout w/ US shipping collection; Rx panel full formulary (BPC-157+L-Glutamine+Aloe, bold custom-dosage line); order email → drtj@my4mlife.com (order-handler-core, 13 tests). **TJ pending: live $149 order test → refund.**
- **Enterprise website pass:** How-It-Works band + TrustBand (homepage+5 rx) · sticky mobile CTA (funnel-gated) · minimal Pagefind search (/go/* excluded from index) · enterprise footer · 46 pages navbar-clip/mobile fixes (incl. assessment sticky progress bar) · rx heroes offset · gut LP hero color fix.
- **Amazon affiliate hygiene:** disclosures normalized/added; HARD RULE: no tagged links in emails (email→hosted /weekly-picks page pattern; page not built yet); prices "approximate" qualifier; Kindle link (dp/B0H7FJRHXC) untagged, beside book covers (navbar button removed per TJ).
- **Strategy locked:** Lifeforce analysis → 3 moves (no cold T marketing; T=finding not product; invert any JV: small T-clinic feeds US, flat papered marketing fee, no % splits). MindSpan = category moat.

**OPEN / NEXT:** TJ: live order test; KDP v15 upload; Midjourney images (prompt set delivered in transcript 2026-07-05 — regenerate on request; navy/gold grade, men 50s-60s, face-averted). Build-next: PostHog funnels (assessment + rx) then A/B slate (fear-vs-destination hero #1); /weekly-picks page + newsletter list-building (EmailCapture currently only emails drtj@my4mlife.com — NO subscriber list is stored anywhere; wire Contact.newsletter flag); delete old Desktop repo copy after verify. Email routing rule: drtj@my4mlife.com = all internal notifications, NEVER public-facing.

## 0. Orientation
**My4MLife** is an AI-operated telehealth + commerce + lifestyle company. Mission (TJ verbatim): help men optimize for "the best mind possible until your last day of life" — cognitive longevity through the final years. Brand wordmark **My4MLife** (exact casing). Tagline **"Begin with the end in mind."** The framework is the **4 Ms — Mind, Muscle, Mitigate, Motivate** (Mind is the destination; you run the work Mitigate→Muscle→Motivate→arrive at Mind). Repo dir name `LDRGLPRx` is legacy; the brand is My4MLife.

Business model = **freemium**: the assessment makes you a **Protégé** (free: app, book, workbook, weekly Zooms, cohort). Monetize via **member-priced products** (Amazon-affiliate OTC bridge now; white-label later) and **direct-buy Rx** (GLP-1, testosterone/ED, leaky-gut, peptides, regenerative). Operator = Dr. TJ Mundheim, solo, non-technical, AI-first ops.

## 1. Repo, access, conventions
- **Path:** `/Users/thomasmundheim/Development/LDRGLPRx`
- **Remote:** `git@github.com:TJMundheim/LDRGLPRx.git`
- **Git rule:** single branch **`main`**, no feature branches, no worktrees. Commit + push directly to main.
- **Package manager:** `pnpm` only. Apps = Vite; websites = Astro; lambdas = esbuild, thin (<100 lines, single responsibility).
- **Deploys:** always via a `deploy.sh` script (IaC) — never manual console. Scripts live in `infra/` or alongside the resource.
- **AWS:** region **us-east-2**, account **879696522760**.

## 2. Layout
```
website/        Astro marketing site → my4mlife.com  (deploy: website/deploy.sh)
apps/clientportal/  Svelte 5 (runes) + Vite PWA → app.my4mlife.com (deploy: apps/clientportal/deploy.sh)
lambdas/        23 AWS Lambdas (esbuild) + lambdas/_shared/* packages, each with infra/deploy.sh
infra/clientportal/cdk/   AppSync GraphQL API + DynamoDB data-stack + auth (CDK; `npx cdk deploy ApiStack`)
infra/{dynamodb,sns,sqs,cloudwatch}/   other IaC deploy scripts
docs/           book, cohort-workbook, products, legal, HANDOFF.md, planning
```
Run locally: `pnpm -C apps/clientportal dev` (app), `pnpm -C website dev` (site).

## 3. Architecture / infrastructure
- **Marketing site:** Astro static → S3 + CloudFront (my4mlife.com). Forms POST to HTTP API `/api/*`.
- **App (clientportal):** Svelte 5 PWA → S3 + CloudFront (app.my4mlife.com). Talks to **AppSync GraphQL** (`clientportal-api`, id `v2cm3ggkafh7rhrujk4fkqe6gm`) via typed wrappers in `apps/clientportal/src/lib/api/operations.ts`.
- **Auth:** Cognito user pool **us-east-2_kIpKnr17R**, passwordless **email-OTP** custom-auth. Admin gate = Cognito **Admins** group. Admin user: **drtj@my4mlife.com** (already in Admins). NOTE: drtj@essentialmanage.com is the CLI email, NOT an app account.
- **HTTP API** (lambda REST routes `/api/*`): id **v9svm8ds74**.
- **DynamoDB tables:** Users, Contact, Events, EventRSVPs, Adherence, PatientRecords, DiscoveryResponses, IntakeForms, Outcomes, Programs, WeeklyContent, AdminQueue, AppConfig, TierCatalog, Touchpoints.
- **Payments:** Stripe. Keys in Secrets Manager `all-stripe-keys` (via `@my4mlife/stripe-client`). **All payment lambdas are in LIVE mode** (charge real cards). Modes: create-setup-intent (card capture) = live, create-checkout-session = live, charge-on-approval = live, order-handler resolves mode per-event.
- **Email:** Mailgun via `email-sender` lambda; recipients in Secrets Manager `form-recipients`.
- **HIPAA:** all PHI-bearing AI calls go through **AWS Bedrock** (never @anthropic-ai/sdk in prod lambdas — AWS BAA covers it). No PHI in SMS. Consent timestamps stored.
- **Digital fulfillment:** S3 `my4mlife-digital-fulfillment`. Keys the welcome email links to: `begin-with-the-end-in-mind.pdf` (book) + `the-logbook-month1.pdf` (logbook; `cohort-workbook-month1.pdf` kept for already-sent emails). Both are served as plain public URLs (no presign) via bucket policy — **the policy lives in `infra/digital-fulfillment/deploy-bucket-policy.sh`; re-run it after any key add/rename** (2026-09-04 incident: logbook rename left the new key out of the policy → AccessDenied for new Protégés). **STANDING RULE: re-upload BOTH logbook keys on every book/logbook change** — currently serve book v20 + logbook v7 (2026-09-04: v6 = gender-specific sweep to book-v20 parity — 'Who This Logbook Is For' page, Week 3 = 'Hormones and the Canaries' with women's 5.2b/5.3b perimenopause track + MHT stack entry, duplicated front-matter removed; v7 = Part 1 Exercise 4 baseline + §9.1 reference regenerated from the live 20-question MindSpan assessment via `docs/cohort-workbook/gen-assessment-ref.py` — RE-RUN that script + render after ANY edit to website/src/data/audit-questions.ts; 154pp; source docs/cohort-workbook/draft/_MASTER.md, chapter files 01-09 are stale copies). Same day: 4 men-only wordings fixed in audit-questions.ts (Q17 hormones note, Q18 sexual-function prompt/guide/note now sex-inclusive, Q10 pain note, Q20 purpose note) — ids/scoring untouched, website deployed.

## 4. The two funnels
**A. Assessment → Protégé (free).** `/assessment` (website) → `audit-complete` lambda: derives contactId, ensures Cognito user + seeds UserProfile, stores consent, and emails a welcome (top-3 results + book PDF link + workbook PDF link + app link). Member then uses the app (TodayView daily protocol, weekly Zooms, cohort).

**B. Direct-buy Rx.** `/rx/{weight-loss,testosterone-ed,leaky-gut,regenerative-medicine,peptides}` → multi-step `questionnaire.astro`: demographics/history/screening → **NPP + Patient Authorization consent** (required checkboxes, versioned) → **Stripe card capture** (SetupIntent, card SAVED not charged, Stripe customer created) → submit. Submit does two things: (1) emails TJ via `/api/contact-form`→email-sender; (2) persists a structured **PatientRecord** via `/api/patient-record-intake`. Coordinator then reviews in the app's **Patients** tab and, after the telemedicine doctor's OK, hits **Approve & charge** (charges the saved card, real money) and **Export clinical packet** to send to the provider.

## 5. The EMR / AI back-office (built + LIVE this cycle)
- **PatientRecords** DynamoDB table (PK contactId + SK: `record` / `encounter#<id>` / `audit#<iso>#<seq>`; KMS-encrypted; PITR). Shared logic: `@my4mlife/patient-record` (types + state machine + key helpers).
- **Encounter state machine:** `new → coordinator-reviewed → sent-to-provider → script-written → fulfilled|declined`; `declined → new` reopen allowed; fulfilled terminal. `visitType` = async default, audio-visual forced for testosterone-ed.
- **Lambdas:** `patient-record-intake` (persist), `charge-on-approval` (AppSync `chargeEncounterAdmin`, Admins-gated: ensures Stripe customer, charges one-time PaymentIntent or monthly Subscription off-session, writes Touchpoint, encounter→fulfilled), `export-clinical-packet` (AppSync `exportClinicalPacketAdmin` + partner shared-secret path; assembles packet w/ BMI, meds, consents; HTML summary to S3 + 7-day signed URL; card = boolean only).
- **Admin UI:** `apps/clientportal/src/lib/components/admin/PatientsAdmin.svelte` — list, detail, advance state, **Approve & charge** (amount $, one-time vs subscription, per-category prefill), **Reopen**, **Export clinical packet**.
- **Model:** async (store-and-forward) telemedicine is default; testosterone is the only audio-visual visit; care coordinator is live now, AI expected to take over triage later (confidence-gated).
- **Consult pricing:** soft-launch = free consult on 4 of 5 /rx pages; testosterone/ED $249.

## 6. Publishing (DONE this cycle)
- **Book "Begin with the End in Mind" — v14**, 6×9, 258pp. Source of truth = `docs/book/draft/_MASTER.md` (render: `python3 docs/book/render.py` → `_MASTER.html` → headless Chrome `--print-to-pdf`). De-branded (no product/affiliate/hardware names, no "RPA" → "regenerative therapies"; points to my4mlife.com), ends on the CTA, front-matter accuracy-verified, 3 QR codes (→my4mlife.com, segno).
- **KDP assets (all 6×9):** interior = v14 PDF (both bindings). Hardcover wrap `docs/book/cover/full-cover-hardcover-6x9.pdf` (14.369×10.417in, spine 0.795). Paperback wrap `full-cover-paperback-6x9.pdf` (12.831×9.25in, spine 0.581). Kindle: `docs/book/Begin-with-the-End-in-Mind-ebook.docx` (heading-styled for nav) + front cover `docs/book/cover/ebook-cover.jpg` (1600×2560). Upload files also copied to TJ's Desktop.
- **Workbook v3** (`docs/cohort-workbook/`, same pipeline, de-branded).

## 7. THIS-WEEK PRIORITIES (real non-friendly customer traffic is now flowing)
Order = **see it → prove it → don't let anything fall through → then build.**
1. **Turn on analytics.** PostHog is a placeholder key (`phc_PLACEHOLDER_REPLACE_BEFORE_LAUNCH` in `website/src/layouts/BaseLayout.astro`) → ZERO funnel data captured. Get the real project key, wire site + app, deploy. Gives page-URL funnels + session replay immediately. Optional next: ~8 custom events on the assessment + /rx questionnaires for precise in-form drop-off. (App is not instrumented at all yet.)
2. **One real card end-to-end, then refund.** Payments are live but only tested in Stripe TEST mode. TJ runs one real /rx card: capture → record in Patients tab → Approve & charge → packet export → refund. De-risks real money + PHI.
3. **Tighten the coordinator loop.** /rx submissions email TJ (works). Write a one-page coordinator runbook; optionally wire the EMR's own new-lead ping (the `coordinator-notify` invoke in patient-record-intake is currently a no-op — email-sender doesn't handle that kind).
4. **Failure visibility.** Daily glance at Stripe + Patients tab for stuck encounters; confirm OTP/welcome emails land (Mailgun); surface off-session card declines.
5. **Then** new features (AI-coordinator triage, dashboards, insurance/PEO vertical).

## 8. Known gaps / loose threads
- **PostHog placeholder** (see #7.1) — biggest live-ops gap.
- **EMR `coordinator-notify`** invoke is a no-op (email-sender lacks that kind); /rx form-email covers lead notification for now.
- **Hardcover 6×9 wrap** built to computed dims (14.369×10.417); verify against KDP's 6×9 hardcover calculator/previewer before final submit.
- **Cover PDFs** render 0.008in over on width (Chrome rounding) — within KDP tolerance; snap exact if KDP flags.
- **clientportal pre-existing test failures** (~7): client.test.ts, triggers.test.ts, AuthGate.test.ts — environmental Svelte5/happy-dom, not feature bugs. See memory.
- **App is not instrumented** and (per TJ) needs an enterprise-level visual pass — see §10 Fable brief.

## 9. Operational cheat-sheet
- **Admin login:** app.my4mlife.com, email-OTP as **drtj@my4mlife.com** → Admin → Patients/Proteges/Events.
- **Deploys:** site `bash website/deploy.sh`; app `bash apps/clientportal/deploy.sh`; AppSync `cd infra/clientportal/cdk && pnpm build && npx cdk deploy ApiStack --require-approval never`; a lambda `bash lambdas/<name>/infra/deploy.sh`.
- **Stripe mode:** set in each payment lambda's deploy.sh `STRIPE_MODE`; all currently `live`.
- **Fulfillment refresh:** `aws s3 cp <pdf> s3://my4mlife-digital-fulfillment/{begin-with-the-end-in-mind.pdf|the-logbook-month1.pdf|cohort-workbook-month1.pdf} --region us-east-2 --content-type application/pdf`. Then `./infra/digital-fulfillment/deploy-bucket-policy.sh` if any key changed.
- **Secrets Manager:** all-stripe-keys, form-recipients, export-clinical-packet-key.
- **Memory system:** durable facts in `~/.claude/projects/-Users-thomasmundheim-Desktop-Development-LDRGLPRx/memory/` (index = MEMORY.md). Read it for locked brand/product/architecture decisions.

## 10. FOR FABLE — app enterprise-level design review + mockups
**STATUS 2026-07-02 (Fable) — SHIPPED & LIVE:** Direction C "Mission Control" approved by TJ and DEPLOYED to app.my4mlife.com (commit 194ded33). Live: --mc-* design tokens + self-hosted Playfair/Inter, full dark navy/gold sweep (app.css, renderer.ts, ~30 components), TodayView = "Daily Brief" with **MindSpan Score** hero (lib/mindspan.ts — 0-100 = 0.45*adherence + 0.35*(100-riskLoad) + 0.20*streak/14; 27 unit tests; labs = v2 term), PatientsAdmin = "Care Console" (triage lanes, waiting-age flags, 5-node stepper, CHARGE CONFIRMATION GATE — single path to chargeEncounterAdmin, opus-verified — visible audit trail), retry toasts on failed mutations, branded navy/gold PWA icons. Tests 101 pass / 7 pre-existing env failures. Interactive reference comp: docs/design/mission-control-demo.html.
NEXT (messaging alignment, TJ directive "leave no gap"): website MindSpan copy pass (agent in flight at handoff time — homepage hero "The first brain-healthspan platform for men" + CTA "Get your MindSpan baseline — free" + per-solution MindSpan-tax lines; verify + deploy website/deploy.sh). Then: workbook v4 weekly MindSpan line; book v15 light-touch (name the score in Ch18 CTA, next printing — KDP re-upload is TJ-manual); PostHog key from TJ unlocks the A/B experiment slate (headline fear-vs-destination, CTA verbs, score-reveal gating, /rx ordering).

Original status note (superseded):  Review delivered + 3 mockup directions built and shown to TJ — `docs/design/enterprise-design-directions.html` (open in any browser; also published as a Claude artifact). Directions: A "Private Bank" (dark navy/gold statement), B "Clinical Atelier" (porcelain lab-report), C "Mission Control" (MindSpan-score data hero). Fable's recommendation: A's suit + C's MindSpan hero on the member home + B's restraint for clinical detail/packet. Introduces the **MindSpan Score** concept (composite brain-healthspan metric — adherence + assessment + labs — trending weekly) as the product spine. AWAITING TJ's direction approval; then: design-token layer → TodayView "Daily Brief" rebuild → PatientsAdmin "Care Console" rebuild (incl. charge-confirm dialog + visible audit trail) → instrumentation pass (PostHog in app, branded PWA assets, error surfacing).

Original brief (kept for context): TJ's ask: **review the app and produce mockup demos of ways to make it look more enterprise-level / premium.**
- **What/where:** `apps/clientportal` — Svelte 5 (runes) + Vite PWA, TypeScript. Live at **app.my4mlife.com** (log in with email-OTP to see it), or run `pnpm -C apps/clientportal dev`.
- **Two surfaces to elevate:**
  1. **Member (Protégé) app** — `TodayView.svelte` is the hub (eating-window, MorningTracker, SupplementCard, TrainingLog, ScoreButtons, WeekBanner, UpcomingZooms), plus Sidebar, SettingsView, tiers, discovery(assessment), outcomes, nudges.
  2. **Admin / care-coordinator dashboard** — `src/lib/components/admin/` (AdminDashboard tabs: Protégés / Events / **Patients**; PatientsAdmin = the clinical back-office: review, state machine, Approve & charge, Export packet). This one especially should read like a real clinical/enterprise SaaS (data-dense, trustworthy — it moves real money + PHI).
- **Deliverable:** exploratory **mockups/demos** (HTML/CSS comps or Artifacts are ideal — no need to touch the live Svelte first) showing 2–3 directions for a more premium, enterprise feel. Then a recommended direction + how it'd map onto the existing components.
- **Brand constraints (keep):** wordmark **My4MLife**; palette navy **#0a1f44** + gold **#d4af5a**; type Playfair Display (display) + Inter (UI); tagline "Begin with the end in mind." Audience = successful men ~50–65; tone = premium, clinical-credible, not "wellness-cute."
- **Good context to read first:** this handoff §5 (EMR) and the memory files on brand positioning, photography direction, and information architecture.

# ===================================================================
# CHANGELOG (prior sessions, newest first)
# ===================================================================

# 2026-06-28 — Book is print-ready (v14)

`docs/book/Begin-with-the-End-in-Mind-v14.pdf` + `docs/book/cover/back-cover-v2.png` are KDP-ready (drop the "-v14" on upload). Source of truth = `docs/book/draft/_MASTER.md`, rendered via `render.py` → `_MASTER.html` → headless Chrome PDF. This session's book work (all committed + pushed):
- De-branded the book + workbook (no product/affiliate/hardware brand names, no "RPA" — point to my4mlife.com; app keeps live names). See memory project_protocol_debrand_print_artifacts.
- Protein 30g → 30–40g; fasted-morning-training + fasted-walking eating philosophy; optional 4–5pm cutoff. Parkinson's added to regenerative indications.
- Ended the book on the CTA: cut Part V (workbook) + Appendices A–C (kept Glossary); Chapter 18 "Your Next Step" + a final CTA page are the close.
- Front-matter accuracy pass: fixed the parts overview (Mitigate 4–9 / Muscle 10–12 / Motivate 13–14 / Mind 15–16) and 5 stale in-text chapter cross-refs. No printed TOC/page-number refs exist, so reflow is safe.
- Removed the blank "Loop Closes" divider page.
- QR codes (→ my4mlife.com, segno, navy) on: Ch 18 "The One Step," the final signature page, and the back cover (placeholder → real, ~0.8"). All three test-scanned OK by TJ.

OPEN DECISION: all 3 QRs point to the homepage (TJ's spec). Could repoint to /assessment (one less click) — 2-min change. KDP upload (cover wrap + ISBN) remains a manual TJ step.

---

# 2026-06-27 — EMR payment layer (charge-on-approval, TEST mode) + Rx HIPAA consent + decline-reopen + book v9

Big session. All committed + pushed to `main`; all deployed.

## Shipped + deployed
- **Charge-on-approval (manual, coordinator-triggered) — verified live in Stripe TEST mode.** When a script is approved, the coordinator hits "Approve & charge" in the app's Patients tab (amount in $, one-time vs monthly subscription, per-category prefill). `charge-on-approval` Lambda (AppSync `chargeEncounterAdmin`, Admins-gated) ensures a Stripe Customer, charges off-session (PaymentIntent or Subscription), writes an idempotent Touchpoint, advances the encounter → `fulfilled`. Stripe error → `{ok:false}`, no state change. Only `script-written` encounters can be charged (no double-charge). Subscription ($129) + one-time ($399) both succeeded in test; guard refused a non-approved encounter. Commit 89f75dff.
  - **NOW LIVE (2026-06-27):** flipped `charge-on-approval` to `STRIPE_MODE=live` to match the already-live card capture (`create-setup-intent`) — they were mismatched (capture live, charger test). All payment Lambdas are live + consistent. **Approve & charge now bills real cards.** (Earlier subscription/one-time test charges were test-mode — no real money.) Caveat: TJ's own patient record has a real live card on file; don't approve+charge it unless intended.
- **Stripe Customer created at intake** (`create-setup-intent` + the 5 `/rx` questionnaires store `stripeCustomerId`) so saved cards are reliably chargeable later.
- **Decline-reopen:** an accidentally-declined encounter can now be reopened (`declined → new`) via a "Reopen" button. `fulfilled` stays terminal. (Fixed your stuck record earlier this session.)
- **Rx HIPAA consent at intake:** all 5 `/rx` questionnaires now capture NPP + Patient Authorization (versioned, required, stored on the PatientRecord). Commit b343a3ad.
- **Book v9:** the blank "Opening" page now carries the Stone Soup parable (4M-synergy framing). `docs/book/Begin-with-the-End-in-Mind-v9.pdf`. Commit 03e5fd39.

## Still MANUAL / your action
- **KDP publishing is not automatable by me.** v9 PDF is built + committed, but uploading to Amazon KDP (cover wrap + ISBN) is a manual step in your KDP account. The KDP cover wrap is still pending (front + back designed; spine/wrap needs the KDP template from a draft upload).
- **Flip charge to live** when ready (one-line deploy edit above).
- Admin sign-in: **drtj@my4mlife.com** (already in Cognito Admins).

---

# 2026-06-26 (session 2) — Ultralight EMR MVP BUILT, deployed, live-verified

Built the ultralight EMR end-to-end via `/plan` + delegated subagents. Commit `5a234417`, pushed to `main`. All deployed to AWS (us-east-2) and verified live.

## Shipped
- **`PatientRecords` DynamoDB table** (PK `contactId` + SK `sk`; KMS SSE; PITR; tag `phi=true`). SK scheme: `record` / `encounter#<id>` / `audit#<iso>#<seq>`. Deploy: `infra/dynamodb/patient-records/deploy.sh`.
- **`@my4mlife/patient-record`** shared module (`lambdas/_shared/patient-record/`): types + encounter state machine `canTransition` (new→coordinator-reviewed→sent-to-provider→script-written→fulfilled; any non-terminal→declined; terminals locked) + `forcedVisitType` (testosterone-ed=audio-visual, else async) + consent constants.
- **`patient-record-intake` Lambda** → `POST /api/patient-record-intake`. Persists demographics/history/screening/consents; keys every item by `contactId`; card-on-file = Stripe ids only (raw number/cvc/exp stripped). Best-effort coordinator email.
- **AppSync admin API** (Admins-gated JS resolvers; APPSYNC_JS-valid — note: no `for`/`++`, use `.map/.forEach`): `listPatientRecordsAdmin`, `getPatientRecordAdmin`, `updateEncounterStateAdmin` (atomic transition enforcement via ConditionExpression). New `PatientRecordsDS` datasource wired in api-stack + data-stack `fromTableName`.
- **clientportal admin "Patients" tab** (`PatientsAdmin.svelte`): list records, expand detail, advance encounter through legal next-states only.
- **`export-clinical-packet` Lambda** → `POST /api/export-clinical-packet`. Packet (BMI/meds/allergies/consents/visitType) + 7-day signed HTML summary to `my4mlife-digital-fulfillment/clinical-packets/`. Auth = `x-packet-key` shared secret from Secrets Manager `export-clinical-packet-key` (fail-closed). cardOnFile = boolean only.
- **6 frontend pages** (5 `/rx/*/questionnaire` + `/consult`) now also POST a structured record (best-effort; never blocks email/UX). website + clientportal redeployed.
- **Runbook: `docs/EMR_MVP_VERIFICATION.md`** — 6-step live walkthrough for TJ.

## Verified live (real AWS, then cleaned up)
Intake → 3 items written keyed by contactId; raw card stripped; glp1→async, testosterone-ed→audio-visual. Packet → 401 without key, 200 with key, BMI computed, summaryUrl returns HTTP 200 HTML, zero card-id leakage. Opus review caught + fixed 2 real runtime bugs pre-ship (wrong mutation arg shape; packet URL was PUT not GET). 75 unit tests green.

## Post-build hardening (same session, after first live test)
- **Fixed Patients-tab load error** (`GraphQLerrors … SubSelectionRequired … audit`): the client requested `audit` as a scalar but schema has `audit: [AuditEntryAdmin!]!`. Now requests `audit { at action detail actor }`. Redeployed. Commit `c0350db0`.
- **Added a GraphQL schema-validation guard** (`apps/clientportal/src/lib/api/operations.schema-validation.test.ts`): captures the actual query string each EMR wrapper sends and validates it against the real schema SDL via graphql-js. Catches the "document vs schema" bug class (subselection, wrong arg shapes) that mocked-client tests miss — both EMR bugs we hit would have been caught. Added `graphql` devDep.
- **Fixed `AdminDashboard.test.ts`** (was counted as "pre-existing flaky"): it mocked the wrong module path (`auth/store.js` vs real `auth/store.svelte.js`) + a loose matcher. Now 3/3 green and genuinely covers the admin gate in front of the Patients tab. Remaining pre-existing clientportal failures: now **7** (client.test.ts 4, triggers.test.ts 2, AuthGate.test.ts 1) — still environmental, see memory.
- **Verified all admin resolver logic via `aws appsync evaluate-code`** (real APPSYNC_JS runtime, realistic data): getPatientRecordAdmin assembles record+encounters+audit; updateEncounterStateAdmin builds the atomic `#state IN(...)` condition for legal transitions, errors on unknown target state, blocks non-admins, and `declined` accepts all 4 non-terminal from-states.
- **Seeded ONE demo record** so the Patients tab shows data immediately: `DEMO Patient (safe to delete)` / demo-patient@my4mlife.com, contactId `eb552865-a68f-5520-9b95-fe48d0d25612`, encounter state `new`, visitType `async`. **Delete when done:**
  ```bash
  CID=eb552865-a68f-5520-9b95-fe48d0d25612
  for SK in $(aws dynamodb query --table-name PatientRecords --region us-east-2 --key-condition-expression "contactId = :c" --expression-attribute-values "{\":c\":{\"S\":\"$CID\"}}" --query 'Items[].sk.S' --output text); do
    aws dynamodb delete-item --table-name PatientRecords --region us-east-2 --key "{\"contactId\":{\"S\":\"$CID\"},\"sk\":{\"S\":\"$SK\"}}"; done
  ```

## TJ action items / open follow-ups
1. **Become admin:** sign in at app.my4mlife.com with **drtj@my4mlife.com** — that account already exists AND is already in the Cognito `Admins` group, so the Patients tab renders immediately (email-OTP login, no password). (The earlier note about drtj@essentialmanage.com was wrong — that address has no Cognito user.)
2. **Chargeable card-on-file:** `create-setup-intent` does NOT create a Stripe customer yet, so the saved paymentMethodId isn't chargeable post-approval. Add customer creation when wiring the actual charge.
3. **Provider delivery** is pull-by-key (shared secret); real partner-API push is later.
4. **8 pre-existing clientportal unit-test failures** are environmental (Svelte5/happy-dom), unrelated — see memory `clientportal_pre_existing_flaky_tests`.
5. Carry-over from session 1 still open: PostHog `phc_` key; walk all 5 Rx funnels E2E with a real card; commit/clean the loose book-cover artifacts.

---

# 2026-06-26 (session 1) — Marketing-ready; consent stored; first real lead; NEXT = ultralight EMR

## Shipped this session (all committed to `main` + deployed)
- **Email consult recommendation reprioritized** (audit-complete): neurocognitive (already-diagnosed > 0) → Regenerative; else weight/gut (higher of the two, or a combined consult if tied); testosterone only as a last resort when all three are zero. On-screen top-3 aligned (regen #1 at any score > 0; the +2 gut/weight bonus only applies when raw score > 0).
- **BMI calculator removed** from the assessment weight question; label "Weight (BMI)" → "Weight".
- **Assessment count settled on 10** sitewide + in the app; **deleted the dead multi-stage intake flow** (`apps/clientportal/src/lib/components/intake/*` + orphan data modules). The app gets its assessment from the public 10-question funnel via the profile.
- **Consent now PERSISTED** (was browser-gate only): assessment captures both checkboxes (exact text + version + timestamp) → audit-complete writes Contact (`consent`/`consentedAt`/`aiCommsConsent`/`protegeConsent`) + UserProfile. Verified live end-to-end.
- **Welcome email shows the book's front + back covers** (email-optimized ~70KB thumbnails at `/images/book/cover-{front,back}-email.png`).
- **Book v8** live on S3 fulfillment (revised Stephen Covey opening); homepage shows the new title-forward front + back covers.
- **Fixed `/solutions/peptides` 404** — a stray `peptides 2/` Finder-duplicate folder on S3 had shadowed the real page; redeploy uploaded the real page and `--delete` cleaned the dupes.

## First real lead — 2026-06-25, Laurie Chamberlain · thebrewmeisters@msn.com · +1 972-816-4698
- 3:08pm CT: completed the assessment (gut top priority) → welcome email **delivered**. 3:10pm CT: submitted the `/consult` care-coordinator form → "Consult intake — gut issues" lead email to TJ **+ auto-confirmation to her** ("a coordinator will email within 24h"). Both **delivered** (confirmed in Mailgun events).
- She did **NOT** enter a card and there is **NO** health history — the `/consult` form collects neither (only the structured `/rx/leaky-gut/questionnaire` does, and it emails only *after* card capture). Her only stored record is the assessment Contact. A draft coordinator reply was written (in the session transcript).

## NEXT SESSION — build the ultralight EMR (open with `/plan`)
See memory: `project_emr_ultralight` + `project_async_telemedicine_model`. Gist:
- **Persist intake/history to a queryable PatientRecord** (DynamoDB, encrypted, AWS BAA) instead of email-only. Admin review page in the clientportal admin dashboard + an "export clinical packet" (PDF/secure summary) for the telemedicine provider. Encounter **state machine**. This is **step 1 of `docs/AI_BACK_OFFICE_ACTION_PLAN.md`**.
- **Async (store-and-forward) review is the default** for all conditions; **testosterone is the only audio-visual exception**. Add a `visitType` field.
- **HIPAA gate**: capture NPP acknowledgment + Patient Authorization (docs in `docs/legal/`) before "send to provider", timestamped/versioned — reuse the consent-storage pattern just shipped.
- **Card-on-file required before the encounter** (our cost, absorbed into the member's first-month purchase).
- Care coordinator = TJ today; **design so AI takes it over** (inbound-handler / ops-agent, confidence-gated).

---

# 2026-05-31 — One-path Protégé flow is fully working

End-to-end signup → app dashboard with carried-forward assessment data is live and tested.

## The journey (debugging chain that landed us here)

1. **Phone E.164 normalization** — Protégé signups weren't landing in Contact because the form sent unformatted phone numbers; Lambda rejected with 400.
2. **Assessment results email missing** — added audit-complete → email-sender path.
3. **Assessment retake in app** — `Contact` and `Users` (UserProfile) are separate DDB tables; app couldn't see audit data. Extended UserProfile schema with `auditTop3` / `auditCompletedAt` / `intakeAnswers` and made protege-signup seed those from Contact.
4. **Duplicate signup form on /protege-signup** — replaced with `window.location.replace('/welcome-protege')` to make back-button safe.
5. **PWA service worker stale** — added `skipWaiting`/`clientsClaim` + controllerchange auto-reload.
6. **Welcome email pointed to non-existent /set-password** — rewrote to link to app root with honest email-OTP copy.
7. **One-path refactor** — removed Sign In from homepage, added phone-required + Protégé consent to assessment, built `/become-protege` page that POSTs signup behind the scenes + redirects to app with `?new=1&email=…`.
8. **Double sign-in code** — /become-protege pre-triggered OTP causing two codes; moved auto-trigger to EmailEntry onMount with `?new=1`.
9. **Intake gate stuck** — disabled the gate entirely per locked 2026-05-25 spec (signed-in = Protégé = full access).
10. **Renderer reading wrong localStorage key** — `audit-v1` vs `intake-audit-scores-v1`; hydration now writes both.
11. **AppSync client envelope confusion** — App.svelte was reading `profileResult.data.getMyProfile`; client already strips the `data` wrapper. Fixed to read `profileResult.getMyProfile`.
12. **AWSJSON double-encoded over the wire** — added `parseAwsJson()` that parses once and re-parses if the result is still a string.

## Working today

- Assessment carries name/email/phone/consent + answers + top3 to /become-protege.
- /become-protege auto-creates Protégé in Cognito + Contact + Users, redirects to app.
- App auth screen auto-sends OTP, skips firstName field for fresh signups.
- App dashboard hydrates `audit-v1` + workbook.factorScores + workbook.priorities from UserProfile on sign-in.
- Top-3 priorities show on dashboard + Week 1; sidebar fully unlocked.

## TJ blockers still pending (carryover; pre-existing)

- Stripe E2E #1/#2/#3 walkthroughs
- Bedrock daily token quota increase (optional)
- Zoom S2S credentials into `zoom-ops-creds` secret
- Phone number for SMS approval queue v2 (email approvals already working)

## 2026-05-31 (late) — Cross-device sync confirmed working

After fixing the workbookJson double-decode (commit dba622e7), TJ tested
Mac → iPhone signed-in cross-device flow with drtj@essentialmanage.com.
Phone dashboard populated with all Mac state: name, start date, top-3
priorities, Week 1 motivation answer. End-to-end Protégé flow is
production-ready for inner-circle UX testing.

The double-encoding pattern (parseAwsJson) now wraps all three AWSJSON
fields: auditTop3, intakeAnswers, workbookJson. Any future AWSJSON
field added to UserProfile should use the same defensive parse.

## 2026-06-01 — Pricing/tier scrub + Week 1 spec locked

### Done today
- **Pricing/tier UI removed** from website + app (31 files, 2173 lines deleted). Protégé is the only tier visible; /membership /tiers /4m-cohort redirect to /assessment; AdminDashboard, Sidebar, nudges all scrubbed. Backend `TierId` field on UserProfile retained (operational only). See commit `7a312ad4`.
- **OTP reload-after-success** fix shipped (`8c6fa960`) — dashboard now populates on first paint instead of needing a manual reload.
- **App installable on iPhone via Add to Home Screen** — TJ confirmed working.
- **Week 1 spec written and locked** at `docs/plan/week-1-spec.md` (commits `66b3f6e8` + `19f97311`).
  - Single track, baby steps, clinical-compliance tone.
  - 6 actions across 4 pillars (mix of daily + 2×/week).
  - Anchored on Biome NS Ultra (universal) + 9-to-6 eating window + protein-first breakfast + strength + fasted sunlight walks + weekly Zoom.
  - BPC-157 included in Week 1 as Rx framed via the consult bundle alongside GLP-1.
  - Affiliates: ButcherBox + Thrive Market + Amazon links on protein-breakfast tile.
  - Bonus toggle in profile for self-selecting high achievers.
  - End-of-week scoreboard (Sun → next Wed Zoom) with adherence stats.
  - Behavior-triggered Week 2 unlock via honor-system Zoom-attest tap (no Zoom S2S dependency for unlock loop).
  - Week 1 Zoom opens with ~10-12 min on what late-stage cognitive loss actually looks like — fear from truth, not framing.

### Approved to build (TJ confirmed 2026-06-01 evening)
Build queue:
1. Adherence DDB table + recordAdherence AppSync mutation
2. UserProfile schema additions: `eatingWindowStart`, `eatingWindowEnd`, `weeklyZoomAttestedAt`, `bonusTargetsEnabled`, `glpStatus`
3. Today view component (replaces current Week 1 page) — daily tiles + this-week tiles + affiliate-placeholder links
4. End-of-week scoreboard mode (Sun → next Wed)
5. Eating window picker at signup
6. Profile / Settings with bonus toggle
7. AdminDashboard recording-URL paste page (Option a — manual for v1)
8. Week 1 fear-emphasis footer copy on dashboard
9. Replace legacy Week 1 renderer.ts content with Today view
10. End-to-end testing on Mac + iPhone

### Carryover TJ blockers (unchanged)
- Stripe E2E #1/#2/#3 walkthroughs
- Bedrock daily token quota increase (optional)
- Zoom S2S credentials into `zoom-ops-creds` secret (no longer blocking the Week 2 unlock; still needed for future Zoom auto-scheduling + recording webhook)
- 3 affiliate program signups: ButcherBox, Thrive Market, Amazon Associates (~45 min total, drops codes into `website/src/lib/affiliates.ts`)
- Phone number for SMS approval v2 (email approvals already working)

## 2026-06-01 (late) — Week 1 v1 shipped end-to-end

**Approved build queue (Steps 1-10): 9 of 10 done; Step 10 = TJ test.**

Live in prod:
- `Adherence` DDB table + `recordAdherence` / `listMyAdherence` AppSync ops.
- UserProfile schema: `eatingWindowStart/End`, `weeklyZoomAttestedAt/EventId`, `bonusTargetsEnabled`, `glpStatus`, `weekUnlocked`. Auto-flows through `upsertMyProfile`.
- `TodayView.svelte` (~430 lines) — daily mode for weekdays + scoreboard mode Sunday eve / post-Zoom. Replaces the legacy renderer Week 1 content. Single-tap tiles, no emoji, calm clinical tone. Affiliate-link expander on the protein-breakfast tile.
- `EatingWindowModal` first-sign-in overlay + `SettingsView` reachable from sidebar (Settings, Sign Out, eating window, bonus toggle).
- AdminDashboard third tab "Events" with `listEventsAdmin` + `updateEventRecordingUrl` for posting recording URLs.
- `affiliates.ts` (website + clientportal) — single-source codes file (PLACEHOLDERS until TJ signs up).

Known small fidelity gaps:
- Streak in scoreboard only spans the current week; will show fresh streak each Monday until we extend the Adherence fetch range.
- `Event.recordingUrl` is read defensively from `as any` in TodayView; will properly type once generated.ts is regenerated against the latest schema (cosmetic; runtime works).

TJ action items (none block app usage):
1. Add `drtj@essentialmanage.com` to the `Admins` Cognito group so the EventsAdmin tab renders for you (`aws cognito-idp admin-add-user-to-group --user-pool-id us-east-2_kIpKnr17R --username drtj@essentialmanage.com --group-name Admins`).
2. Sign up for ButcherBox Partner / Thrive Market Affiliates / Amazon Associates (~15 min each). Drop the codes into `website/src/lib/affiliates.ts` AND `apps/clientportal/src/lib/affiliates.ts`.
3. Test the full Week 1 flow end-to-end on Mac + iPhone: sign in → eating window modal pops → pick a window → land on TodayView → tap a tile → confirm it persists across reload.

Carryover blockers unchanged: Stripe E2E walkthroughs, Bedrock quota, Zoom S2S, SMS phone.

---

## 2026-06-01 (late evening) — Red/Green pre-launch audit punch list

Spawned red-team + green-team subagents across auth, Stripe pipeline, assessment scoring, and sitewide copy/brand. Green team confirmed the foundations (Cognito CUSTOM_AUTH triad, thin Lambdas, EventBridge partner-source wiring, dual-mode secret, retry ladder, welcome-email benefits block, terms.astro §6.6 discount lock) are solid. Red team found 23 substantive issues; 8 are launch-critical.

### 🔴 CRITICAL — fix before any live Stripe traffic

1. **Contact PK inconsistency.** protege-signup + audit-complete key Contact by `contactId` (UUIDv5 of email). Stripe handlers key by `email` or `cus_xxx`. Every purchase creates an orphan Contact instead of updating the Protégé.
   - Files: `lambdas/_shared/order-handler-core/src/process-event.ts:37`, `lambdas/_shared/subscription-handler-core/src/process-event.ts:21,28`, `lambdas/_shared/refund-dispute-handler-core/src/process-event.ts:74`, vs. `lambdas/protege-signup/src/handler.ts:182`, `lambdas/audit-complete/src/handler.ts:87`.
   - Fix: add `contactId` to checkout-session metadata (already in `lambdas/create-checkout-session` line 100), resolve `contactId = metadata.contactId ?? uuidv5(email, NAMESPACE)` in each handler, key DDB by `{contactId}`.

2. **refund-dispute uses event-id as charge/dispute-id.** `stripe.charges.retrieve(e.id)` and `stripe.disputes.retrieve(e.id)` — but `e.id` is `evt_...`. 100% of refunds/chargebacks 404. Lifetime-ban rule non-functional.
   - File: `lambdas/_shared/refund-dispute-handler-core/src/process-event.ts:46,61`.
   - Fix: read the object id from `detail.data.object.id` of the EventBridge payload, or `const ev = await stripe.events.retrieve(e.id); const obj = ev.data.object`.

3. **SQS DLQ missing resource policy** granting `events.amazonaws.com sqs:SendMessage`. Failed events silently dropped, DLQ empty, alarms never fire.
   - File: `infra/sqs/deploy.sh` (no Policy set), `infra/eventbridge/deploy-stripe-rules.sh:50` (target points at DLQ).
   - Fix: add `aws sqs set-queue-attributes` step with Policy allowing EventBridge with `SourceArn` condition on rule ARNs.

4. **Retry Lambda uses `rate()` not `at()`.** `ScheduleExpression: rate(${delaySec} seconds)` is recurring. EndDate is `now + delay + 60s` but schedule can fire twice in the window.
   - File: `lambdas/stripe-events-retry/src/handler.ts:60`.
   - Fix: use `at(${fireAt})` one-shot; remove EndDate.

5. **Subscription Touchpoints idempotency check is inverted.** `ConditionExpression: attribute_not_exists(stripeEventId)` checks the row being written — which always has that attr. Every write throws ConditionalCheckFailed; the catch at line 72 swallows it as success. Net: zero subscription touchpoints ever written.
   - File: `lambdas/_shared/subscription-handler-core/src/process-event.ts:60-69`.
   - Fix: use `attribute_not_exists(sk)` instead.

6. **Order handler's `lifetimeValueUSD +=` runs on every retry.** Touchpoints insert is idempotent; Contact +amount UpdateExpression is not. EventBridge retries can fire 1–6× per purchase → LTV inflated.
   - File: `lambdas/_shared/order-handler-core/src/process-event.ts:42`.
   - Fix: move the +amount inside the Orders insert success branch (conditional on `attribute_not_exists` of the order id).

7. **`auditTop3WithIds` ignores the diagnosis-override rule.** Used by Week 2 MITIGATE picker. Plain raw+bonus sort, no `already-diagnosed >= 3 → forced #1` logic.
   - File: `apps/clientportal/src/lib/renderer.ts:1056-1066`.
   - Fix: refactor `selectTop3` (~line 522) to return id+score and reuse inside `auditTop3WithIds`.

8. **Duplicate OTP root cause identified.** On SES `LimitExceededException`/`NotAuthorized`, `request-otp` returns `{status:'queued'}` with NO session. Frontend `cognito.ts:43-46` throws "Code queued but no session returned". User clicks retry → Cognito sends another code. This is the months-long bug.
   - Files: `infra/clientportal/cdk/lambdas/auth/request-otp.ts:103-105`, `apps/clientportal/src/lib/auth/cognito.ts:43-47`.
   - Fix: on LimitExceededException return the auth.Session if available; on NotAuthorized return a 4xx with clear message; never return 200 without a session when UI expects one.

### 🟠 HIGH — this week

9. **Discount inconsistency** — audit-complete email says 15% first-order, signup/welcome/terms say 25%. (`lambdas/audit-complete/src/handler.ts:44` vs others). Pick one, sweep.
10. **25%-bundle discount documented in memory but missing from membership.astro/tiers.astro and welcome email.**
11. **Two scoring formulas live** — `audit.astro:167` has `{gut:2, sleep:2, weight:2, ed:1, hormones:1}` while `assessment.astro` + `survey-scoring.ts` use only `{gut:2, weight:2}`. Different entry points produce different top-3.
12. **EmailEntry `requestInFlight` never resets in finally** — `apps/clientportal/src/lib/components/auth/EmailEntry.svelte:35-58`. Success path keeps flag stuck true; parent re-mount = permanently dead button.
13. **request-otp omits `given_name`** on Cognito create — "Welcome, undefined" across app.
14. **CORS `*` on signup/audit Lambdas** — `lambdas/audit-complete/src/handler.ts:18`, `lambdas/protege-signup/src/handler.ts:21`. Allowlist instead.
15. **Order handler accepts empty email** — `lambdas/_shared/order-handler-core/src/process-event.ts:24-29`. All anonymous purchases collapse into one corrupt Contact.
16. **Stale $197/$497/$697 on `/solutions/financial-stress`** (`website/src/pages/solutions/financial-stress.astro:33`).
17. **CloudWatch alarms missing `treat-missing-data`** — `infra/cloudwatch/deploy.sh:11-23,29-42`. Add `notBreaching` (or `breaching` for primary).
18. **EmailEntry allows brand-new signups in-app** — bypasses website's AI-consent capture. Change to "Sign In" only, redirect unknowns to website.
19. **EventBridge rule lists non-existent `charge.dispute.closed`** — `infra/eventbridge/deploy-stripe-rules.sh:71`. Inert but misleading.

### 🟡 MEDIUM — before public launch

20. `audit-handoff` ingests `#audit=` with no validation — workbook gating bypass via crafted link. `apps/clientportal/src/lib/auth/audit-handoff.ts:37-39`.
21. `audit.astro:225` uses plain `btoa()` — breaks for non-ASCII first names (José, André). `assessment.astro` uses UTF-safe variant; align.
22. SNS alarm email mismatch — plan says `drtj@my4mlife.com`, env says `drtj@essentialmanage.com`. `docs/plan/stripe-eventbridge-implementation.md:267`.
23. selectTop3 still has subtle tie-break-position divergence — `survey-scoring.ts` has no priorityTier tiebreak; `assessment.astro` folds bonus into total. Align all three to `score desc → bonus desc → priorityTier desc → id asc`.

### Recommended fix order
**Today**: #8 (OTP) → #1 (Contact PK) → #2 (refund-dispute) → #5,#6 (sub idempotency, LTV double-count) → #3,#4 (DLQ policy, scheduler). Redeploy. Clean E2E with drtj@essentialmanage.com.
**This week**: #9-19. **Before public launch**: #20-23.

### Working in this session when handoff written
Starting on #8 (OTP duplicate-code root cause fix).

---

## 2026-06-01 (later) — CRITICAL #8 shipped; #1,#2,#5,#6 coded (tests + deploy pending)

### Shipped & deployed
**#8 OTP duplicate-code root cause** — three-layer fix:
- `infra/clientportal/cdk/lambdas/auth/request-otp.ts` — returns 429 `rate_limited` on Cognito LimitExceeded (was returning 200 `queued` with no session, which forced the frontend to error and users to retry → second InitiateAuth → second OTP). 401 on NotAuthorized, 502 on other failures.
- `apps/clientportal/src/lib/auth/cognito.ts` — new typed `RateLimitError`; no more "no session returned" generic throw.
- `apps/clientportal/src/lib/components/auth/EmailEntry.svelte` — 90s sessionStorage cooldown caches the issued session alongside timestamp. Any remount within the window reuses the cached session via `onsuccess` instead of calling InitiateAuth again — neutralizes SW reload, back/forward, hydration race. Also reset `requestInFlight` in `finally` (closes item #12 too).

Deployed via CDK + clientportal PWA (invalidation `IDAIS9CX51X1TUSUC6Q5LYD6CW`).

### Coded but NOT yet deployed (tests failing — they need new mocks)
**#1 Contact PK unification + #2 refund-dispute object IDs + #5 sub touchpoint idempotency + #6 order LTV double-count** — all four fixes touch the three Stripe core handlers in one batch.

- New shared package `lambdas/_shared/contact-id/` with `deriveContactId(email)` and `resolveContactId({metadataContactId, email})`. NAMESPACE matches protege-signup + audit-complete (`f0e1d2c3-b4a5-4968-87a6-95c4d3e2f1a0`).
- `lambdas/_shared/order-handler-core/src/process-event.ts`:
  - Now does `stripe.events.retrieve(e.id)` first → extracts `data.object.id` → then retrieves checkout session by that id (previously called sessions.retrieve with the event id).
  - Resolves `contactId` via `resolveContactId({metadataContactId: session.metadata.contactId, email})` and keys Contact PK by `{contactId}` instead of `{email}`.
  - Throws (→ DLQ) instead of accepting empty email — kills the `{email:''}` corrupt-row failure mode (item #15 too).
  - Orders insert moved BEFORE Contact update; LTV `+=amount` only runs when `isNewOrder = true` (i.e. when the ConditionalCheckFailedException did NOT fire) — fixes #6.
- `lambdas/_shared/subscription-handler-core/src/process-event.ts`:
  - Same `stripe.events.retrieve()` pattern.
  - Resolves contactId via metadata, falls back to retrieving customer for email + deriving — no more `cus_xxx` as PK (item #1 fallback bug).
  - Reads `current_period_end` from `sub.items.data[0]` first, then top-level — kills the apiVersion-drift null-Date bug (item #12 in original red-team list).
  - Touchpoint idempotency: `attribute_not_exists(sk)` instead of `attribute_not_exists(stripeEventId)` — fixes #5.
- `lambdas/_shared/refund-dispute-handler-core/src/process-event.ts`:
  - Same `stripe.events.retrieve()` pattern — fixes #2 (was passing event id to `stripe.charges.retrieve` and `stripe.disputes.retrieve`, every call 404'd).
  - Resolves contactId via charge.metadata.contactId / charge.metadata.contactEmail / billing_details.email / receipt_email.
  - `writeTouchpoint` moved to END of both branches (refund + dispute-lost) so a touchpoint never marks success when the ban/refund write failed.

### What broke that needs picking up
The three core handler test files mock `stripe.checkout.sessions.retrieve` (or `subscriptions.retrieve`, `charges.retrieve`, `disputes.retrieve`) directly. They do NOT mock `stripe.events.retrieve`. After the change, every test fails with `Cannot read properties of undefined (reading 'retrieve')`.

Next-session work:
1. Update `lambdas/_shared/order-handler-core/src/process-event.test.ts` — add `events.retrieve` mock that returns `{ data: { object: { id: 'cs_test_123' } } }` for each test.
2. Same for `subscription-handler-core` (returns `{ data: { object: { id: 'sub_test_123' } } }`).
3. Same for `refund-dispute-handler-core` (returns the relevant charge or dispute id depending on event.type).
4. Add tests for: contactId resolution from metadata vs email derivation; LTV only-incremented-on-new-order; PK is `contactId` not `email`.
5. Add a test in `subscription-handler-core` that verifies the `attribute_not_exists(sk)` condition (write twice, verify second write swallowed cleanly).
6. Once green, deploy via `lambdas/order-handler/deploy.sh` and the analogous deploy scripts (or whatever bundler the wrapper Lambdas use).

### Still pending from CRITICAL batch
- **#7 `auditTop3WithIds` diagnosis override** — `apps/clientportal/src/lib/renderer.ts:1056`. Refactor `selectTop3` (line 522) to return id+score and reuse inside `auditTop3WithIds`. APP-side, not Stripe-blocking.

### 2026-06-02 — CRITICAL Stripe batch SHIPPED
- ✅ #1/#2/#5/#6 — three Stripe core handlers updated with `stripe.events.retrieve()` first, `resolveContactId` from new `@my4mlife/contact-id` shared pkg, idempotent LTV gated on `isNewOrder`, sub touchpoint `attribute_not_exists(sk)`, refund-dispute writes touchpoint AFTER refund/ban writes. All test mocks updated (8+7+16 = 31 tests green). Deployed via `lambdas/{order,subscription,refund-dispute}-handler/infra/deploy.sh`.
- ✅ #3 — SQS DLQ resource policy applied via `infra/sqs/deploy.sh`. Allows `events.amazonaws.com sqs:SendMessage` scoped to `arn:aws:events:us-east-2:879696522760:rule/aws.partner/stripe.com/*`. Verified via `aws sqs get-queue-attributes`.
- ✅ #4 — `lambdas/stripe-events-retry/src/handler.ts` switched from `rate(N seconds)` to `at(<UTC>)` one-shot with `ActionAfterCompletion: 'DELETE'`. Dropped the 60s EndDate window. 7 tests green. Deployed.

## 2026-06-02 — HIGH batch + cache-bug fixes shipped while TJ in meetings

All low-risk, all tests green where applicable, all deployed.

### CRITICAL closeout
- ✅ **#7 `auditTop3WithIds` diagnosis override** — `apps/clientportal/src/lib/renderer.ts:1056`. Now honors the locked override rule (already-diagnosed ≥3 → forced #1, slots 2-3 picked from others). Week 2 MITIGATE picker now consistent with the rest of the system.

### HIGH batch
- ✅ **#9 Discount sweep** — `lambdas/audit-complete/src/handler.ts:44` updated from "15% off your first order" to the full canonical block: "25% off your first purchase + autoship, and 15% off ongoing reorders".
- ✅ **#11 Scoring formula unify** — `website/src/pages/audit.astro:167` BONUS_MAP replaced with the canonical `{gut:2, gut-microbiome:2, weight:2, weight-body-fat:2}` (was `{gut:2, sleep:2, weight:2, ed:1, hormones:1}`). /audit and /assessment now produce identical top-3 from the same scores.
- ✅ **#13 `given_name` on Cognito create** — `infra/clientportal/cdk/lambdas/auth/request-otp.ts:60-65` adds `{Name:'given_name', Value:firstName}` when present. Kills "Welcome, undefined".
- ✅ **#14 CORS allowlist** — `lambdas/audit-complete/src/handler.ts` and `lambdas/protege-signup/src/handler.ts` both replaced `Access-Control-Allow-Origin: *` with a typed `corsHeaders(origin)` helper that allowlists `my4mlife.com`, `www.my4mlife.com`, `app.my4mlife.com`, `localhost:4321`, `localhost:5173`, with `Vary: Origin` for cache safety. Falls back to `https://my4mlife.com` for unknown/missing origin. Audit-complete test updated. 13 + 10 tests green.
- ✅ **#16 Stale $197/$497/$697 on `/solutions/financial-stress`** — replaced "Tiered Access Model" copy with current free-Protégé + 25/25/15 block.
- ✅ **#17 CloudWatch missing-data treatment** — both alarms now `--treat-missing-data notBreaching` so a fully-stopped pipeline (no metrics published) doesn't masquerade as healthy. Redeployed.
- ✅ **#19 `charge.dispute.closed` (non-existent event)** — replaced in EventBridge rule with the actual lifecycle events `charge.dispute.funds_withdrawn` and `charge.dispute.funds_reinstated`. Redeployed (6 rules wired).
- ✅ **#21 UTF-safe btoa in `audit.astro`** — `btoa(unescape(encodeURIComponent(...)))` for non-ASCII names. Matches the assessment.astro pattern.
- 📝 **#22 SNS alarm email** — `infra/sns/deploy.sh` updated from `drtj@my4mlife.com` to `drtj@essentialmanage.com`. **NOT re-run** (would require email-confirm of a new subscription); existing live subscription still works. Will re-run on next infra refresh.

### Test 2 cache bug — FIXED end-to-end
Two converging causes addressed:
1. **`signOut()` now clears per-user localStorage** — `apps/clientportal/src/lib/auth/cognito.ts` `signOut()` removes `audit-v1`, `intake-audit-scores-v1`, `intake-complete-v1`, `basics-v1`, `workbook-v1`, plus a forward-compat sweep of any `workbook-*` keys.
2. **audit-complete ↔ protege-signup race eliminated** — `website/src/pages/become-protege.astro` now decodes the `top3` + `answers` URL params (b64-encoded by assessment.astro) and passes them directly into the protege-signup body as `auditTop3` / `intakeAnswers` / `auditCompletedAt`. `lambdas/protege-signup/src/handler.ts` prefers body-supplied audit data over Contact lookup, and `seedUserProfile` accepts an `overwriteAudit` flag — on body-supplied data the if_not_exists guard is removed so a retake actually overwrites the prior assessment in UserProfile. 13 tests green.

### Still on the list
- **#10 25%-bundle copy on membership/tiers pages** — defer to TJ (those pages may have been deleted in pricing scrub; need confirmation before re-adding).
- **#18 EmailEntry "Sign In only"** — UX call, defer to TJ.
- **CRITICAL Stripe sandbox E2E** — TJ to drive.
- **Test 3 rate-limit verification** — shelved before public launch.

---

## 2026-06-02/03 — Stripe E2E #1+#2 + LIVE digital-product launch

### E2E #1 (cold-visitor test-mode checkout) — PASS, two real bugs caught

Via direct-Lambda invocation of `create-checkout-session` (website buttons not yet wired). TJ paid $9.99 test, then $0.50 test against a brand-new test product. Caught two production-critical bugs:

1. **`order-handler` IAM missing `secretsmanager:GetSecretValue` on the real ARN.** Policy was `arn:...:secret:all-stripe-keys` (no random suffix) but actual ARN is `:all-stripe-keys-9gfQHV`. Every Stripe event crashed at `getStripeClient` with AccessDenied. Patched live policy + updated `lambdas/order-handler/infra/deploy.sh` to use `:all-stripe-keys-*` wildcard.

2. **`order-handler-core` + `refund-dispute-handler-core` wrote Touchpoints with wrong PK schema.** Both used `stripeEventId` as primary key, but Touchpoints table has composite `contactId + sk`. ValidationException ("Missing the key sk in the item") on every write — Contact + Orders writes succeeded first, Touchpoints failed silently, audit trail was empty. Rewrote both to use the same `{contactId, sk: 'stripe#<evt>'}` pattern as `subscription-handler-core`. refund-dispute now resolves contactId at the top of each branch so both refund + dispute touchpoints get written. 8 + 16 tests green.

After fixes: Contact / Orders / Touchpoints all clean, idempotency verified — LTV stayed at $0.50, no duplicate writes on EventBridge retry.

### E2E #2 (full website-flow test-mode purchase) — PASS

Built the website-side wiring:
- Added `/products/cohort-workbook.astro` and a green-box "Order Now" button on `/solutions/gut.astro` that POSTs to `/api/create-checkout-session` and redirects to Stripe.
- Created `/thank-you` Astro page so post-checkout doesn't 404.
- Verified $0.50 cold-visitor flow end-to-end: gut page button → Stripe Checkout → webhook → order-handler → DDB all clean.

Note: Stripe Link auto-populated TJ's email + card during checkout despite incognito + cache clear. **Not us** — OS keychain autofill plus cross-merchant Stripe Link recognition. Documented but no code change. TJ's standing instruction: leave Stripe Link enabled.

### E2E #3 (LIVE $2.50 digital-product purchase + email delivery) — PASS

Built the digital fulfillment infrastructure. **Reusable for every future digital product** (workbooks, recorded Zooms, lab interpretations, etc.); adding a new product is one SKU map entry + one S3 upload + one Stripe price (~15-30 min).

**Infrastructure shipped:**
- **Stripe LIVE products** (created via API):
  - "Cohort Workbook (Digital PDF)" — `prod_UdKLrLQSxcWjHr` / `price_1Te3ggBSbDAyoIVykVOLJtCX` — $2.50 one-time
  - "Biome NS Ultra (sandbox placeholder)" — `prod_UdKLu3CFl5vIzO` / `price_1Te3ghBSbDAyoIVyD9FYngyp` — $0.50 one-time (gut page button)
- **S3 bucket** `my4mlife-digital-fulfillment` — private (full public-access block), versioned, in us-east-2. Contains `cohort-workbook-v1.pdf` (placeholder = `~/Downloads/4M_Month1_Workbook_COMPLETE.pdf`, 240KB, locked in by TJ as the early-stage stand-in until the real workbook is finalized).
- **`order-handler-core` extension** — new `DIGITAL_PRODUCTS` SKU→asset map. After Touchpoints write, if SKU matches a digital product AND it's the first run of this event (touchpoint create succeeded, not blocked by idempotency guard), signs a 7-day S3 URL via `s3-request-presigner` and invokes `email-sender` (async, `InvocationType: Event`) with the download link in the body. On failure, throws so EventBridge retries — idempotency above guarantees no duplicate Contact/Orders/Touchpoints writes, and the touchpoint-first-run gate prevents duplicate emails on retry.
- **IAM perms added to `my4mlife-order-handler-role`:** `s3:GetObject` on `arn:aws:s3:::my4mlife-digital-fulfillment/*`, `lambda:InvokeFunction` on the email-sender ARN. Deploy script updated so future deploys preserve these.
- **`/products/cohort-workbook.astro`** — product landing page with the green-box buy button, hits live Stripe.
- **`create-checkout-session` flipped to `STRIPE_MODE=live`.** Both the gut button ($0.50 Biome NS placeholder) and the cohort-workbook page ($2.50) now create LIVE Stripe Checkout Sessions. Any visitor clicking will incur a real charge.
- **3 new vitest cases** for digital fulfillment (cohort SKU invokes email-sender; non-digital SKU does not invoke; retry idempotency = no duplicate email). 11/11 core tests green.

**TJ verified end-to-end live:** went to /products/cohort-workbook on real my4mlife.com, paid $2.50 with a real card, received the workbook PDF download link by email, opened it. **Pipeline is live and working.**

### /thank-you cleanup (post-purchase UX)

TJ caught a UX issue during the live test: after paying, the thank-you page offered "Open the My4MLife App →" which led him to the app's sign-in. He used a different email there, the app auto-created an empty Protégé account with no assessment data — confusing dead-end.

Fix (Option B per TJ): removed "Open the My4MLife App" entirely. Removed misleading copy about "Protégé welcome email" (no such email goes to non-Protégé buyers). Replaced with a soft assessment CTA framed as discovery, not onboarding: "Curious what else My4MLife offers? Take our free 5-minute 4M assessment →". Deployed.

### What's locked & live going into Stripe production

- Live Stripe charges enabled on two visible buttons:
  - `/solutions/gut` — Biome NS Ultra sandbox $0.50
  - `/products/cohort-workbook` — Cohort Workbook PDF $2.50
- Stripe partner-bus EventBridge rules wired for both live + test buses (6 rules).
- order-handler, subscription-handler, refund-dispute-handler all on the corrected contactId pipeline.
- DLQ has correct EventBridge resource policy.
- Retry Lambda is one-shot `at()` with `ActionAfterCompletion: DELETE`.
- CloudWatch alarms: permanent-failures depth (PRIMARY, treat-missing notBreaching) + DLQ depth (SECONDARY, 30-min sustain). Pages SNS topic `my4mlife-stripe-alerts`.

### Active member spec — locked terms (2026-05-25, unchanged)

Protégé = free signup (name + email + phone + AI/Protégé consent). Discounts: **25% off first purchase, 25% off autoship, 15% off ongoing one-time reorders.** Non-Protégés pay full retail. Chargeback = lifetime ban. App + weekly Zooms free for all Protégés.

### TJ blockers carryover (none of these block more dev work; mostly account creation)

1. `drtj@essentialmanage.com` → Cognito `Admins` group (one CLI call): `aws cognito-idp admin-add-user-to-group --user-pool-id us-east-2_kIpKnr17R --username drtj@essentialmanage.com --group-name Admins`.
2. Affiliate signups for ButcherBox / Thrive Market / Amazon Associates. Drop codes into `website/src/lib/affiliates.ts` and `apps/clientportal/src/lib/affiliates.ts`.
3. Bedrock daily token quota increase (optional).
4. Zoom S2S credentials → `zoom-ops-creds` secret (no longer blocking Week 2 unlock; needed for future Zoom auto-scheduling).
5. Phone number for SMS approval queue v2 (email approvals already working).

### Friends-and-family testing plan TJ described

TJ plans to test live $2.50 cohort-workbook purchases with friends and family. **Pipeline is ready for this — no more work required from him to enable it.** Just send them the URL: `https://my4mlife.com/products/cohort-workbook`.

### Physical fulfillment (Biome NS Ultra direct-ship from manufacturer) — NOT YET BUILT

Discussed at length 2026-06-02. We have ZERO physical-fulfillment infrastructure today:
- Shipping address not captured at checkout (Stripe's `shipping_address_collection` not enabled)
- No SKU-based fulfillment routing for physical
- No manufacturer push (email / portal / API)
- No tracking inbound endpoint
- No customer shipping-notification email
- No Fulfillment table

**Before this can be scoped**, TJ needs to ask the Biome NS manufacturer:
1. How do they want to receive orders? (email / portal / API / ShipStation / ShipHero?)
2. How do they push tracking back? (email / web form / webhook?)
3. Carriers + typical ship time?
4. Returns/replacements policy?
5. GMP/cGMP compliance documentation + insurance?
6. Pick + pack fee structure?

Three integration patterns from lightest to heaviest:
1. **Email-based** (~2-3 hours to build) — fine for <10 orders/day, brittle if missed
2. **Shared portal/spreadsheet** (~4-6 hours) — Google Sheet / Airtable, polled daily
3. **Real API integration** (~1-2 days) — requires their tech maturity; most small manufacturers don't have an API but use ShipStation etc. which is integrable

Recommendation: start with #1 once their answers are in, upgrade to #2 or #3 when volume justifies.

### Active session todo state at handoff

All in-progress items are completed. Remaining items are TJ-action / awaiting-input only (affiliate signups, Cognito group add, friends-and-family $2.50 testing, manufacturer integration scoping). Bedrock/Zoom/SMS still pending TJ.

### Verified live (post-deploy of #8)
- ✅ **Test 1 (golden-path OTP):** TJ wiped + signed up fresh as drtj@essentialmanage.com. Exactly one OTP delivered. Sign-in succeeded.
- ✅ **Test 2 (refresh mid-flow):** Refreshed on the OTP entry screen pre-code. Cached session was reused (no second InitiateAuth), no second code arrived. Months-long duplicate-OTP bug is dead on both paths.
- ⏸ **Test 3 (rate-limit error path):** Shelved per TJ 2026-06-02 — revisit before public launch. Steps documented in conversation; tl;dr is rapid resend across fresh incognito windows until Cognito's per-user rate limit trips, then verify friendly error text + no extra codes.

### New bug surfaced during Test 2 (separate from OTP) — needs fixing
**Symptom:** When TJ retook the assessment with different answers (Test 2), the email & website results showed Test 2 values correctly, but the app dashboard hydrated with Test 1's cached values.

Two likely converging causes:
1. **App localStorage not cleared on sign-out.** `audit-v1` retains the prior session's scores; on next sign-in the app reads localStorage first and shows that.
2. **Race between `audit-complete` and `protege-signup` Contact writes.** assessment.astro POSTs `audit-complete` fire-and-forget, then redirects to /become-protege which POSTs `protege-signup`. If signup wins the race, UserProfile gets seeded from whatever was in Contact *before* Test 2's write landed.

Fixes to consider:
- `apps/clientportal/src/lib/auth/cognito.ts` `signOut()` — also clear `audit-v1`, `intake-audit-scores-v1`, `workbook-*`, `basics-v1`.
- assessment.astro — `await fetch(audit-complete)` (not fire-and-forget) before navigating to /become-protege.
- protege-signup — pass the freshly-submitted scores in the request body and seed UserProfile from those, not from Contact.

Add to HIGH batch as item #11b "Assessment retake re-seeds app correctly" — TJ to confirm priority based on how often real users will retake.


# 2026-06-08 — Amazon affiliate launch + OTC bridge + gut template propagation + assessment-only Protégé + canary consistency

Nine days of shipped work since the 2026-05-31 entry. Organized thematically rather than commit-by-commit. Key commit hashes inline.

## (a) Cohort Workbook v2 + 3 live-purchase paths
- `486ddd95` — Programs dropdown went live with 3 real Stripe-backed purchase paths: **Book $79.99 / App $69.99 / Workbook $2.50**.
- `da1b64e7` — Cohort Workbook v2 — full Month-1 rebuild reflecting the locked brand voice + current 4M protocol.
- `4cf5db29` — Cohort workbook bundled into the free Protégé welcome package (no longer a separate purchase for Protégés).

## (b) Amazon Associates go-live + environmental coverage expansion
- `b52498ea` — Amazon Associates tag `my4lifeamz-20` live across the site.
- `4092ea92` — First 6 affiliate buttons across 4 environmental pages.
- `88b76823` — +21 more environmental products wired.
- `d0c34463` — Expanded to all 8 environmental categories (light/air/water/EMF/grounding/sauna/cold-plunge/mineral-bath). 27+ affiliate buttons live.

## (c) 16-category OTC supplement bridge
- `e7109951` — Interim Amazon affiliate OTC bridge launched across 16 categories while 4M-branded products are in-formula. Practitioner-grade only: Thorne, Pure Encapsulations (Pattern-verified), RiseWell, Momentous.
- New components: `InterimPickCard.astro` (single affiliate card with optional "Verify Sold by: Pattern" callout), `RxConsultCTA.astro` (single-banner Rx consult block), `OtcRxTopOptions.astro` (clean two-card OTC + Rx top section).
- New solution pages: `/solutions/muscle`, `/solutions/nervous-system`, `/solutions/alcohol`.
- Rx-only pathways (Testosterone, ED, GLP-1, Peptides, Regenerative) route directly to consult — no OTC card.

## (d) /consult rebuilt as real care-coordinator intake
- `6a2e5e59` — Old /consult was a dead-end ("Get Notified When Open"). Rebuilt as a real intake form (name/email/phone/category/best-time/note) submitting to the existing `/api/contact-form` Lambda with `formId: 'consult-intake'`. Category prefills from `?category=` query param.
- RxConsultCTA voice locked: **"Schedule a consult with one of our care coordinators and they'll connect you with a physician in our network."** (Removed "Dr. TJ personally places" and "while we onboard full telemedicine" wording — both made us look small / not-ready.)

## (e) Gut template → propagated to 15 categories
- `d585de77` — Gut page simplified to clean 2-card top + new RxConsultCTA brand voice. TJ approved as template.
- `6e8f5fac` — Template propagated to 15 categories; **Alcohol** added as #10 in Top Categories. Lower-page CTAs (MiniTwoPaths, survey-retake prompts) stripped sitewide — rule: no decision-load in mid-funnel pages, no survey-retake nudges on Rx pathways.
- Navbar Top Categories reordered to match assessment hierarchy first (Gut, Sleep, Weight, Nutrition, ED, Brain, Testosterone, Regenerative, Alcohol), then non-assessment categories below.

## (f) Hormones page → testosterone-led SEO
- `ae0c1988` — Renamed page positioning: title now **"Low Testosterone — TRT & Testosterone Therapy for Men"**. Male targeting + SEO. FoundationStackPair / TwoPathsCTA stripped — RxConsultCTA only.

## (g) Assessment-only path to Protégé — sitewide sweep
- `ae0c1988` — All direct `/become-protege` routes removed. The **only** path to Protégé is now through the assessment.
- `SolutionPage.astro` Step 3 of "Take the Solution Path" replaced — direct app-access link gone, replaced with Protégé-benefits card routing to `/assessment`.
- `FoundationStackPair.astro` — `/become-protege` swapped for `/assessment`.
- 8 environment pages — footer CTAs repointed from `app.my4mlife.com` to `/assessment`.

## (h) ED canary metaphor — consistency pass
- `a1671539` — Body copy fixed: was using "ED is the smoke / four fires" mid-page. Replaced with extended canary + coal-miner analogy consistent with the book and hero copy.
- `bbfb5469` — Assessment Q5 categoryNote tweaked: added **"like the canary in the coal mine"** explicit aside, since the assessment is many readers' first exposure and not everyone will recognize the bare metaphor.

## Book — file locations (for next session)
- **Latest PDF: [docs/book/Begin-with-the-End-in-Mind-v3.pdf](book/Begin-with-the-End-in-Mind-v3.pdf)** (Jun 5). v1 + v2 archived in same dir.
- Source markdown chapters: [docs/book/draft/](book/draft/)
- Renderer: [docs/book/render.py](book/render.py)
- Covers: [docs/book/cover/](book/cover/)
- Cohort Workbook v2: [docs/cohort-workbook/Cohort-Workbook-Month-1-v2.pdf](../docs/cohort-workbook/Cohort-Workbook-Month-1-v2.pdf)

## Memory persisted this cycle
- `project_meal_plan_email_workflow.md` — Wed email → Sat delivery → Sun Zoom → cook → repeat. Email/SMS first, app secondary.
- `project_otc_supplement_bridge.md` — 16-category locked shortlist + authorized-seller rules.
- `project_solution_page_template.md` — locked template: OtcRxTopOptions or RxConsultCTA at top, no lower-page CTAs.
- `project_alcohol_category.md` — `/solutions/alcohol`; OTC = Thorne NAC; Rx = LDN via care coordinator.

## Still pending / carry-over
- Stripe E2E walkthroughs #1 / #2 / #3.
- Bedrock daily token quota raise.
- Zoom S2S credentials.
- SMS phone-number approval.
- ButcherBox + Thrive affiliate codes — wire same pattern into `affiliates.ts` when codes drop.
- Assessment Q10 (Excessive alcohol) `solutionSlug` to be repointed from `substance-use` → `alcohol` next time assessment data is touched.
- Pre-launch blockers: TJ book read-through, Biome NS fulfillment decision, privacy/HIPAA disclosure pages, friends-and-family E2E test cycle.
- Item #11b — assessment retake re-seeds app correctly (from previous section).


# 2026-06-09 / 2026-06-10 — Pre-launch lockdown: discounts killed, coming-soon killed, assessment-as-Protégé, book v4 print-ready

Massive session. Locked the funnel, killed the noise, made the assessment do everything Protégé signup used to do. Marketing event in 2 weeks.

## (a) Book v4 — print-ready
- Added long-form first-person preface ("A Personal Note from the Author") — encyclopedia summers, Pearson-Shaw L-arginine, Texas Tech track injury → chiropractic, andropause at 40, 2005 A4M pivot.
- Dedication to Tom and Julia Mundheim (last sentence tightened: "...influence at least a small portion of the lives the two of you have already touched along the way").
- Foreword written by external consortium — Odysseus/journey-home framing. Replaces placeholder.
- Expanded "About the Author" (~75-word bio) for inside back cover.
- Stripped all placeholder/version/TBD/draft signals from manuscript.
- Endorsement outreach letter + Tier 1-3 target shortlist in `docs/book/draft/_outreach-endorsement-letters.md`. Tony Robbins flagged as warm lead via MD partner.
- **Back cover designed:** `docs/book/cover/back-cover-mockup-v1.html` + rendered PNG. Headline + foreword subhead + description + 2 pull-quotes + author block + assessment CTA + ISBN/QR placeholders. Matches front-cover navy+gold palette.
- Latest PDF: `docs/book/Begin-with-the-End-in-Mind-v4.pdf` (rename to drop "-v4" before sending to KDP).

## (b) Assessment IS the Protégé signup — single funnel locked
- Assessment results page stripped to thank-you screen: "Check your email." No on-page top-3 cards, no Protégé CTA box, no product tiles, no $199/$99 lab pricing, no broken Stripe checkout.
- `audit-complete` Lambda rewritten end-to-end:
  - Ensures Cognito user (AdminGetUser → AdminCreateUser if not exists) on userpool `us-east-2_kIpKnr17R`
  - Seeds `Users` table (UserProfile) keyed on sub with auditTop3 + auditCompletedAt + intakeAnswers (overwrites on retake — app always reflects latest)
  - Generates signed S3 URLs (7-day TTL) for book v4 + workbook v2 from `my4mlife-digital-fulfillment` bucket
  - Sends 4-card welcome email: navy top-3 card + gold book card + copper workbook card + green app card + care-coordinator footer
- IAM: added `cognito-idp:AdminGetUser/AdminCreateUser`, `s3:GetObject` on fulfillment bucket, `dynamodb:UpdateItem` on Users table.
- Env vars: `USER_PROFILE_TABLE=Users`, `COGNITO_USER_POOL_ID=us-east-2_kIpKnr17R`, `DIGITAL_FULFILLMENT_BUCKET`, `PROTEGE_BOOK_S3_KEY=begin-with-the-end-in-mind-v4.pdf`, `PROTEGE_WORKBOOK_S3_KEY=cohort-workbook-v2.pdf`.
- v4 book + v2 workbook PDFs uploaded to S3.
- TJ E2E verified the flow end-to-end (email arrived, app dashboard hydrated top 3 on second pass).

## (c) Sitewide discount kill (locked 2026-06-09)
- Every 25%/15% off, autoship perk, first-purchase discount, 90-day bundle pricing reference removed across 13 files.
- Cart shows retail-only ($199 not $149.25).
- `clientportal/products.ts`: `memberUSD = retailUSD`; "discounted" tier → "addon".
- `skus.ts` `computeDiscountPercent` neutralized to return 0.
- `protege-signup` welcome email discount line cleaned.
- `inbound-handler` system prompt cleaned — AI no longer promises member discounts (Lambda not yet deployed; takes effect on first deploy).
- `cart.astro` "Every purchase activates Protégé tier" rewritten — Protégé activates by assessment now.

## (d) Sitewide "coming soon" kill (locked 2026-06-09)
- All "Notify Me When Available", "Coming Soon", "launch pricing finalizing", "Ships soon — white-label" surfaces removed.
- 4M-branded unshipped products (Heritage Bulb line, SleepRestore, Biome NS Ultra, MitoVita, ArmorVita, OmegaCN Prime buy buttons) gone from user-facing surfaces.
- 8 environment subpages now Amazon-affiliate-only with `tag=my4lifeamz-20`.
- 3 other solution pages (self-image, healthcare-access, nutritional-supplements) had "Coming Soon" buttons replaced with `/consult` care-coordinator CTAs.
- Light page bridge sentence added: "Until we ship our own line, these are the products we recommend on Amazon."

## (e) Other red-team cleanup
- `cart.astro`: "Checkout opens when Stripe is wired (coming soon)" → "Currently unavailable — schedule a consult with a care coordinator."
- `nutrition.astro`: dead `MiniTwoPaths` import removed.
- `assessment.astro`: dead `SOLUTIONS_DATA` passthrough removed.
- `light.astro`: dropped FoundationStackPair (SleepRestore + Rx consult) — light is environmental, not Rx.
- `about.astro`: FAQ Protégé-tier copy corrected (assessment, not purchase).
- Legacy `/audit` page → 301 redirect to `/assessment`.
- `fast-start.astro`: `/audit` link → `/assessment`.

## (f) Stripe receipt fix
- `create-checkout-session` now passes `payment_intent_data: { receipt_email: body.email }` to force receipts regardless of Stripe dashboard setting.
- Deployed.

## (g) Legal docs located + 3-stage gating plan
- All legal-prepared docs live in `docs/legal/`:
  - `My_4M_Life_Notice_of_Privacy_Practices.md`
  - `My_4M_Life_AI_Communication_Consent.md` (already wired on assessment)
  - `My_4M_Life_Business_Associate_Agreement.md`
  - `My_4M_Life_Patient_Authorization.md`
  - `attorney-brief.md`
- `website/src/pages/privacy.astro` already exists (256 lines).
- Locked gating: Stage 1 discovery = no friction (assessment/email/book/workbook/app/consult intake); Stage 2 consult-time = DocuSign envelope (NPP + Patient Auth) before booking confirmed; Stage 3 telemed handoff = partner's own paperwork.
- MVP for launch = care coordinator manually sends DocuSign from their account. No code automation needed for 2-week event.

## E2E verification (TJ confirmed working)
- Assessment → email arrives with top 3 + book + workbook + app links ✅
- App sign-in → name + top 3 hydrated on dashboard ✅
- $2.50 cohort workbook Stripe purchase → workbook delivered ✅ (receipt missing pre-fix; fixed now)
- `/consult` intake form → notification reached TJ ✅

## Still pending before public marketing
- **Book covers — full wrap for KDP.** Front cover (v3c) and back cover (v1) both designed. Spine + full wrap require KDP template (page count + paper choice) — upload manuscript PDF to KDP as draft to generate the template, then render the wrap PDF here.
- **DocuSign envelope template** — write the consult-confirmation envelope content (combines NPP + Patient Authorization). Care coordinator sends manually for launch.
- **Headshot for back cover** — current `founder-tj.jpg` is being used; TJ to confirm or supply preferred photo.
- **Endorsement outreach** — work the Tony Robbins warm lead via MD partner this week. Tier 1 cold sends (Attia/Hyman/Huberman/Amen) in parallel.
- Item #11b — assessment retake re-seeds app correctly (carry-over from prior section — now LIKELY resolved by the audit-complete UserProfile-seed work, but worth a final retake test with cache cleared).
- Inbound-handler Lambda — not yet deployed; system prompt updated in source for first deploy.




---

# 2026-06-19 — Soft-launch polish: Rx card-capture, app UX overhaul, vitals tracker, email confirmations

Long working session. Everything below is committed + deployed (app + website) unless noted.

## (a) Rx funnels — pricing model finalized + card-on-file (clears P0 #1 Stripe blocker)
Final model across the 5 `/rx/*` funnels (see PRE_LAUNCH_HANDOFF.md §4 #1 for the table):
- **Peptides** + **Regenerative** → free consult, **card captured at intake (Stripe SetupIntent, no price shown, no charge)**. Card only charged after physician determines protocol + patient approves.
- **Leaky Gut (Biome NS Rx)** → GLP-style card-on-file, **$129/mo** (`price_1TiY0vBSbDAyoIVyvY1LmKfA`). Reverted an earlier free-consult conversion per TJ.
- **Testosterone** → $249 one-time eval (`price_1Tgx2C…`, TJ-verified one-time) → **$129/mo maintenance** (`price_1TiY2tBSbDAyoIVy2shKwNWE`).
- **GLP-1** unchanged.
- All `PLACEHOLDER_*` Stripe strings removed; build-verified zero placeholders.
- Hook pages deliberately stay "free consult" (card disclosed at intake step) — matches Hims buy-first/qualify-after. **Standing rule reinforced: default to the big-boys model; only surface divergences.** (see memory `feedback_conversion_first_alignment.md`)

## (b) email-sender — customer confirmation on every form submit
`/api/contact-form` now sends the customer an instant confirmation (was internal-notification-only). Tailored: `*-questionnaire` → "intake received, no charge made, coordinator in 24h"; `consult-intake` → consult ack; others → generic; `public-assessment` excluded (already gets the audit-complete welcome). Best-effort (never breaks the lead notification). Verified live. Leads route to `drtj@my4mlife.com` (confirmed `form-recipients` secret). NOTE: Rx form submits only EMAIL — they do NOT write a Contact record (leads live in the inbox, not DB).

## (c) inbound-handler Lambda — first deploy (clears P0 #4)
Deployed `my4mlife-inbound-handler` (Active, dormant — no SES trigger; MX points to Google Workspace). Upgraded its stub deploy.sh to a real idempotent IaC script.

## (d) App (clientportal) — red/green-team fixes + big UX overhaul (all deployed, TJ phone-verified)
- **P0 fixes:** dead-end Weeks 2-4 now render; mobile Settings/Sign-Out reachable; OTP resend. P1/P2: light-on-white text, coming-soon copy, off-brand blue, etc. (see `docs/APP_RED_GREEN_TEAM.md`).
- **Less-typing sweep:** workout log → one checkbox per exercise (+ Zone 2, HIIT); fasting → per-day "Stuck to my window" toggle (exact times optional); factor action-plans → tap-to-adopt chips; morning reflection → mood + "what improved" chips; weekly retest is the only number entry → new dashboard **Strength Trend** card (W1→W4 side-by-side, built to extend across months).
- **Cognitive training = reading the book.** Removed Dual-N-Back link everywhere (renderer + cognitive.ts + factors.ts); cohort practice is now a Mon-Sun "read 10+ pages of Begin with the End in Mind" checkbox. New `habitLog` store + `habitWeekRow()` helper. Nutrition: removed "Build Your Ancestral Pantry" affiliate links (shopping lists emailed pre-Sunday-Zoom) → Mon-Fri "used a recommended recipe" checkbox.
- **Dashboard:** removed the dead "comprehensive consult" Next-Step CTA.
- **Protein:** formula now **1 g per lb of IDEAL body weight** (200 lb → 200 g/day); target carries into W2/W3/W4.
- **Carry-forward rule (NEW standing rule):** data entered once auto-prepopulates later weeks unless overridden, with a "(carried from Week 1)" hint. New `carryForward()` helper; applied to W2 "why" ← personalWhy and accountability ← accountabilityTarget. (memory `feedback_carry_forward_rule.md`)
- **Vitals Tracker (NEW):** editable cumulative chart — Systolic/Diastolic/Resting pulse/SpO₂ across Baseline + Wk1-4 — on the dashboard AND top of every week. New `vitalsLog` store. "Not a medical device" disclaimer.
- **Week 2 Motivate** labels clarified to reference Week 2 (not ambiguous "this week").

## (e) Website / book / ops
- Homepage: "Take the Survey" → "Take the Assessment"; hero "Don't roll the dice" → "while the choice is still yours."
- New **4M emblem logo** rendered from PDF (SVG + PNG) and deployed (navbar, footer, favicon, OG).
- **Book v6** PDF rendered: corrected the ch.10 regenerative-delivery paragraph (intrathecal/cognitive is facility-based at credentialed Centers of Excellence, NOT in-home; joints + systemic IVs remain nationwide/mobile). 290pp. Upload **v6** (not v5) to KDP.
- **Ops:** deleted test Protégé **Randall Beasley** (randallbeasley@yahoo.com) from Cognito + Contact + Users (all verified gone) for a clean friends-and-family test.
- Added a committed read-only AWS-inspection allowlist (`.claude/settings.json`).

## (f) STILL OPEN / next steps
- **Analytics:** PostHog fully wired in BaseLayout; BLOCKED on TJ's real `phc_…` project key (self-disabling stub until then). Optional: add funnel step-events for drop-off.
- **TJ P0 tasks:** walk all 5 Rx funnels E2E with a real card (esp. peptides/leaky-gut/testosterone/regenerative — changed this session); upload book v6 to KDP + cover; `info@ → drtj@` Google Workspace forwarding.
- **Equipment-to-purchase website section:** TJ wants a pre-program order list (BP cuff + pulse ox to pair with vitals tracker, door-jam pull-up bar, foam squat/slant wedges, more). Needs product research + approval before building (no-weak-links rule, live affiliate links).
- **"Today" hub:** DEFERRED (option 2). The unmounted TodayView uses a different Adherence action-ID scheme than the live week rows AND predates all the new trackers — mounting needs ID reconciliation + a canonical-surface decision + is now stale. Treat as a post-launch project (likely a fresh build). Details in `docs/APP_RED_GREEN_TEAM.md`.
- Hook-page card mention: intentionally NOT added (big-boys match).

## 2026-09-22 (evening) — FEMALE-READINESS AUDIT BEFORE FIRST WOMAN PROTÉGÉ
First female cohort member (1,200-follower audience, likely first associate) taking /consult + MindSpan tonight.
Audited every surface she touches: /consult intake, /assessment, welcome email (audit-complete), S3 book + logbook, app.
- Book on S3 = v22 (md5 match, gender-specific front matter + women's hormone section). Logbook on S3 = v8 sweep (man/woman identity lines, women's lab lane). Welcome email copy neutral. Assessment ED question already reads "(for men)… for women, perimenopausal".
- ONE defect found + fixed + deployed: app renderer.ts Week 1/3/4 identity prompts were male-default ("the man I want to be", "my wife", "I am a man who…", "the man who finishes Month 1"). Now man/woman paired, mirroring logbook v8.
- Note: no surface captures the member's sex, so app copy can't branch per user; paired wording is the approach until intake sex is stored on UserProfile (consult already asks gender; assessment does not).

## WOMEN/MEN DOORS LIVE (2026-09-22)

Audience doors from plan §2 of `docs/plan/all-genders-midlife-reframe-2026-09-22.md` are built and deployed (Astro site only; lambdas and app untouched).

- **Pages:** `website/src/pages/women.astro` → https://my4mlife.com/women, `website/src/pages/men.astro` → https://my4mlife.com/men. Shared styles in `website/src/styles/door.css` (also carries the homepage "Who are you?" row).
- **Homepage:** midlife spine sub-line added under the hero headline; the two action doors are unchanged, with a second "Who are you?" row (For women / For men) directly beneath them. Navbar (desktop + mobile) and Footer Explore column now link both pages.
- **Sex param convention:** `?sex=female|male`. Both doors append it to **both** action CTAs — `/assessment?sex=…` and `/consult?sex=…`. `consultHref(lane?, sex?)` in `website/src/lib/siteMode.ts` now builds the query string. The assessment and consult intake consuming and persisting the value is a parallel task (plan §8 item 1) — nothing reads it yet.
- **Placeholder photos awaiting Wave 3** (`docs/design/midjourney-prompts.md`): /women hero currently `/images/scenes/morning-protocol.jpg` (non-people still life — never a male photo on that page), target `/images/wave3/w3-02.jpg`; /men hero currently `/images/hero/main.jpg`, target `/images/wave3/w3-11.jpg`. Both swaps are a one-line `src` change; the target paths are noted in a comment at the top of each page.

## 2026-09-22 (night) — MIDLIFE / BOTH-SEXES REFRAME: ALL SEVEN ITEMS SHIPPED
Direction locked (docs/plan/all-genders-midlife-reframe-2026-09-22.md). Tonight, all live/pushed:
1. Sex captured (assessment one-tap + consult prefill) → UserProfile.sex. 2. /women + /men doors + homepage "Who are you?" row + midlife sub-line.
3. Photos: TJ generates in **Artlist** (Google Imagen; NOT Midjourney — docs corrected). Placed: w3-02 women hero, w3-08 women group, w3-12m men group; men hero interim = regen-ridge; homepage has no people photo in coordinator mode. Wave 3 remaining: w3-01, w3-11 + 9 others (docs/design/wave3-artlist-prompts.md). Downloads land in ~/Downloads under Artlist names; Fable matches by eye.
4. Site copy sweep (6 files; spine sentence on Mind/Motivate/assessment). 5. App branches on sex (who() in src/lib/sex.ts) + Week 3 hormones section (ED + perimenopause canaries). 6. Logbook v9 155pp on S3 (both keys). 7. Book v23 315pp: question-nine fix, Elena week, James 52, midlife spine ×2; covers re-spun (B&W 0.709in, color 0.739in); Desktop KDP-UPLOAD v23 files; S3 refreshed. NOT uploaded to KDP — TJ reviews v23 tomorrow. Hardcover wrap still ~259pp, needs re-spin before hardcover upload.
Open: pre-2026-09-22 profiles have no sex (paired copy shown); stale docs/cohort-workbook/draft/01-09 chapter files; /about "Patriarch" photo awaits Wave 3; nav has 7 links.

## 2026-09-28 — INCIDENT: Bryan's records deleted by cleanup script (RESTORE READY)
Cause: Fable edited TARGET_EMAILS slot 5 (bryan → drtj+cardtest) but the script keys each slot to hardcoded IDENTITY_5_* IDs that still pointed at Bryan. TJ ran --execute --only drtj+cardtest@ → slot 5 ran → Bryan's Contact row + 6 PatientRecords items (record, encounter, brief, plan draft, 2 audits) deleted. Cognito user 013bd5d0… and Users row SURVIVED.
Recovery: PatientRecords PITR → table PatientRecords-restore-20260928 @ 14:50Z (ACTIVE). Contact has no PITR → rebuilt from the Users row. TJ runs infra/scripts/restore-bryan-2026-09-28.sh (dry-run) then --execute, then deletes the restore table. Cleanup script fixed: slot 5 = cardtest IDs; bryan@ in FORBIDDEN_EMAILS.
Lesson: derive slot IDs from the email (uuidv5), never hardcode; refuse to delete any contactId that has plan#/brief# rows unless explicitly named.

## 2026-09-29 — AI FRONT DOOR: STATE AT HANDOFF (session switching models)
Scope + TJ approvals: docs/plan/ai-front-door-2026-09-29.md (label 'Ask Dr. TJ's AI', first person + AI disclosure, 30-day anonymous transcripts, placement list).
LIVE: lambda my4mlife-front-door-chat (POST /api/chat, deployed 14:59Z) + ChatDock widget on the site. Both background build agents were interrupted when the prior session ended.
DONE on disk: corpus.json, scripts/build-index.mjs, eval/golden.json + run-golden.mjs, index/chunks.meta.json (1,618 chunks: site 1115 / book 244 / logbook 199 / faq 60), FAQ draft docs/plan/ai-front-door-faq-2026-09-29.md (60 Q&As, 10 flagged [TJ REVIEW]).
NOT DONE when interrupted: index/chunks.json (the embedded vectors) was never written, so the live lambda was answering from the 5-chunk fixture index/chunks.sample.json. Fable restarted 'pnpm run build-index' 2026-09-29; when it finishes: redeploy via lambdas/front-door-chat/infra/deploy.sh, run 'CHAT_URL=… node eval/run-golden.mjs', fix prompt/guard until green.
THEN: TJ reviews the 10 flagged FAQ answers + red-pens 20 live answers; re-run build-index after FAQ edits.
OTHER OPEN (unchanged): Bryan — consents signed, card on file (Mastercard 4552), packet sent to provider inbox 2026-09-28, encounter at script-written (TJ CONFIRMED intentional 2026-09-29) → Confirm charge $125 when the pharmacy order is placed. Book v23 awaiting TJ read → KDP (hardcover wrap needs re-spin). ButcherBox/Thrive Impact links + KCB videos pending TJ. Cleanup: drtj+cardtest and drtj+handofftest synthetics (slot 5/6), two stray live Stripe customers.

## 2026-09-29 — AI FRONT DOOR: LIVE ON THE REAL INDEX, GOLDEN 40/40
Lambda my4mlife-front-door-chat redeployed with index/chunks.json (1,666 chunks, 16 MB, bundled in the zip). Golden set 40/40 on two consecutive runs. Site redeployed with the two-link widget.
What changed after the interrupted build: (1) every answer ends on one exit (assessment default, consult for Rx/price/visit/comparison/booking); an optional page link may precede it; (2) src/route.ts decides the exit deterministically from the visitor's QUESTION, temperature 0; volunteered personal details always go to the assessment; (3) published prices are $249 (live visits) and $125 (Biome NS Rx per 30-day); any other figure blocks the reply, with ONE corrective retry when the draft echoed the visitor's number; (4) guard logs blockedBy (label only, never content); (5) golden dose/diagnosis checks are regexes ('re:' prefix).
Index upkeep: 'pnpm run build-index' in lambdas/front-door-chat now reuses vectors for unchanged text (a FAQ edit re-embeds ~10 chunks in seconds; REBUILD_ALL=1 forces a full ~25 min build). chunks.json is gitignored: run build-index on a fresh checkout before deploying, or the deploy falls back to the 5-chunk fixture and warns. RE-RUN build-index + deploy after any edit to the book, Logbook, site copy, or the FAQ.
Two sessions worked this in parallel on 2026-09-29 (this one + 'Continue My4MLife build from handoff'); split agreed: this session owns lambdas/front-door-chat + ChatDock, the other owns the TJ review sheet. FAQ: TJ approved the 10 flagged answers and reworded #18 (in the other session).

## 2026-12-28 — DFW delivery wording LIVE

TJ: in greater DFW, GLP syringes are hand-delivered by our own in-house care coordinators (not a delivery company), who answer questions face to face. Updated + deployed (website/deploy.sh exit 0, commit 2d91af15): /go/glp-1 DFW line, hidden GLP stack line (glpStacks.ts superDfw), /ambassadors FAQ, /rx/weight-loss step 3. Also docs/plan/glp-messaging-next-week-2027-01.md (point 3, website line, G10 script). Verified live at 402px. General HowItWorks "ships directly" step on other Rx pages left as is (not GLP-specific).

## 2026-12-28 (evening) — Count Yourself Skinny video POSTED (Facebook + Instagram), TJ "Yes, post it"
- Video = TJ's single 1:01 take (IMG_1163), trimmed to 59 s, no cuts inside (TJ: stitched cuts felt insincere). Gentle face-only color fix (cheek redness down, teeth slightly whiter). iPhone HDR → converted to SDR first, then color-corrected (doing it on HDR turned skin gray).
- Caption names the book (the take never says the title): "A lot of you told me Begin with the End in Mind was a lot…" + the counts + Amazon B0HRS79T35 (Facebook) / "Link in my bio" (Instagram) + identity line.
- Facebook Reel: facebook.com/reel/1038913475347846 (public, .srt captions uploaded, book-cover thumbnail). Instagram Reel: instagram.com/drtjmundheim/reel/Dhgt_sFKz2x (book-cover cover photo; Share to Facebook OFF).
- **Posting path changed:** Claude in Chrome is signed out and TJ won't re-sign it (worried about a new-account lockout). TJ signed in to Facebook and Instagram in the app's built-in browser pane; post from there. Its upload cap is 10 MB, so make a 720×1280 ~1.15 Mbps copy.
- Files: ~/Downloads/CYS video Dec 28/ (final video, Cover frame.jpg, Caption.txt). Not in the repo.
- Next: TJ shoots The Uninsured Decade video Dec 29 (new backdrop) for a Dec 29 evening release, plus the GLP videos. Proposed (not confirmed): UD on LinkedIn + Facebook Tue evening, G1 moves to Wed evening.
- TJ "unpin the book photos": Facebook UD post (Dec 14) UNPINNED, new video now tops the profile. Instagram pins can't be changed on the website (app only); TJ unpinned both book photos on his phone; new video now first on the grid (checked).
- TJ "Yes, do both": CYS video added to the **Facebook story** (audience = TJ's existing Friends setting, left unchanged; .srt captions; full 58.7 s fit) and **posted on LinkedIn** (personal profile, Post to Anyone, .srt captions, book-cover thumbnail, same caption + Amazon link, which LinkedIn shortened to lnkd.in). LinkedIn has no stories. TJ is now signed in to LinkedIn in the built-in browser too. Instagram story = phone only (Share → Add to story).
- 2026-12-28 late: TJ asked for max reach. Facebook story audience switched Friends → **Public** (Facebook says this also applies to the story already up). Reach audit: FB posts/reels/stories Public; **comments on public posts = Friends only** (limits reach); search-engine link off; Professional mode off; FB account still RESTRICTED for "Prescription drugs" (4 removals Dec 20–21) until Feb 19, 2027 (no ads, live or calls). IG public, personal (not professional) account, suggestions on. Proposed to TJ: FB comments → Public, FB Professional mode on, IG → Creator, FB search engines on. Awaiting TJ's yes.
- TJ "Make all four" (reach settings), done and checked: FB **comments on public posts → Public**; FB **search engines may link to profile → on**; IG switched to a **Creator** account (category Author, hidden from the profile; **did NOT connect to Facebook**; no email on the web profile). **FB pro mode NOT turned on**: its "Turn on" button agrees to Meta's Commercial Terms and sets tagging to Public, so that waits for TJ's own OK.
- TJ "Turn it on": **Facebook pro mode ON** (Meta Commercial Terms accepted by TJ's yes). Profile now shows 1.1K followers, Dashboard and the category "Author" (changed from "Digital creator" at TJ's ask, public). Kept the Custom audience (posts/reels/stories/comments Public; profile info + follow lists Friends). **Skipped** the profile frame and the public "#promode" announcement post. Tag review: both review switches ON (tags on TJ's posts + posts TJ is tagged in). "Let anyone tag you" is ON (pro mode default).

## 2026-12-28 (night): Heritage Personal Training email to Cindy: SENT (second try)
- TJ: send Cindy (Heritage business partner) the /heritage mock-up; Push Patch only (no GLP-1 in this email; TJ raises GLP-1 himself later); no client discount → $200 per approved paid order; aim to be live before Jan 1 or right after.
- Gmail draft in drtj@my4mlife.com, subject "Heritage Personal Training × My4MLife: your page is ready to look at". Asks for: Rachelle's OK on her note (incl. "30 years"), logo, legal business name + signer, statements/payment email. Then: PA-2026-11 signing link + W-9, flip HERITAGE_APPROVED, update HERITAGE metadata.email.
- Address as TJ typed it ("condy…", not "cindy…"): TJ to confirm the spelling before sending. Refill commissions left OUT of the email (agreement says refills earn $200 while active; TJ reviewing the $200 terms). TJ's Gmail signature has a typo (my4mlife.cm), so the draft signs off by hand.
- /heritage line (TJ): the My4MLife identity line in the partner band is replaced by a per-partner `tagline` prop; Heritage = "The most effective way to optimize your health, your fitness gains and your recovery. Without the pain and inconvenience of needles." Tests 12/12 (suite: only the 2 known coordinator-cta failures). **DEPLOYED 2026-12-29 01:46Z** (TJ: fix it before the sample goes out; page stays hidden): verified live at 402px, robots noindex, not in sitemap. HERITAGE_APPROVED stays false until Rachelle and Cindy give full consent (they have not yet seen the page or full pricing). CTA review given to TJ: phone buttons at ~13% (top), blend cards ~62–77%, end ~97%; the gap between ~13% and ~60% has no button. TJ: hold further changes until Rachelle and Cindy weigh in.
- TJ confirmed: Cindy's email address and spelling are correct as given. Heritage earns $200 on reorders too; any client discount Heritage chooses comes out of its $200 (TJ expects none needed). Draft updated with both lines + a hand-typed correct signature (TJ's Gmail signature reads "drtj@my4mlife.cm"; TJ to fix it in Gmail later). Draft still unsent (TJ sends). /heritage tagline change deployed (see above).
- 2026-12-28 ~8pm CT: the email TJ sent to "condyggaston@yahoo.com" BOUNCED (Yahoo 552: mailbox not found). New draft to **cindyggaston@yahoo.com** (TJ: "it must be Cindy"; SENT by TJ 02:04Z, no bounce after the first minutes). Delivery line now reads: "A six-week supply ships to their door: six patches, one applied each week. No needles." (TJ's edit: it read like a patch shipped every week.) TJ sends.
- Heritage next: wait for Cindy/Rachelle (note OK, logo, legal name + signer, payments email) → update HERITAGE metadata.email → PA-2026-11 signing link (`node infra/scripts/partner-sign-link.mjs HERITAGE`, sent only on TJ's send) + W-9 → only after their full consent: HERITAGE_APPROVED=true + deploy. TJ raises GLP-1 with them separately.

## 2026-12-28 (night): 30-day review: docs/audit/30-day-review-2026-12-28.md
- Dead links found (not fixed, TJ: nothing new tonight): /links → /solutions (404); 8 "Order via Partner" buttons → /affiliate/* (never existed); Logbook prints my4mlife.com/book (404). SEO baseline: 32 noindex pages in sitemap, structured data on 11/150 pages, 46 long descriptions. Stale "Jan 10" in ambassador kit + posts (offer ends Jan 15). Next focus per TJ: content + marketing + SEO.

## 2026-12-29: quick fixes from the 30-day review: DEPLOYED (TJ: "Yes, fix them first")
- Dead links fixed. The 6 /solutions/environment "Order via Partner" buttons now go to the matching subpage ("See the options →"). The custom sauna and cold plunge "Contact to Start" buttons now go to /contact. On /links, the dead /solutions button is removed (it duplicated the assessment button), and the social icons now point at the real FB/IG/LinkedIn (TikTok/X/YouTube placeholders removed). my4mlife.com/book now redirects to /products/begin-with-the-end-in-mind (it's printed in the Logbook).
- ", DC" removed from 21 bylines and JSON-LD blocks (about, blog index, 12 posts, links). The footer and /about legal disclaimer naming Doctor of Chiropractic are UNCHANGED (required).
- Structured data added: Organization + WebSite sitewide (BaseLayout, src/lib/schema.ts), Person on /about, Book x2 on the homepage (Amazon /dp/), and BlogPosting on posts via ArticleLayout. 145/164 built pages now carry JSON-LD.
- Sitemap: astro.config filter now drops any page whose built HTML is noindex: 150 → 118 URLs.
- Docs: "January 10" → "January 15" in the ambassador kit + weight-loss posts. HANDOFF notes are corrected.
- Live re-crawl: 0 broken my4mlife.com links. Tests: 774 pass / 2 known failures.
- STILL OPEN:
  - About 60 Amazon links on /solutions/environment/*, /equipment, /meals and similar pages are SEARCH links (amazon.com/s?k=). This breaks the one-product /dp/ rule. They need verified ASINs (TJ or computer use; Amazon blocks browser agents).
  - The ambassador kit still says "link in comments". TJ is writing new copy.
  - 46 long meta descriptions.
  - "Chiropractic background" lines on /solutions/self-image and /solutions/pain-acute: the rule says don't lead with the chiropractic chapter (TJ's call).

## 2026-12-29: content engine started (TJ: "Leave the Amazon links for later, start on content")
- Plan: docs/plan/content-engine-2027-01.md. Each video becomes an article + LinkedIn version + email (on hold) + quotes. About 10 articles by Jan 31 across three clusters (GLP questions, CYS, Uninsured Decade health side). Refresh the 3 old GLP posts: they still say "4M Cohort App", gut formula "in development", and carry old ldrglprx sameAs.
- Article 1 DRAFT (not published): docs/content/articles/01-lose-weight-without-counting-calories.md → /blog/lose-weight-without-counting-calories once TJ says yes.
- Asked TJ: Google Search Console (is it set up?), Google Business Profile (DFW service area), YouTube channel.
- Amazon search links (~60) left for later per TJ.

## 2026-12-29: Stephanie ambassador page v1: DEPLOYED HIDDEN (TJ: "Yes, deploy it hidden")
- /stephanie (website/src/pages/stephanie.astro). STEPHANIE_APPROVED=false (siteMode): noindex, out of the sitemap, unlinked. Same pattern as Heritage.
- Cards:
  - GLP → /go/glp-1?ref=STEPHANIE, with the DFW care-coordinator line.
  - Push Patch → /go/push-patch?ref=STEPHANIE&a=1.
  - BPC-157 (injectable or oral) → /consult?lane=peptides&ref=STEPHANIE.
  - Women's hormones: PLACEHOLDER per TJ → free call /consult?lane=menopause-hrt&sex=female&ref=STEPHANIE.
- The page stores pp-ref STEPHANIE for 90 days, so later orders credit her.
- Her note is a DRAFT in her voice; she approves the wording. FTC line: "I'm a My4MLife ambassador, and I earn a commission…". Photo: "S" avatar until she sends photos (set `photo` in stephanie.astro).
- /consult now sends `referredBy` (from ?ref or a stored pp-ref) in the contact-form email only, never in intakeBody. This applies to every ambassador and partner.
- Tests: 780 pass / 2 known failures. Walked at 402px: no sideways scroll, all 4 links carry ref.
- BEFORE LIVE:
  - Her note OK + photos.
  - Create the code with the push-patch-partner `ambassador STEPHANIE` command (her email stays OUT of the repo).
  - AA-2026-12 signing link + Connect onboarding.
  - TJ decides commission on BPC-157 and hormones. The agreement covers GLP + patch only.
  - Share by text, email or in person, not on Facebook or Instagram (Meta rule).
- Live check: /stephanie returns 200, robots noindex, not in the sitemap, linked from nowhere; /consult referredBy is live.

## 2026-12-29: Stephanie ambassador page v2: BUILT, NOT DEPLOYED (live /stephanie is still v1, hidden)
- TJ asked for an enterprise look. Built: dark hero (S monogram until her photos), trust strip, photo cards (GLP, Push Patch, BPC-157, "Interested in other peptides?" free-call card with no peptide names, Women's hormones), How it works, free-call band.
- Note now starts "I trust the My4MLife team" (no Dr. TJ). Still needs her approval.
- Women's hormones (TJ): $249 telemedicine visit covers the visit and prescription plan, NOT first month's medication. There is no online $249 checkout in coordinator mode, so the button requests the visit via /consult?lane=menopause-hrt&sex=female&ref=STEPHANIE and the coordinator books it and collects the $249. The old /rx/menopause-hrt/questionnaire still promises $129/mo; do not link it.
- Checked at 402px: no sideways scroll, all links carry ref=STEPHANIE, noindex. Tests 8/8, build 0.
- Next: deploy hidden only on TJ's yes.
- 2026-12-29 later: v2 DEPLOYED HIDDEN (TJ "Deploy it hidden"); live check OK (200, noindex, not in sitemap, unlinked). TJ: $249 hormone visits charged AT BOOKING. Then TJ asked for MEN's hormones too (she trains men and women; page gender-neutral, men + women pictures): added "Men's hormones" card beside women's (regen-ridge.jpg, /consult?lane=testosterone-ed&sex=male&ref=STEPHANIE, same $249 wording). Built + walked at 402px, NOT deployed yet.
- 2026-12-30: men's hormones version DEPLOYED HIDDEN (TJ "Deploy it hidden"); live check OK (200, noindex, men's card + link live, not in sitemap).
- 2026-12-30: Stephanie photo added (TJ emailed it): website/public/images/partners/stephanie/stephanie.jpg (1600px, metadata stripped), wide hero photo; hero top padding raised so the fixed menu no longer covers it. Walked 402px + 1280px. NOT deployed yet.
- 2026-12-30: photo + "A six-week supply" wording DEPLOYED HIDDEN (TJ "Deploy it hidden"); live check OK (200, noindex, photo loads, old wording gone, not in sitemap).

## 2026-12-31: Genesis 2027 patient-ed speaker deck + media package
- Source: corporate "GENESIS 2027 - PAT ED EVENT PRESENTATION.pdf" (45 slides, Joe Hunt, Dec 30). Replaces our v8 deck. Sources in docs/genesis-events/2027/ (speaker_notes.json, build_speaker_deck.py, media_package.md, build_media_package.py).
- Outputs in ~/Documents/Genesis_2027/: Speaker_Version.pptx (generic, editable title placeholders), FL_Eichten.pptx + FL_Thompson.pptx (title slide filled), Presenter_Script.pdf, Media_Package.docx (generic) + Media_Package_JISF_Florida.docx.
- Florida: Joint Implant Surgeons of Florida (office mgr Abi). Fort Myers Tue Jan 19 6pm (Performance Health Surgery Center, Dr. Eichten); Naples Wed Jan 20 7pm (Dr. Eichten); Cape Coral Thu Jan 21 6pm (Dr. Thompson). Touch-base call Jan 6/7.
- Open: confirm RSVP phone (used practice main line) + RSVP link; practice logo file for slide 1; whether posts name TJ as speaker (left out); corporate email templates say 15+/70+ vs slides 20+/75+.
