/** Pure 90-day season math, anchored to 2027-01-01 (UTC). Index -1 and below = Preseason (2026-10-03..2026-12-31). */
export interface Season { index: number; label: string; start: string; end: string }
const ANCHOR = '2027-01-01', DAY = 864e5, LEN = 90;
const ms = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

export const daysBetween = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY);
export const addDays = (d: string, n: number) => iso(ms(d) + n * DAY);

export function seasonAt(index: number): Season {
  const start = addDays(ANCHOR, index * LEN);
  return { index, label: index < 0 ? 'Preseason' : `Season ${index + 1}`, start, end: addDays(start, LEN - 1) };
}

/** The season containing dateISO, plus `day` (1..90) within it. */
export function seasonFor(dateISO: string): Season & { day: number } {
  const s = seasonAt(Math.floor(daysBetween(ANCHOR, dateISO) / LEN));
  return { ...s, day: daysBetween(s.start, dateISO) + 1 };
}

/** ISO-8601 week key (Monday start), e.g. 2027-W01. */
export function isoWeek(dateISO: string): string {
  const t = ms(dateISO), thu = t - ((new Date(t).getUTCDay() + 6) % 7) * DAY + 3 * DAY;
  const year = new Date(thu).getUTCFullYear();
  return `${year}-W${String(Math.floor(daysBetween(`${year}-01-01`, iso(thu)) / 7) + 1).padStart(2, '0')}`;
}
