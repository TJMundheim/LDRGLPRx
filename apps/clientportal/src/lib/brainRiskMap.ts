/**
 * Brain Risk Map — the 14 modifiable dementia risk factors from the 2024
 * Lancet Commission, mapped from data the app already holds. Pure function.
 * Factor rows carry no product names; the ONE card for the whole map comes
 * from @my4mlife/next-step.
 */
import { pickNextStep, type NextStepCard } from '@my4mlife/next-step';

export type RiskStatus = 'known' | 'unknown' | 'flagged';

export interface RiskFactor {
  key: string;
  label: string;
  plainWhy: string;
  status: RiskStatus;
  sourceNote: string;
}

export interface BrainRiskMember {
  sex?: 'male' | 'female' | null;
  top3?: string[];
  track?: string | null;
  a1c?: number | null;
  ldl?: number | null;
  sys?: number | null;
  dia?: number | null;
  waistIn?: number | null;
  avgSteps?: number | null;
  sleepAvgH?: number | null;
}

/** Next-step hrefs are site paths (/go/glp-1); the app lives on app.my4mlife.com, so point them at the marketing site. */
export const siteHref = (href: string): string => (href.startsWith('/') ? `https://my4mlife.com${href}` : href);

const NOT_TRACKED ='Not something the app tracks. Ask your doctor.';

const DEFS: Array<{ key: string; label: string; plainWhy: string }> = [
  { key: 'less-education', label: 'Less education early in life', plainWhy: 'Learning builds a deeper reserve of brain connections, and it is never too late to keep learning.' },
  { key: 'hearing-loss', label: 'Hearing loss', plainWhy: 'Untreated hearing loss makes the brain work harder and pulls people away from conversation.' },
  { key: 'high-ldl', label: 'High LDL cholesterol', plainWhy: 'Too much LDL damages the blood vessels that feed your brain.' },
  { key: 'depression', label: 'Depression', plainWhy: 'Long stretches of low mood are linked to faster memory decline.' },
  { key: 'tbi', label: 'Traumatic brain injury', plainWhy: 'Hard blows to the head raise later risk, so protect your head.' },
  { key: 'inactivity', label: 'Physical inactivity', plainWhy: 'Daily movement pushes blood and oxygen to the brain and builds new connections.' },
  { key: 'diabetes', label: 'Diabetes and high blood sugar', plainWhy: 'High blood sugar over the years injures small vessels and brain cells.' },
  { key: 'smoking', label: 'Smoking', plainWhy: 'Smoking narrows the vessels that carry oxygen to your brain.' },
  { key: 'hypertension', label: 'High blood pressure', plainWhy: 'Pressure at 130/80 or above strains the small vessels in the brain.' },
  { key: 'obesity', label: 'Obesity', plainWhy: 'Extra belly fat drives inflammation and blood sugar problems that reach the brain.' },
  { key: 'alcohol', label: 'Excessive alcohol', plainWhy: 'Heavy drinking over time shrinks brain tissue.' },
  { key: 'social-isolation', label: 'Social isolation', plainWhy: 'Regular time with people keeps the brain challenged and the mood steady.' },
  { key: 'air-pollution', label: 'Air pollution', plainWhy: 'Fine particles in the air travel to the brain and inflame it.' },
  { key: 'vision-loss', label: 'Untreated vision loss', plainWhy: 'Poor sight cuts activity and engagement, and both protect the brain.' },
];

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

type Verdict = { status: RiskStatus; sourceNote: string };

function evaluate(key: string, m: BrainRiskMember): Verdict {
  const unknown: Verdict = { status: 'unknown', sourceNote: NOT_TRACKED };
  switch (key) {
    case 'hypertension': {
      if (!num(m.sys) && !num(m.dia)) return { status: 'unknown', sourceNote: 'Log your blood pressure in Measurements.' };
      const hi = (num(m.sys) && m.sys >= 130) || (num(m.dia) && m.dia >= 80);
      return { status: hi ? 'flagged' : 'known', sourceNote: `From your blood pressure readings (${m.sys ?? '—'}/${m.dia ?? '—'}).` };
    }
    case 'diabetes':
      if (!num(m.a1c)) return { status: 'unknown', sourceNote: 'Add your A1C from your lab results.' };
      return { status: m.a1c >= 5.7 ? 'flagged' : 'known', sourceNote: `From your lab result (A1C ${m.a1c}%).` };
    case 'high-ldl':
      if (!num(m.ldl)) return { status: 'unknown', sourceNote: 'Add your LDL from your lab results.' };
      return { status: m.ldl >= 130 ? 'flagged' : 'known', sourceNote: `From your lab result (LDL ${m.ldl} mg/dL).` };
    case 'obesity': {
      if (!num(m.waistIn)) return { status: 'unknown', sourceNote: 'Log your waist in Measurements.' };
      const limit = m.sex === 'female' ? 35 : 40;
      return { status: m.waistIn > limit ? 'flagged' : 'known', sourceNote: `From your waist measurement (${m.waistIn} in; line is ${limit}).` };
    }
    case 'inactivity':
      if (!num(m.avgSteps)) return { status: 'unknown', sourceNote: 'Log your steps this week.' };
      return { status: m.avgSteps < 5000 ? 'flagged' : 'known', sourceNote: `From your step counts (${Math.round(m.avgSteps).toLocaleString('en-US')} a day this week).` };
    case 'alcohol':
      if (m.track === 'work') return { status: 'unknown', sourceNote: 'Log your drinks in My counts.' };
      return unknown;
    default:
      return unknown;
  }
}

export interface BrainRiskMap {
  factors: RiskFactor[];
  card: NextStepCard;
}

export function brainRiskMap(member: BrainRiskMember): BrainRiskMap {
  const factors: RiskFactor[] = DEFS.map(d => ({ ...d, ...evaluate(d.key, member) }));
  const n = (v: number | null | undefined) => (num(v) ? v : undefined);
  const card = pickNextStep({
    surface: 'brain-risk-map',
    sex: member.sex ?? undefined,
    vitals: {
      a1c: n(member.a1c), ldl: n(member.ldl), sys: n(member.sys), dia: n(member.dia),
      waistIn: n(member.waistIn), sleepAvgH: n(member.sleepAvgH),
    },
    top3: member.top3,
  });
  return { factors, card };
}
