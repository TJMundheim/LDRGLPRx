// Nurture sequence content for assessment-taken-but-no-purchase members.
//
// Three stages:
//   stage 1 — fires ~15 min after assessment completion (SQS DelaySeconds cap is 900s)
//   stage 2 — fires ~3 days later (requires EventBridge Scheduler — see README TODO)
//   stage 3 — fires ~7 days later (requires EventBridge Scheduler — see README TODO)
//
// For launch, stage 1 is the only stage wired through SQS. Stages 2 + 3 are content-ready
// but their scheduling needs EventBridge Scheduler integration to clear SQS's 15-minute
// delay ceiling.

export type NurtureStage = 1 | 2 | 3;

interface TemplateContext {
  firstName: string;
  introZoomUrl: string;
  /** Comma-separated top category labels from the assessment (e.g. "Gut, Sleep, Hormones"). */
  topCategories: string;
}

const fallback = (s: string | undefined, alt: string) => (s && s.trim()) || alt;

// Interim coordinator mode (TJ 2026-09-11): every surface carries exactly ONE
// call to action, the free care-coordinator call. No prices, products,
// discounts or Rx links here. Copy rewritten 2026-12-04 for TJ's approval
// (draft: docs/launch/nurture/nurture-rewrite-draft.md).
export const CONSULT_URL = 'https://www.my4mlife.com/consult';

const SIGN_OFF = `Don't lose your identity and your dignity while you still have a choice.

Begin with the end in mind.
— Dr. TJ & the My4MLife team`;

export function emailTemplate(stage: NurtureStage, ctx: TemplateContext): { subject: string; body: string } {
  const first = fallback(ctx.firstName, 'there');
  const top = fallback(ctx.topCategories, 'your priorities');

  if (stage === 1) {
    return {
      subject: `${first}, your MindSpan results and one simple next step`,
      body: `${first},

Thanks for taking the MindSpan assessment. Your top areas came back as: ${top}.

Results like these only help if you act on them. Most people read them, nod, close the tab, and life goes on. What you do in midlife decides how much of your mind you keep later.

The simplest next step is a free call with one of our care coordinators. They'll go over your results with you, answer your questions, and point you to the right next step, whether that's a habit, a lab, or a physician in our network. No card, and no decisions on the call.

Book your free call: ${CONSULT_URL}

${SIGN_OFF}`,
    };
  }

  if (stage === 2) {
    return {
      subject: `${first}, three days since your assessment`,
      body: `${first},

Quick check-in. Three days ago you took the MindSpan assessment. Your top areas, ${top}, are still waiting on a first step.

One thing worth knowing: the 4M isn't "buy more things." It's a sequence, and the gut usually comes first. About 90% of your serotonin and half your dopamine are made in the gut. Fix the gut, and the other areas often get easier on their own.

If you're not sure where to start, that's exactly what the free care-coordinator call is for. One short call, no card, and you leave knowing your next step.

Book your free call: ${CONSULT_URL}

If something else is holding you back, reply and tell us. Sometimes the right answer is "not now," and that's fine.

${SIGN_OFF}`,
    };
  }

  // stage 3
  return {
    subject: `${first}, our last note for a while`,
    body: `${first},

It's been a week since your assessment. We won't keep emailing.

A few things worth knowing before we go quiet:

- Your results are saved. Sign in to your free My4MLife app with this email address any time, and they're still there.
- The app stays free: your daily boxes, your weekly step, and the Wednesday group session.
- When you want to talk to a person, the free care-coordinator call is always open: ${CONSULT_URL}

What you do now decides how much of your mind you keep later. We'll be here when you're ready.

${SIGN_OFF}`,
  };
}

// SMS never carries health data (HIPAA rule): no categories, no scores.
export function smsTemplate(stage: NurtureStage, ctx: TemplateContext): string {
  const first = fallback(ctx.firstName, '');
  const greet = first ? `${first}, ` : '';
  if (stage === 1) {
    return `${greet}your MindSpan results are ready. Questions? Book a free call with a care coordinator: ${CONSULT_URL} — My4MLife`;
  }
  if (stage === 2) {
    return `${greet}3 days since your assessment. Not sure where to start? Free care-coordinator call: ${CONSULT_URL} — My4MLife`;
  }
  return `${greet}last check-in from us. Your results stay saved in your free app. Free coordinator call any time: ${CONSULT_URL} — My4MLife`;
}
