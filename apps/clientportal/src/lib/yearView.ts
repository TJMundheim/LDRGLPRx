import { programWeekRaw, PROGRAM_WEEKS, WORK_ON_RAMP_WEEKS, type ProgramTrack } from './program';
import { yearStepForWeek, type WeekCard } from './yearStepEngine';
import { YEAR_STEPS, MONTH_THEMES } from './content/yearSteps';

export interface YearView {
  /** Past the 12-week on-ramp (every track). */
  pastOnRamp: boolean;
  rawWeek: number;
  headerLine: string;
  card: WeekCard | null;
  /** Work track only: weeks 13-18, the bridge into Begin with the End in Mind. */
  bridge: boolean;
  /** Bridge week 1-6 (0 outside the bridge). */
}

/**
 * Decides what the dashboard shows. Standard: weeks 1-12 keep the on-ramp view
 * (card = null). Work: 1-12 Count Yourself Skinny, 13-18 the bridge (card =
 * null; the dashboard shows the bridge step), 19+ the year-round card.
 */
export function yearViewModel(createdAt: string | Date | null | undefined, now: Date, top3?: string[], skipTwins?: Set<string>, track?: ProgramTrack | null): YearView {
  const rawWeek = programWeekRaw(createdAt, now);
  if (track === 'work') {
    if (rawWeek <= PROGRAM_WEEKS) {
      return { pastOnRamp: false, rawWeek, headerLine: `Week ${rawWeek} of ${PROGRAM_WEEKS} · Count Yourself Skinny`, card: null, bridge: false };
    }
    if (rawWeek <= WORK_ON_RAMP_WEEKS) {
      const bw = rawWeek - PROGRAM_WEEKS;
      return { pastOnRamp: true, rawWeek, headerLine: `Bridge week ${bw} of ${WORK_ON_RAMP_WEEKS - PROGRAM_WEEKS} · Begin with the End in Mind`, card: null, bridge: true };
    }
  }
  if (rawWeek <= PROGRAM_WEEKS) return { pastOnRamp: false, rawWeek, headerLine: `Week ${rawWeek} of ${PROGRAM_WEEKS}`, card: null, bridge: false };
  const card = yearStepForWeek(now, YEAR_STEPS, MONTH_THEMES, top3, skipTwins);
  const t = card.theme?.title;
  return { pastOnRamp: true, rawWeek, headerLine: t ? `Week ${rawWeek} · ${t}` : `Week ${rawWeek}`, card, bridge: false };
}
