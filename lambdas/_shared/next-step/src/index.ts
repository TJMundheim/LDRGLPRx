export type Surface = 'results' | 'brain-risk-map' | 'challenge' | 'lesson' | 'email' | 'hr-report';

export interface NextStepInput {
  surface: Surface;
  top3?: string[];
  sex?: 'male' | 'female';
  vitals?: { a1c?: number; ldl?: number; sys?: number; dia?: number; waistIn?: number; sleepAvgH?: number };
  lessonsDone?: string[];
  flags?: { energyRecovery?: boolean; challengeFinished?: boolean };
}

export interface NextStepCard {
  id: string;
  title: string;
  body: string;
  href: string | null;
  ctaLabel: string | null;
  surface: Surface;
  kind: 'product' | 'consult' | 'keep-it-up' | 'company';
}

export interface NextStepRule {
  id: string;
  match: (input: NextStepInput) => boolean;
  card: Omit<NextStepCard, 'surface'>;
}

const APPROVAL = 'You pay only if the physician approves.';

/** Solution pages that exist under website/src/pages/solutions/ (hard-coded; re-sync when pages change). */
export const SOLUTION_SLUG_ALLOWED: readonly string[] = [
  'alcohol', 'allergies', 'chronic-conditions', 'cognitive', 'dental', 'environment',
  'erectile-dysfunction', 'financial-stress', 'gut', 'health-knowledge', 'healthcare-access',
  'hormones', 'morning-routine', 'muscle', 'nervous-system', 'nutrition',
  'nutritional-supplements', 'pain-acute', 'pain-chronic', 'peptides', 'purpose-goals',
  'self-image', 'sleep', 'stress', 'substance-use', 'vitamin-d', 'weight',
];

/** Slugs with a dedicated destination instead of /solutions/<slug>. */
const SPECIAL_HREF: Record<string, string> = {
  gut: '/go/gut-repair',
  weight: '/go/glp-1',
  peptides: '/go/push-patch',
};

const LABEL: Record<string, string> = {
  alcohol: 'alcohol', allergies: 'allergies', 'chronic-conditions': 'chronic conditions',
  cognitive: 'focus and memory', dental: 'dental health', environment: 'your environment',
  'erectile-dysfunction': 'circulation and performance', 'financial-stress': 'financial stress',
  'health-knowledge': 'health knowledge', 'healthcare-access': 'healthcare access',
  hormones: 'hormones', 'morning-routine': 'your morning routine', muscle: 'strength',
  'nervous-system': 'your nervous system', nutrition: 'nutrition',
  'nutritional-supplements': 'supplements', 'pain-acute': 'pain', 'pain-chronic': 'chronic pain',
  'purpose-goals': 'purpose', 'self-image': 'self-image', sleep: 'sleep', stress: 'stress',
  'substance-use': 'substance use', 'vitamin-d': 'vitamin D',
};

const glp1 = (id: string): Omit<NextStepCard, 'surface'> => ({
  id, kind: 'product', href: '/go/glp-1',
  title: 'Here is what helps with this',
  body: `Steady blood sugar and a healthy waistline protect your brain for the long run. ${APPROVAL}`,
  ctaLabel: 'See the GLP-1 option',
});

const sleepCard = (id: string): Omit<NextStepCard, 'surface'> => ({
  id, kind: 'product', href: '/solutions/sleep',
  title: 'Here is what helps with this',
  body: 'Your brain does its cleanup while you sleep, so a little more rest goes a long way.',
  ctaLabel: 'Improve your sleep',
});

const pushPatch = (id: string): Omit<NextStepCard, 'surface'> => ({
  id, kind: 'product', href: '/go/push-patch',
  title: 'Here is what helps with this',
  body: `Better recovery means more energy for the things that keep your mind sharp. ${APPROVAL}`,
  ctaLabel: 'See the Push Patch',
});

const envCard = (id: string): Omit<NextStepCard, 'surface'> => ({
  id, kind: 'product', href: '/solutions/environment',
  title: 'Here is what helps with this',
  body: 'The light, air, and water around you shape how your brain feels every day.',
  ctaLabel: 'Fix your environment',
});

const bool = (v: unknown) => v === true;

