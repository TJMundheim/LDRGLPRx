/**
 * My4MLife at Work: the 12-week on-ramp copy (work track).
 *
 * One baby step a week. CYS rule: keep last week's step and add one tiny
 * thing. Nothing here needs a purchase. Speaks as the My4MLife at Work team.
 *
 * Plan: docs/plan/at-work-employee-lane-2026-12-04.md
 * TJ review copy: docs/at-work/on-ramp/work-on-ramp.md
 *
 * Copy rules: no product, drug or brand names; no prices; never
 * print an age range; both sexes; no alcohol imagery.
 */

export interface WorkWeekCopy {
  week: number;
  actionId: string;
  why: string; // 2-3 short sentences: why this protects your mind
  how: string[]; // 2-3 concrete bullets
  tonight: string; // one tiny action for tonight
}

export const WORK_ON_RAMP: WorkWeekCopy[] = [
  {
    week: 1,
    actionId: 'work-name-the-face',
    why: "We keep promises to other people better than promises to ourselves. A face turns a wish into a promise. People with a strong sense of purpose have about 2.4 times lower Alzheimer's risk.",
    how: [
      'Ask one question: who are you doing this for? Not why. Who.',
      'Pick one person. A child, a partner, a parent, a friend, or yourself years from now.',
      'Write it where you will see it: "I am doing this for ____."',
    ],
    tonight: 'Say the name out loud. Then write it down.',
  },
  {
    week: 2,
    actionId: 'morning-routine',
    why: 'One appointment with yourself beats willpower. When the time is fixed, you stop deciding every day. Walking also sends more blood to your brain.',
    how: [
      'Pick a slot you can keep: before your shift, at lunch, or after you clock out.',
      'Walk 10 minutes in that slot. Slow is fine. Bad knees? Walk in place.',
      'Aim for 5 of 7 days. Missed one? Never miss twice.',
    ],
    tonight: 'Choose your slot and put it on your calendar or phone.',
  },
  {
    week: 3,
    actionId: 'count-water',
    why: 'A slightly dry brain works noticeably slower. Focus and mood both slip first. This is the easiest fix you will make all year.',
    how: [
      'Keep last week\'s walk. Add two glasses of water before noon.',
      'Fill a bottle at the start of your day so it is already there.',
      'Log it in My counts. Aim for 5 of 7 days.',
    ],
    tonight: 'Set a full glass or bottle where you will see it first thing tomorrow.',
  },
  {
    week: 4,
    actionId: 'work-find-numbers',
    why: 'You cannot protect what you never measured. Blood pressure and blood sugar both shape your brain over the years. Most people have never looked at theirs.',
    how: [
      'Find your last blood pressure and A1C. Check old visit papers or your patient portal.',
      'No numbers? Many pharmacies check blood pressure for free.',
      'Write them down. Keep the walk and the water going.',
    ],
    tonight: 'Look up where your last numbers are, or find your nearest pharmacy.',
  },
  {
    week: 5,
    actionId: 'count-sleep',
    why: 'Sleep is when your brain clears out its waste. A steady wake time sets your body clock for the whole day. Short or broken sleep makes everything else harder.',
    how: [
      'Keep your steps so far. Add one thing: wake at the same time every day.',
      'That includes days off, within about an hour.',
      'Log your sleep in My counts each morning. Aim for 5 of 7 days.',
    ],
    tonight: 'Pick tomorrow\'s wake time and set the alarm.',
  },
  {
    week: 6,
    actionId: 'count-chews',
    why: 'Slower eating helps you feel full sooner. It also keeps blood sugar steadier, and your brain likes steady. Most of us eat much faster than we notice.',
    how: [
      'Chew each bite 32 times at your first meal. Count the first few bites, then keep the pace.',
      'Put the fork down between bites if that helps.',
      'Log it in My counts. Aim for 5 of 7 days.',
    ],
    tonight: 'Try 32 chews on your first three bites at dinner.',
  },
  {
    week: 7,
    actionId: 'strength',
    why: 'Leg strength is one of the best predictors of staying sharp. Strong legs keep you moving, and moving keeps your brain fed. You do not need a gym.',
    how: [
      'Sit on a sturdy chair. Stand up without using your hands. Sit back down.',
      'Do 10. Use your hands if you need to, and work toward none.',
      'Three days this week is the goal.',
    ],
    tonight: 'Do 10 sit-to-stands before bed.',
  },
  {
    week: 8,
    actionId: 'count-steps',
    why: 'The least active people gain the most from each extra step. You are not chasing a big number. You are beating yesterday by a little.',
    how: [
      'Check yesterday\'s steps on your phone or watch.',
      'Beat it by 500 today. That is about five minutes of walking.',
      'Log it in My counts. Aim for 5 of 7 days.',
    ],
    tonight: 'Look at today\'s step count and write down tomorrow\'s goal: today plus 500.',
  },
  {
    week: 9,
    actionId: 'protein-breakfast',
    why: 'Protein helps you keep the muscle that protects your brain. It also keeps you full, so the afternoon cravings get quieter. Most people eat too little of it early in the day.',
    how: [
      'Make protein the first thing on your plate at your first meal: eggs, yogurt, beans, chicken or fish.',
      'Eat it before the bread or sweet stuff.',
      'Aim for 5 of 7 days. Keep chewing to 32.',
    ],
    tonight: 'Set out or buy one protein food for tomorrow\'s first meal.',
  },
  {
    week: 10,
    actionId: 'work-stop-one-thing',
    why: 'Some habits are quietly hurting your brain. Naming one makes it smaller. We call it eliminating the insulting behavior.',
    how: [
      'Pick one thing you already know is hurting you. A sugary afternoon habit, late-night screens, skipping meals, a smoke break.',
      'Write it down, then skip it today.',
      'Aim for 5 of 7 days. Do not pick two.',
    ],
    tonight: 'Write the one thing on a sticky note and put it where you will see it.',
  },
  {
    week: 11,
    actionId: 'work-bring-one',
    why: 'People who do this with others finish far more often. A buddy turns "I should" into "we will". Work is a great place to find one.',
    how: [
      'Invite one coworker, or join the company challenge if there is one.',
      'Pick the buddy yourself. Someone you like, who will say yes.',
      'Share this week\'s step with them. Check in once.',
    ],
    tonight: 'Send one coworker a short text: "Want to walk at lunch this week?"',
  },
  {
    week: 12,
    actionId: 'move-retake-assessment',
    why: 'You have built a lot of small habits. Retaking MindSpan shows where you are now, in your own numbers. Proof keeps you going.',
    how: [
      'Open the assessment and answer it fresh. Do not look back at old answers.',
      'Be honest, not hopeful. The point is to see where you really are.',
      'Look at your top 3. Keep all your steps going into the year.',
    ],
    tonight: 'Block 10 minutes tomorrow to retake MindSpan.',
  },
];

export function workWeekCopy(week: number): WorkWeekCopy | null {
  return WORK_ON_RAMP.find((w) => w.week === week) ?? null;
}
