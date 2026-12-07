/** Dashboard labels for audit factor ids. Sex-neutral on purpose: a woman with
 *  a high sexual-function score must never see an erectile-dysfunction prompt. */
export const FACTOR_LABELS: Record<string, string> = {
  gut: 'Gut', 'gut-microbiome': 'Gut health', sleep: 'Sleep', weight: 'Weight',
  'weight-body-fat': 'Weight', nutrition: 'Nutrition',
  'erectile-dysfunction': 'Sexual function', 'hormone-balance': 'Hormones',
  environment: 'Environment', cognitive: 'Cognitive / brain fog', 'already-diagnosed': 'Diagnosis',
  alcohol: 'Alcohol', stress: 'Stress',
  // The 20 assessment keys, worded exactly as the website assessment shows them.
  'hearing-vision-dental': 'Hearing, vision & dental', mood: 'Mood',
  'social-connection': 'Social connection', 'mental-challenge': 'Mental challenge',
  'movement-strength': 'Movement & strength', 'pain-injury': 'Pain / injury',
  'blood-pressure': 'Blood pressure', 'blood-sugar': 'Blood sugar',
  'ldl-cholesterol': 'LDL cholesterol', 'smoking-nicotine': 'Smoking / nicotine',
  'purpose-accountability': 'Purpose & accountability',
};

export function factorLabel(id: string): string {
  return FACTOR_LABELS[id] ?? id.replace(/-/g, ' ');
}