/** First top3 slug that has a destination, in rank order. */
const firstMapped = (top3?: string[]): string | undefined =>
  (top3 ?? []).find((s) => s in SPECIAL_HREF || SOLUTION_SLUG_ALLOWED.includes(s));

const slugRule = (slug: string): NextStepRule => {
  const href = SPECIAL_HREF[slug] ?? `/solutions/${slug}`;
  let card: Omit<NextStepCard, 'surface'>;
  if (slug === 'weight') card = glp1('top3-weight');
  else if (slug === 'peptides') card = pushPatch('top3-peptides');
  else if (slug === 'sleep') card = sleepCard('top3-sleep');
  else if (slug === 'environment') card = envCard('top3-environment');
  else if (slug === 'gut') {
    card = {
      id: 'top3-gut', kind: 'product', href,
      title: 'Here is what helps with this',
      body: 'Your gut and your brain talk all day, so repairing the gut often lifts mood and clarity.',
      ctaLabel: 'Start gut repair',
    };
  } else {
    const label = LABEL[slug] ?? slug.replace(/-/g, ' ');
    card = {
      id: `top3-${slug}`, kind: 'product', href,
      title: 'Here is what helps with this',
      body: `Working on ${label} is one of the most useful things you can do for your mind.`,
      ctaLabel: `Explore ${label}`,
    };
  }
  return { id: card.id, match: (i) => firstMapped(i.top3) === slug, card };
};

const slugs = [...new Set([...Object.keys(SPECIAL_HREF), ...SOLUTION_SLUG_ALLOWED])];

export const NEXT_STEP_RULES: readonly NextStepRule[] = [
  {
    id: 'hr-lunch-and-learn',
    match: (i) => i.surface === 'hr-report',
    card: {
      id: 'hr-lunch-and-learn', kind: 'company',
      title: 'Lunch-and-learn on your top risk with the My4MLife team',
      body: 'Here is what helps with this. Dr. TJ walks your team through the biggest risk in plain language.',
      href: '/work#lunch-and-learn', ctaLabel: 'Plan a lunch-and-learn',
    },
  },
  {
    id: 'vitals-glp1',
    match: (i) => {
      const v = i.vitals;
      if (!v) return false;
      const limit = i.sex === 'female' ? 35 : 40;
      return (v.a1c !== undefined && v.a1c >= 5.7) || (v.waistIn !== undefined && v.waistIn > limit);
    },
    card: glp1('vitals-glp1'),
  },
  {
    id: 'vitals-bp-consult',
    match: (i) => (i.vitals?.sys ?? 0) >= 130 || (i.vitals?.dia ?? 0) >= 80,
    card: {
      id: 'vitals-bp-consult', kind: 'consult', href: '/consult',
      title: 'Here is what helps with this',
      body: 'Healthy blood pressure protects the small vessels in your brain. A free consult is the simple first step.',
      ctaLabel: 'Book a free consult',
    },
  },
  {
    id: 'vitals-sleep',
    match: (i) => i.vitals?.sleepAvgH !== undefined && i.vitals.sleepAvgH < 7,
    card: sleepCard('vitals-sleep'),
  },
  { id: 'flag-energy-recovery', match: (i) => bool(i.flags?.energyRecovery), card: pushPatch('flag-energy-recovery') },
  { id: 'lesson-environment', match: (i) => (i.lessonsDone ?? []).includes('environment'), card: envCard('lesson-environment') },
  ...slugs.map(slugRule),
  {
    id: 'flag-challenge-finished',
    match: (i) => bool(i.flags?.challengeFinished),
    card: {
      id: 'flag-challenge-finished', kind: 'product', href: '/solutions/muscle',
      title: 'Here is what helps with this',
      body: 'Strength is one of the best things you can build for your brain. Well done finishing the challenge.',
      ctaLabel: 'Build strength',
    },
  },
];

const KEEP_IT_UP: Omit<NextStepCard, 'surface'> = {
  id: 'keep-it-up', kind: 'keep-it-up', href: null, ctaLabel: null,
  title: 'Keep it up',
  body: 'Your numbers look good. Keep doing what you are doing, because small steady habits protect your mind.',
};

export function pickNextStep(input: NextStepInput): NextStepCard {
  const rule = NEXT_STEP_RULES.find((r) => r.match(input));
  return { ...(rule ? rule.card : KEEP_IT_UP), surface: input.surface };
}
