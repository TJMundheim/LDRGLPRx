/**
 * My4MLife at Work: single source of truth for every /work page.
 * Import from here. Never retype these strings in a page.
 * Rules: plain words, employer voice ("you" = the employer), NEVER a dollar figure.
 */

/** The mission line. Appears in the mission band on every At Work page. */
export const MISSION = "Don't lose your identity and your dignity while you still have a choice.";

/** What the employer sees. Exactly the five privacy lines approved on /work. */
export const PRIVACY_RULES: string[] = [
  'Your reports show group totals only. Never a name, and never one person\'s answers or scores. On the challenge board, employees can choose to show their own name.',
  'Small companies get the same full report as large ones. Health averages appear once 3 people have results.',
  'Inside a larger company, any office or team under 10 people is folded into the company total.',
  'Every employee owns their account and keeps it, even if they change jobs.',
  "You can never see or delete an employee's account.",
];

/** Company challenge rule: numbers are hidden for teams under 5. */
export const CHALLENGE_RULE = {
  minTeam: 5,
  text: 'Company challenge numbers are hidden for any team under 5 people.',
};

/** The pilot offer. Owner decision: no price is ever published. */
export const PILOT = {
  days: 90,
  employees: 'unlimited',
  price: 'free',
  label: 'Free 90-day pilot',
  reach: 'Every employee can join. No cap.',
  /** One line for under a button. */
  line: 'Free 90-day pilot. Every employee can join.',
} as const;

/** Families join free. */
export const FAMILY = 'Spouses and partners join free, any time.';

/** Co-brand line for any PEO or employer. */
export const COBRAND = 'Your logo beside ours.';

/** Incentives: the employer picks and funds the reward; we track and deliver. */
export const INCENTIVES = {
  summary:
    'You pick the reward and fund it. My4MLife tracks the milestones and delivers the reward, so you still never see a name.',
  rule: 'Rewards are for taking part, never for health results.',
  earnedFor: [
    'Finishing the assessment',
    'Keeping the daily counts',
    'Completing weeks',
    'Retaking MindSpan',
    'Company challenges',
    'Finishing lessons',
  ],
};

/** Program shape. */
export const PROGRAM = {
  phases: [
    { weeks: 'Weeks 1 to 12', h: 'Daily counts', p: 'Small daily counts that build the habits: 32 chews, steps, overnight hours, sleep, water, morning light, 3 hours before bed, a walk and drinks. One focus each week.' },
    { weeks: 'Weeks 13 to 18', h: 'The bridge', p: 'Six weeks that carry the habits into daily life.' },
    { weeks: 'Week 19 on', h: 'One new step every week', p: 'A new step every week, year-round.' },
  ],
  counts: ['32 chews', 'steps', 'overnight hours', 'sleep', 'water', 'morning light', '3 hours before bed', 'walk', 'drinks'],
  retakes: 'MindSpan retakes at week 18 and every quarter after.',
};

export interface Differentiator { h: string; p: string }

/** The 9 differentiators, employer voice. */
export const DIFFERENTIATORS: Differentiator[] = [
  { h: 'We measure the mind, not the logins', p: 'The MindSpan Score at the start, at week 18 and every quarter after. You see the group trend. Other programs report participation.' },
  { h: 'Two minutes a day, every day', p: 'Small daily counts: chews, steps, overnight hours, sleep, water and drinks. Your people build a daily habit, not a one-time challenge.' },
  { h: "Most programs stop at week 8. This one keeps going", p: '12 weeks of daily counts, a 6-week bridge, then one new step every week, year-round.' },
  { h: 'A physician behind every number', p: "When a number is off, your employee gets one clear next step, ending at a free care coordinator call and physician-led care. It is the employee's own choice. You never see it." },
  { h: 'Bring your parent', p: 'Many of your midlife employees are caring for an aging parent. They can help that parent take the MindSpan assessment and join the free program.' },
  { h: 'A book in every hand', p: 'Every employee can get the book My4MLife Wellness at Work, with your company card and a QR code. A physical thing to keep.' },
  { h: 'Here is exactly what your company sees', p: 'We publish the rule: group totals, no names unless an employee turns on "Show my name" for the challenge board, health averages once 3 people have results, challenge numbers hidden under 5, and employees keep their accounts if they leave.' },
  { h: 'A kickoff talk, no pitch', p: 'A live or recorded kickoff lunch-and-learn, led by a trained My4MLife presenter. No pitch from the stage. Trust is the product.' },
  { h: 'Your company opened a door', p: 'Your employees see a gift from you, not a business case. They never see the sales side of this program.' },
];

export interface WorkNavItem { label: string; href: string; live: boolean; button?: boolean }

/** Employer sub-nav. Set live:false to hide a link to a page not built yet. */
export const WORK_NAV: WorkNavItem[] = [
  { label: 'Home', href: '/work', live: true },
  { label: 'How it works', href: '/work/how-it-works', live: true },
  { label: 'Program', href: '/work/program', live: true },
  { label: 'MindSpan Score', href: '/work/mindspan-score', live: true },
  { label: 'Reporting', href: '/work/reporting', live: true },
  { label: 'Incentives', href: '/work/incentives', live: true },
  { label: 'Launch', href: '/work/launch', live: true },
  { label: 'Trust', href: '/work/trust', live: true },
  { label: 'Partners', href: '/work/partners', live: true },
  { label: 'Free pilot', href: '/work/pilot', live: true, button: true },
];

/** The fine print shown at the bottom of every At Work page. */
export const FINE_PRINT =
  'My4MLife provides health education and coaching. Medical care is provided by a contracted licensed telemedicine practice. Dr. TJ speaks as a health-span educator and does not provide medical care through this platform.';
