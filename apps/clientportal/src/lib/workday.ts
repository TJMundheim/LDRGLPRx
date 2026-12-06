/**
 * Workday-start setup (owner 2026-12-06). Private to the member; never shown to the employer.
 * Stored as one Adherence row `{date}#pref-workday` with value 1..5 (latest date wins).
 * Only labels/help for the light + walk counts adapt; the count ids never change.
 */
export type WorkdayKey = 'day' | 'before-sunrise' | 'evening' | 'overnight' | 'rotating';
export const WORKDAY_ACTION = 'pref-workday';
export const GEAR_URL = 'https://www.my4mlife.com/shift-work';

export const WORKDAY_OPTIONS: Array<{ key: WorkdayKey; value: number; label: string }> = [
  { key: 'day', value: 1, label: 'Daytime, after sunrise' },
  { key: 'before-sunrise', value: 2, label: 'Before sunrise' },
  { key: 'evening', value: 3, label: 'Evening' },
  { key: 'overnight', value: 4, label: 'Overnight' },
  { key: 'rotating', value: 5, label: 'Rotating shifts' },
];

export function workdayFromRows(rows: Array<{ dateActionId: string; value?: number | null }>): WorkdayKey | null {
  let best: { date: string; value: number } | null = null;
  for (const r of rows) {
    const i = r.dateActionId.indexOf('#');
    if (i < 0 || r.dateActionId.slice(i + 1) !== WORKDAY_ACTION || typeof r.value !== 'number') continue;
    const date = r.dateActionId.slice(0, i);
    if (!best || date >= best.date) best = { date, value: r.value };
  }
  return WORKDAY_OPTIONS.find(o => o.value === best?.value)?.key ?? null;
}

export interface WorkdayCopy { lightLabel: string; walkLabel: string; help: string[]; gear: boolean }

const DAY: WorkdayCopy = { lightLabel: '10 min morning light', walkLabel: 'Morning walk', help: [], gear: false };

export function workdayCopy(key: WorkdayKey | null): WorkdayCopy {
  switch (key) {
    case 'before-sunrise': return {
      lightLabel: '10 min of daylight before noon (first break or lunch)', walkLabel: 'First-break walk', gear: true,
      help: ['Take a window seat in your first hour if you can.', 'No daylight early? Use a 10,000-lux light box for 20 to 30 minutes early in the shift.'],
    };
    case 'evening': return {
      lightLabel: '10 min of daylight soon after you wake', walkLabel: 'Walk before your shift', gear: true,
      help: ['Step outside soon after you wake. Cloudy days still count.'],
    };
    case 'overnight': return {
      lightLabel: 'Bright light in the first half of your shift', walkLabel: 'Walk before or early in your shift', gear: true,
      help: ['Dim the light near the end of your shift.', 'Wear sunglasses on the drive home.',
        'Sleep in a blacked-out bedroom, with a white noise machine if noise is a problem.',
        'Keep the same sleep window every day, including days off.'],
    };
    case 'rotating': return {
      lightLabel: 'Bright light early in your shift', walkLabel: DAY.walkLabel, gear: true,
      help: ['Keep a core sleep block of 4+ hours at the same time every day.', 'A blacked-out bedroom and a white noise machine help the block hold.'],
    };
    default: return DAY;
  }
}
