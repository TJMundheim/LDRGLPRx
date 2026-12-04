import type { YearStep, MonthTheme } from './content/yearSteps';
import { startOfWeekMon } from './program';

export type WeekCard =
  | { kind: 'step'; step: YearStep; theme: MonthTheme | null; index: number }
  | { kind: 'review'; theme: MonthTheme | null; steps: YearStep[] }
  | { kind: 'keep'; theme: MonthTheme | null };

/** Month (1-12) of the Monday starting now's week, and which Monday of that month it is (1-5). */
export function mondayOfMonthIndex(now: Date): { month: number; index: number } {
  const mon = startOfWeekMon(now);
  return { month: mon.getMonth() + 1, index: Math.floor((mon.getDate() - 1) / 7) + 1 };
}

/** Sort by order, then pull steps tagged with the member's top factors forward (rank order). Stable. */
export function orderForMember(steps: YearStep[], top3: string[] = []): YearStep[] {
  const base = [...steps].sort((a, b) => a.order - b.order);
  const rank = (s: YearStep) => {
    const r = top3.findIndex(f => s.factors?.includes(f));
    return r === -1 ? top3.length : r;
  };
  return base
    .map((s, i) => ({ s, i, r: rank(s) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map(x => x.s);
}

export function yearStepForWeek(
  now: Date,
  steps: YearStep[],
  themes: MonthTheme[],
  top3: string[] = [],
  skipTwins?: Set<string>,
): WeekCard {
  const { month, index } = mondayOfMonthIndex(now);
  const theme = themes.find(t => t.month === month) ?? null;
  const monthSteps = orderForMember(steps.filter(s => s.month === month && !(s.onRampTwin && skipTwins?.has(s.onRampTwin))), top3);
  if (monthSteps.length === 0) return { kind: 'keep', theme };
  if (index > monthSteps.length) return { kind: 'review', theme, steps: monthSteps };
  return { kind: 'step', step: monthSteps[index - 1], theme, index };
}
