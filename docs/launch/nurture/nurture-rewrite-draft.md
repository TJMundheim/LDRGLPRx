# Nurture emails rewrite: draft for TJ (2026-12-04)

**COPY APPROVED by TJ 2026-12-04 ("The 3 emails look good").** NOT DEPLOYED: needs a deploy script and TJ's OK to deploy.

**Why:** the old copy went to every new member 15 minutes after the assessment. It said "Most men get results like this," sold a "$199 Comprehensive Consult," told people to "order the matching supplement," and offered a "first-purchase discount." All of that is superseded: both sexes since 2026-09-22, coordinator mode (one CTA, the free call) since 2026-09-11, discounts killed 2026-06-09.

**What changed:**
- One link per email: the free care-coordinator call.
- No prices, products, discounts or Rx links.
- Both sexes.
- Signed "Dr. TJ & the My4MLife team" with the identity/dignity line.
- The text messages carry no health data.

Employees (My4MLife at Work) will skip these emails entirely once the employee lane is built (docs/plan/at-work-employee-lane-2026-12-04.md).

Sample name: Sam. Sample top areas: Gut, Sleep, Hormones.

---

## Email 1: About 15 minutes after the assessment (the only stage wired today)

**Subject:** Sam, your MindSpan results and one simple next step

```text
Sam,

Thanks for taking the MindSpan assessment. Your top areas came back as: Gut, Sleep, Hormones.

Results like these only help if you act on them. Most people read them, nod, close the tab, and life goes on. What you do in midlife decides how much of your mind you keep later.

The simplest next step is a free call with one of our care coordinators. They'll go over your results with you, answer your questions, and point you to the right next step, whether that's a habit, a lab, or a physician in our network. No card, and no decisions on the call.

Book your free call: https://www.my4mlife.com/consult

Don't lose your identity and your dignity while you still have a choice.

Begin with the end in mind.
— Dr. TJ & the My4MLife team
```

**Text message:** Sam, your MindSpan results are ready. Questions? Book a free call with a care coordinator: https://www.my4mlife.com/consult — My4MLife

---

## Email 2: Day 3 (written, not scheduled yet)

**Subject:** Sam, three days since your assessment

```text
Sam,

Quick check-in. Three days ago you took the MindSpan assessment. Your top areas, Gut, Sleep, Hormones, are still waiting on a first step.

One thing worth knowing: the 4M isn't "buy more things." It's a sequence, and the gut usually comes first. About 90% of your serotonin and half your dopamine are made in the gut. Fix the gut, and the other areas often get easier on their own.

If you're not sure where to start, that's exactly what the free care-coordinator call is for. One short call, no card, and you leave knowing your next step.

Book your free call: https://www.my4mlife.com/consult

If something else is holding you back, reply and tell us. Sometimes the right answer is "not now," and that's fine.

Don't lose your identity and your dignity while you still have a choice.

Begin with the end in mind.
— Dr. TJ & the My4MLife team
```

**Text message:** Sam, 3 days since your assessment. Not sure where to start? Free care-coordinator call: https://www.my4mlife.com/consult — My4MLife

---

## Email 3: Day 7 (written, not scheduled yet)

**Subject:** Sam, our last note for a while

```text
Sam,

It's been a week since your assessment. We won't keep emailing.

A few things worth knowing before we go quiet:

- Your results are saved. Sign in to your free My4MLife app with this email address any time, and they're still there.
- The app stays free: your daily boxes, your weekly step, and the Wednesday group session.
- When you want to talk to a person, the free care-coordinator call is always open: https://www.my4mlife.com/consult

What you do now decides how much of your mind you keep later. We'll be here when you're ready.

Don't lose your identity and your dignity while you still have a choice.

Begin with the end in mind.
— Dr. TJ & the My4MLife team
```

**Text message:** Sam, last check-in from us. Your results stay saved in your free app. Free coordinator call any time: https://www.my4mlife.com/consult — My4MLife

---

## Deploy note (for later, only with TJ's OK)

- No deploy script for the nurture-worker Lambda was found in `infra/`. Per the repo rule (every deploy goes through a script), one must be written before this copy goes live.
- Before deploying, also check whether the live Lambda sends at all: audit-complete only queues stage 1 when `NURTURE_QUEUE_URL` is set on it.
- The copy lives in `lambdas/nurture-worker/src/templates.ts`. This page is rendered from that file, so the two match.
