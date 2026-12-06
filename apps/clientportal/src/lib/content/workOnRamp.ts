/**
 * My4MLife at Work: the on-ramp copy (work track).
 *
 * Weeks 1-12 mirror the Count Yourself Skinny 12-week log (CYS_WEEKS), every
 * daily count explained in COUNT_WHY. Weeks 13-18 are the bridge into Begin
 * with the End in Mind (BRIDGE_WEEKS, the 2026-12-04 baby steps, kept).
 * Nothing here needs a purchase. Speaks as the My4MLife at Work team.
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
  /** CYS weeks: the log's "This week's focus" line. */
  focus?: string;
  /** Bridge week 13 only: one line that opens the next voyage. */
  intro?: string;
  why: string; // 2-3 short sentences: why this protects your mind
  how: string[]; // 2-3 concrete bullets
  tonight: string; // one tiny action for tonight
}

export const CYS_WEEKS: WorkWeekCopy[] = [
  {
    week: 1, actionId: 'count-chews',
    focus: 'The 32. Just master the chew. Everything else is extra credit.',
    why: 'Slow chewing gives your body time to say "enough" before you overshoot. It also keeps blood sugar steadier, and your brain likes steady. Most of us eat much faster than we notice.',
    how: [
      'Chew each bite 32 times. Count the first few bites, then keep the pace.',
      'Put the fork down between bites.',
      'Log your average chews per bite in My counts. The box is hit at 32.',
    ],
    tonight: 'Try 32 chews on your first three bites at dinner.',
  },
  {
    week: 2, actionId: 'count-overnight',
    focus: 'The space. Make 12 overnight hours automatic: same last bite, same first bite, every day.',
    why: 'Your body does its repair work when it is not busy digesting. A long, steady gap between your last bite and your first gives it that time. Talk to your clinician first if you take blood-sugar medicines, are pregnant, or have a history of disordered eating. Some women do better staying at 12 hours a little longer before stretching.',
    how: [
      'Pick a time for your last bite tonight. Write it down.',
      'Count forward 12 hours. That is your first bite tomorrow.',
      'Log the hours in My counts. Aim for 5 of 7 days.',
    ],
    tonight: 'Choose your last-bite time and set a phone reminder for it.',
  },
  {
    week: 3, actionId: 'morning-routine',
    focus: 'The walk. Make the morning walk the anchor: five boxes, one act.',
    why: 'Morning light and movement set your body clock and wake up your brain. When one walk hits several boxes at once, the day gets easier.',
    how: [
      'Walk 10 minutes outside, early. Slow is fine. Bad knees? Walk in place by a window.',
      'Let that walk be your steps, your morning light and your anchor.',
      'Tap Morning walk each day. Aim for 5 of 7.',
    ],
    tonight: 'Lay out your shoes and decide what time you will walk.',
  },
  {
    week: 4, actionId: 'morning-routine',
    focus: 'Protect the streak. The first month closes. If you miss a day, guard the next one like it is the whole program.',
    why: 'One missed day is nothing. Two in a row is where habits quietly die. The streak is the thing you are building.',
    how: [
      'Keep all your counts going. Add nothing new.',
      'Missed a day? A five-minute walk still counts. A shrunk day beats a skipped day.',
      'Aim for 6 of 7 walks this week.',
    ],
    tonight: 'Look at the last four weeks. Notice what is already automatic.',
  },
  {
    week: 5, actionId: 'count-overnight',
    focus: 'Stretch to 14. If 12 overnight hours feels like nothing, push dinner earlier or breakfast later.',
    why: 'Once 12 hours feels easy, a little more gives your body more time to rest and repair. Small stretches add up.',
    how: [
      'Move dinner 30 minutes earlier, or breakfast 30 minutes later, or both.',
      'Aim for 14 overnight hours on 3 days this week.',
      'Log the hours in My counts.',
    ],
    tonight: 'Pick the earlier dinner time and tell the people you eat with.',
  },
  {
    week: 6, actionId: 'cys-3-hours',
    focus: 'The 3-hour rule. Last bite to lights out: three full hours, every night this week.',
    why: 'Sleep is when your brain clears its waste. A body still digesting a late meal sleeps lighter. Three hours gives it a clean runway.',
    how: [
      'Work backward from lights out. Last bite is three hours before.',
      'Tap 3 hours before bed each night you hold it.',
      'Hungry late? Water or tea. The kitchen is closed.',
    ],
    tonight: 'Set a "kitchen closed" alarm three hours before your bedtime.',
  },
  {
    week: 7, actionId: 'count-chews',
    focus: 'Taste. You have slowed down enough to notice food again. Notice which foods stop being worth 32 chews.',
    why: 'When you slow down, taste comes back. Some foods turn out to be much less interesting than you thought. That is information, not punishment.',
    how: [
      'Keep chewing to 32 at every meal.',
      'Notice one food a day that is not worth 32 chews.',
      'Write it down. You do not have to give it up, just notice it.',
    ],
    tonight: 'At dinner, taste each bite on purpose and write down one thing you noticed.',
  },
  {
    week: 8, actionId: 'count-steps',
    focus: 'Two months strong. The counts should feel less like rules and more like reflexes. If one still fights you, make it the only focus this week.',
    why: 'Two months in, the least active people gain the most from each extra step. You are not chasing a big number. You are staying ahead of the old you.',
    how: [
      'Hit 5,000 steps on 5 days this week.',
      'A lunch walk and a post-dinner walk get you most of the way.',
      'If one count is still a fight, make it your only focus.',
    ],
    tonight: 'Check today\'s step count and decide when tomorrow\'s second walk happens.',
  },
  {
    week: 9, actionId: 'count-overnight',
    focus: 'The 16 experiment. Try a 16-hour space on two or three days, not every day. See how your body votes.',
    why: 'Some bodies love a longer gap and some do not. A short experiment tells you which one you are, without any pressure. Talk to your clinician first if you take blood-sugar medicines, are pregnant, or have a history of disordered eating. Some women do better staying at 12 hours a little longer before stretching.',
    how: [
      'Pick two or three days. Skip nothing else.',
      'Stretch the space to 16 overnight hours on those days, with your first meal built around protein.',
      'Log the hours, then note how you felt: energy, mood, hunger.',
    ],
    tonight: 'Choose which two days this week you will try the 16.',
  },
  {
    week: 10, actionId: 'work-bring-one',
    focus: 'Someone else. The program is now visible on you. Invite one person to Week 1. Teaching the 32 locks it in for life.',
    why: 'People who do this with others finish far more often. Teaching something is the fastest way to own it. Work is a great place to find your one.',
    how: [
      'Pick one person who will say yes. A coworker, a friend, someone at home.',
      'Show them the 32. Invite them to start Week 1.',
      'Tap Invite one person when you have asked.',
    ],
    tonight: 'Send one person a short text: "Want to try something with me? It starts with chewing."',
  },
  {
    week: 11, actionId: 'cys-keep-two',
    focus: 'The maintenance question. Which counts will you keep forever?',
    why: 'You cannot do everything forever, and you do not need to. Two counts done for life beat seven done for a season.',
    how: [
      'Look back at your counts. Which ones did you miss least?',
      'Pick the two you will keep for life. The walk and the 32 are strong choices.',
      'Tap Pick your keepers once you have chosen.',
    ],
    tonight: 'Write your two keepers on a sticky note and put it where you will see it.',
  },
  {
    week: 12, actionId: 'morning-routine',
    focus: 'Finish loud. Seven for seven. Then turn back to your starting line and read what you wrote.',
    why: 'Finishing well teaches your brain that you do what you say. Seven for seven is the proof. Then read the one sentence you wrote at the start: who you are doing this for.',
    how: [
      'Walk all seven days this week.',
      'Hit every count you can. Let the last week be your best.',
      'Read your starting-line sentence out loud on Sunday.',
    ],
    tonight: 'Tell one person what you finished.',
  },
];

