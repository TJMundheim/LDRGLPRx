import { programWeekRaw, PROGRAM_WEEKS } from './program';
import { yearStepForWeek, type WeekCard } from './yearStepEngine';
import { YEAR_STEPS, MONTH_THEMES } from './content/yearSteps';

export interface YearView { pastOnRamp: boolean; rawWeek: number; headerLine: string; card: WeekCard | null }

/** Decides what the dashboard shows. Weeks 1-12 keep the on-ramp view (card = null). */
export function yearViewModel(createdAt: string | Date | null | undefined, now: Date, top3?: string[], skipTwins?: Set<string>): YearView {
  const rawWeek = programWeekRaw(createdAt, now);
  if (rawWeek <= PROGRAM_WEEKS) return { pastOnRamp: false, rawWeek, headerLine: `Week ${rawWeek} of ${PROGRAM_WEEKS}`, card: null };
  const card = yearStepForWeek(now, YEAR_STEPS, MONTH_THEMES, top3, skipTwins);
  const t = card.theme?.title;
  return { pastOnRamp: true, rawWeek, headerLine: t ? `Week ${rawWeek} · ${t}` : `Week ${rawWeek}`, card };
}
