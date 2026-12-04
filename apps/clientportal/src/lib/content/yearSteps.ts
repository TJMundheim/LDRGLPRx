/**
 * Year-round weekly step library ("This week's one thing").
 *
 * After the 12-week on-ramp, each week shows one baby step picked by calendar
 * month. CYS rule: keep last week's step, add one tiny thing; never miss twice.
 * Themes are the same for everyone; step order inside a month can lead with a
 * member's MindSpan top-3 factors (see yearStepEngine.ts).
 *
 * Design: docs/plan/my4mlife-at-work-year-round-2026-12-04.md
 * TJ review copy: docs/at-work/year-steps/2027-01-january.md
 *
 * Copy rules: no product, drug, supplement or brand names; no prices or
 * discounts; never print an age range; "Logbook", never the old name.
 */

export type Pillar = 'Mind' | 'Muscle' | 'Mitigate' | 'Motivate';

export interface MonthTheme {
  month: number;
  title: string;
  pillar: Pillar;
}

export interface YearStep {
  id: string; // e.g. 'jan-1-name-the-face' (kebab, unique)
  month: number; // 1-12
  order: number; // 1..n within the month
  pillar: Pillar;
  title: string; // short imperative, <= 60 chars
  why: string; // 2-3 short sentences: why this protects your mind
  how: string[]; // 2-4 short bullets
  tonight: string; // one tiny action doable tonight in under 10 minutes
  actionId: string; // exactly 'step-' + id
  target: number; // distinct days that week to count it done (1-7)
  factors?: string[]; // MindSpan factor slugs this step serves (for personalization)
  onRampTwin?: string; // work on-ramp Move actionId that covers the same ground (skipped once that Move is done)
}

/** Year 1 monthly theme calendar (draft for TJ). */
export const MONTH_THEMES: MonthTheme[] = [
  { month: 1, title: 'Fresh start: your why', pillar: 'Motivate' },
  { month: 2, title: 'Heart month: know your pressure', pillar: 'Mitigate' },
  { month: 3, title: 'Gut and brain', pillar: 'Mitigate' },
  { month: 4, title: 'Light and outdoors', pillar: 'Mitigate' },
  { month: 5, title: 'Strength month', pillar: 'Muscle' },
  { month: 6, title: 'Sleep', pillar: 'Mitigate' },
  { month: 7, title: 'Water and heat', pillar: 'Mitigate' },
  { month: 8, title: 'Air and water at home', pillar: 'Mitigate' },
  { month: 9, title: 'Know your numbers', pillar: 'Mitigate' },
  { month: 10, title: 'Brain month', pillar: 'Mind' },
  { month: 11, title: 'Family and caregivers', pillar: 'Motivate' },
  { month: 12, title: 'Never miss twice', pillar: 'Motivate' },
];

/**
 * Factor tags: every January step carries 'purpose-accountability' so the
 * month's build order (face -> why -> slot -> identity) never reshuffles.
 * Step 1 also carries 'social-connection' (it is already first, so no reorder).
 */
export const YEAR_STEPS: YearStep[] = [
  // ── January · Fresh start: your why (Motivate) ──────────────────────────
  {
    id: 'jan-1-name-the-face',
    month: 1,
    order: 1,
    pillar: 'Motivate',
    title: "Name the face you're doing this for",
    why:
      "We are built to keep promises to each other, not to ourselves. A face turns a wish into a promise, and a promise gets you out the door on the hard days. In one long-running study, people with a strong sense of purpose were about 2.4 times less likely to develop Alzheimer's.",
    how: [
      'Ask one question: who are you doing this for? Not why. Who.',
      'Pick one person, not "my family." A child, a partner, a parent, a grandchild, or yourself at eighty, pictured clearly.',
      "Say the name out loud, even if you're alone in the car.",
      'Write it where you will see it: "I am doing this for ____."',
    ],
    tonight: 'Say the name out loud. Then write it down: "I am doing this for ____."',
    actionId: 'step-jan-1-name-the-face',
    onRampTwin: 'work-name-the-face',
    target: 1,
    factors: ['purpose-accountability', 'social-connection'],
  },
  {
    id: 'jan-2-write-your-why',
    month: 1,
    order: 2,
    pillar: 'Motivate',
    title: 'Write your four-sentence why',
    why:
      "A why without a face comes out soft, and it doesn't survive February. Four true sentences give you a reason to choose the walk, the early bedtime and the real meal on the days you'd rather not. Purpose drives the everyday choices that protect your mind.",
    how: [
      "Sentence one: last week's face, by name.",
      "Sentence two: what it costs if you don't do this, in words you can picture.",
      "Sentence three: the future you're reaching for. Sentence four: the person you're deciding to be.",
      "Write it in the present tense, the way you'd say it across a kitchen table. If your throat gets tight, you got it right.",
    ],
    tonight: "Set a timer for 10 minutes and write your four sentences. Pretty doesn't matter. True does.",
    actionId: 'step-jan-2-write-your-why',
    target: 1,
    factors: ['purpose-accountability'],
  },
  {
    id: 'jan-3-keep-your-daily-slot',
    month: 1,
    order: 3,
    pillar: 'Motivate',
    title: 'Pick your daily slot and show up for it',
    why:
      "You don't need six new habits. You need one appointment with yourself at the same time each day, and the rest rides along. A morning walk banks your steps, your daylight and tonight's sleep in one trip, and all three protect your mind.",
    how: [
      'Pick the time first: before work, at lunch or after dinner. Same time every day.',
      'Pick the thing. A 20-minute walk is the easiest place to start.',
      'Read your why before you go. Keep the face in front of you.',
      'Shrink the day, not the streak. On a slammed day, five minutes counts. Never miss twice.',
    ],
    tonight: "Put your shoes by the door and set an alarm for tomorrow's slot.",
    actionId: 'step-jan-3-keep-your-daily-slot',
    onRampTwin: 'morning-routine',
    target: 5,
    factors: ['purpose-accountability'],
  },
  {
    id: 'jan-4-say-who-you-are',
    month: 1,
    order: 4,
    pillar: 'Motivate',
    title: 'Say who you are becoming, and tell one person',
    why:
      "Behaviors drift; identity wins. When you're someone who walks, a skipped day feels wrong, and your brain steers you back. Telling one person turns a private wish into a promise between two people, and those are the promises we keep.",
    how: [
      'Write one sentence that starts "I am someone who..." For example: "I am someone who protects my mind."',
      'Build it from who you\'re becoming, not the problem you fear. Not "borderline." Try "I am the one rebuilding."',
      'Tell one person: the face if you can, or a friend or the coworker you walk with. Show them your why.',
      'Keep your daily slot going. This month\'s steps stack.',
    ],
    tonight: 'Write your "I am someone who" sentence under your why. Then tell one person what you\'re doing and who it\'s for.',
    actionId: 'step-jan-4-say-who-you-are',
    target: 1,
    factors: ['purpose-accountability'],
  },
];
