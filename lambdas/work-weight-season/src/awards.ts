/** Leaders and awards for opted-in people of one ranked company. Output carries names, pct, weeks only. */
import { consistentWeeks, heldItOff, inSeason, personPct, type W } from './weigh';
import { seasonAt, type Season } from './season';

export interface Person { id: string; name: string }
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function buildAwards(people: Person[], all: Map<string, W[]>, season: Season) {
  const rows = people.map(p => {
    const cur = inSeason(all.get(p.id), season), r = personPct(cur);
    return { ...p, pct: r ? r.pct : null, weeks: consistentWeeks(cur) };
  });
  const leaders = rows.flatMap(r => (r.pct !== null && r.pct > 0 ? [{ name: r.name, pct: r.pct }] : []))
    .sort((a, b) => b.pct - a.pct || byName(a, b)).slice(0, 10);
  const cons = rows.filter(r => r.weeks > 0).sort((a, b) => b.weeks - a.weeks || (b.pct ?? 0) - (a.pct ?? 0) || byName(a, b))[0];
  const k2 = season.index - 2 >= -1 ? seasonAt(season.index - 2) : null;
  let held: { season: string; names: string[] } | null = null;
  if (k2) {
    const k1 = seasonAt(season.index - 1);
    const names = people.filter(p => {
      const ws = all.get(p.id) ?? [];
      return heldItOff(inSeason(ws, k2), inSeason(ws, k1));
    }).map(p => p.name).sort((a, b) => a.localeCompare(b));
    if (names.length) held = { season: k2.label, names };
  }
  return { leaders, awards: { top: leaders[0] ?? null, consistent: cons ? { name: cons.name, weeks: cons.weeks } : null, heldItOff: held } };
}