export const BRIDGE_WEEKS: WorkWeekCopy[] = [
  {
    week: 13,
    actionId: 'work-name-the-face',
    intro: "You've finished Count Yourself Skinny. Now the next voyage: Begin with the End in Mind.",
    why: "We keep promises to other people better than promises to ourselves. A face turns a wish into a promise. People with a strong sense of purpose have about 2.4 times lower Alzheimer's risk.",
    how: [
      'Ask one question: who are you doing this for? Not why. Who.',
      'Pick one person. A child, a partner, a parent, a friend, or yourself years from now.',
      'Write it where you will see it: "I am doing this for ____."',
    ],
    tonight: 'Say the name out loud. Then write it down.',
  },
  {
    week: 14,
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
    week: 15,
    actionId: 'strength',
    why: 'Leg strength tracks with staying sharp and staying independent, and it means fewer falls. Today you retest the 30-second chair stand from week 3.',
    how: [
      'Sit on a sturdy chair, arms crossed over your chest if you can.',
      'Stand all the way up and sit back down as many times as you can in 30 seconds.',
      'Enter your number in the app. It shows your change since week 3.',
    ],
    tonight: 'Do the 30-second chair stand and enter your number.',
  },
  {
    week: 16,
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
    week: 17,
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
    week: 18,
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

export type CountWhyKey = 'walk' | 'light' | 'chews' | 'overnight' | 'steps' | 'water' | 'sleep' | 'drinks';

/** The explanation behind each daily count (work track). */
export const COUNT_WHY: Record<CountWhyKey, { label: string; why: string; how: string[] }> = {
  walk: {
    label: 'Morning walk',
    why: 'One appointment with yourself beats willpower. When the time is fixed, you stop deciding every day. Walking also sends more blood to your brain.',
    how: [
      'Pick a slot you can keep: before your shift, at lunch, or after you clock out.',
      'Walk 10 minutes in that slot. Slow is fine. Bad knees? Walk in place.',
      'Missed one? Never miss twice.',
    ],
  },
  light: {
    label: '10 min morning light',
    why: 'Bright light early in the day sets your body clock. It helps you feel awake now and sleep better tonight.',
    how: ['Step outside within an hour of waking.', 'No sunglasses if you can help it. Cloudy days still count.'],
  },
  chews: {
    label: '32 chews',
    why: 'Slower eating helps you feel full sooner. It also keeps blood sugar steadier, and your brain likes steady. Most of us eat much faster than we notice.',
    how: ['Chew each bite 32 times. Count the first few bites, then keep the pace.', 'Put the fork down between bites if that helps.'],
  },
  overnight: {
    label: 'Overnight hours',
    why: 'Overnight hours are the gap between your last bite at night and your first bite the next day. A long, steady gap gives your body time to rest and repair. Talk to your clinician first if you take blood-sugar medicines, are pregnant, or have a history of disordered eating. Some women do better staying at 12 hours a little longer before stretching.',
    how: ['Count from your last bite to your first bite.', 'Aim for 12 hours, then 14 as it gets easy.'],
  },
  steps: {
    label: 'Steps',
    why: 'The least active people gain the most from each extra step. You are not chasing a big number. You are beating yesterday by a little.',
    how: ['Check yesterday\'s steps on your phone or watch.', 'Beat yesterday by 500, and reach this week\'s goal. That is about five minutes of walking.'],
  },
  water: {
    label: '2 glasses before noon',
    why: 'A slightly dry brain works noticeably slower. Focus and mood both slip first. This is the easiest fix you will make all year.',
    how: ['Fill a bottle at the start of your day so it is already there.', 'Two glasses before noon is the goal.'],
  },
  sleep: {
    label: '7+ hours of sleep',
    why: 'Sleep is when your brain clears out its waste. A steady wake time sets your body clock for the whole day. Short or broken sleep makes everything else harder.',
    how: ['Wake at the same time every day, within about an hour on days off.', 'Log last night\'s sleep each morning.'],
  },
  drinks: {
    label: 'Alcoholic drinks today',
    why: 'Count alcoholic drinks only, not water, coffee or tea. Count them honestly. The number you write down is the one you can change. There is no target and no judgment here, just a clear picture.',
    how: ['Write the number at the end of the day.', 'Zero is a fine number. So is any other. Just write it.'],
  },
};

export function workWeekCopy(week: number): WorkWeekCopy | null {
  return CYS_WEEKS.find((w) => w.week === week) ?? BRIDGE_WEEKS.find((w) => w.week === week) ?? null;
}
