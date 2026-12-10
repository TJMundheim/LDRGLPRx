/** Texas map race helpers. The route comes from the API; nothing here hard-codes it. */
export interface RoutePoint { town: string; mile: number }
/** One team or company on the map. Names only; never a person. */
export interface RaceEntry { name: string; miles: number; mine: boolean }

export function raceSpot(route: RoutePoint[], m: number) {
  const miles = Math.max(0, Math.round(Number.isFinite(m) ? m : 0));
  const end = route[route.length - 1];
  const done = miles >= end.mile;
  let i = 0;
  while (i < route.length - 1 && route[i + 1].mile <= miles) i++;
  const nxt = done ? null : route[i + 1];
  return { miles, last: route[i].town, next: nxt ? nxt.town : null, done, pct: Math.min(100, (miles / end.mile) * 100) };
}

/** "Past Abilene, 512 map miles. Next stop: Fort Worth." / "Made it to Galveston!" / '' without a usable route. */
export function raceSentence(route: RoutePoint[] | undefined, m: number | null | undefined): string {
  if (!Array.isArray(route) || route.length < 2 || typeof m !== 'number') return '';
  const s = raceSpot(route, m);
  if (s.done) return `Made it to ${s.last}!`;
  const where = s.last === route[0].town ? `Left ${s.last}` : `Past ${s.last}`;
  return `${where}, ${s.miles.toLocaleString('en-US')} map miles. Next stop: ${s.next}.`;
}
