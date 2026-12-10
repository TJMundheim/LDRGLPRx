/** Pure geometry for the Texas map: projection, route polyline, marker placement, legend order, "passed a town". */
import { TEXAS_OUTLINE, CITIES } from './texasGeo.js';
import type { RoutePoint, RaceEntry } from './texasRace.js';

const LAT0 = 31 * Math.PI / 180;
const LON_MIN = -106.7, LON_MAX = -93.5, LAT_MIN = 25.8, LAT_MAX = 36.6, PAD = 14, SCALE = 33;
const KX = Math.cos(LAT0);
export const VIEW = { w: Math.round((LON_MAX - LON_MIN) * KX * SCALE + PAD * 2), h: Math.round((LAT_MAX - LAT_MIN) * SCALE + PAD * 2) };

export function project(lat: number, lon: number) {
  return { x: +((lon - LON_MIN) * KX * SCALE + PAD).toFixed(2), y: +((LAT_MAX - lat) * SCALE + PAD).toFixed(2) };
}

export function outlinePath(): string {
  return TEXAS_OUTLINE.map(([lon, lat], i) => { const p = project(lat, lon); return `${i ? 'L' : 'M'}${p.x} ${p.y}`; }).join('') + 'Z';
}

export interface MapPoint { town: string; mile: number; x: number; y: number }
export function routePoints(route: RoutePoint[]): MapPoint[] {
  return route.filter(r => CITIES[r.town]).map(r => ({ town: r.town, mile: r.mile, ...project(...CITIES[r.town]) }));
}

/** Point on the drawn polyline at a given map mile; clamps below the start and beyond the finish. */
export function pointAtMile(pts: MapPoint[], miles: number): { x: number; y: number } {
  const m = Number.isFinite(miles) ? miles : 0;
  if (pts.length === 0) return { x: 0, y: 0 };
  if (m <= pts[0].mile) return { x: pts[0].x, y: pts[0].y };
  const last = pts[pts.length - 1];
  if (m >= last.mile) return { x: last.x, y: last.y };
  let i = 0;
  while (i < pts.length - 2 && pts[i + 1].mile <= m) i++;
  const a = pts[i], b = pts[i + 1];
  const t = b.mile === a.mile ? 0 : (m - a.mile) / (b.mile - a.mile);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export interface LegendRow extends RaceEntry { rank: number }
/** Miles desc, name asc on ties; ties share the lower number (1, 2, 3, 3, 5). */
export function legendOrder(entries: RaceEntry[]): LegendRow[] {
  const s = [...entries].sort((a, b) => b.miles - a.miles || a.name.localeCompare(b.name));
  let rank = 0;
  return s.map((e, i) => { if (i === 0 || s[i - 1].miles !== e.miles) rank = i + 1; return { ...e, rank }; });
}

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export interface Passed { town: string; next: string | null; milesToNext: number }
/** Returns a celebration only when the stored town differs AND the team moved forward. First sight just records. */
export function passedTown(store: Store, key: string, route: RoutePoint[], lastTown: string, miles: number): Passed | null {
  const k = `m4m_race_seen_${key}`;
  let prev: string | null = null;
  try { prev = store.getItem(k); } catch { return null; }
  const idx = route.findIndex(r => r.town === lastTown);
  const was = prev === null ? -2 : route.findIndex(r => r.town === prev);
  // Store only when further along the route, so dropping back and re-crossing a town never re-celebrates.
  if (prev === null || idx > was) { try { store.setItem(k, lastTown); } catch { /* private mode: fine */ } }
  if (prev === null || prev === lastTown) return null;
  if (idx <= 0 || idx <= was) return null;
  const nxt = route[idx + 1];
  return { town: lastTown, next: nxt ? nxt.town : null, milesToNext: nxt ? Math.max(0, Math.round(nxt.mile - miles)) : 0 };
}

export interface Obstacle { x: number; y: number; r: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface LabelSpot { x: number; y: number; anchor: 'start' | 'middle' | 'end'; box: Box }
const LAB_H = 12, CH_W = 6.2;
const overlapsCircle = (b: Box, o: Obstacle) => b.x1 > o.x - o.r && b.x0 < o.x + o.r && b.y1 > o.y - o.r && b.y0 < o.y + o.r;
const overlapsBox = (a: Box, b: Box) => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
/** Pick above/below/right/left of a town dot with no marker (or placed label) in the way; clamp inside the view. */
export function pickLabelSpot(dot: { x: number; y: number }, text: string, obstacles: Obstacle[], view: { w: number; h: number }, placed: Box[] = []): LabelSpot {
  const w = text.length * CH_W, g = 7;
  const cands: { x: number; y: number; anchor: LabelSpot['anchor'] }[] = [
    { x: dot.x, y: dot.y - g - 2, anchor: 'middle' }, { x: dot.x, y: dot.y + g + LAB_H, anchor: 'middle' },
    { x: dot.x + g, y: dot.y + 4, anchor: 'start' }, { x: dot.x - g, y: dot.y + 4, anchor: 'end' },
    { x: dot.x + g + 18, y: dot.y + 4, anchor: 'start' }, { x: dot.x - g - 18, y: dot.y + 4, anchor: 'end' },
    { x: dot.x, y: dot.y - g - 22, anchor: 'middle' }, { x: dot.x, y: dot.y + g + LAB_H + 16, anchor: 'middle' },
  ];
  let best: LabelSpot | null = null, bestScore = Infinity;
  for (const c of cands) {
    let x0 = c.anchor === 'middle' ? c.x - w / 2 : c.anchor === 'start' ? c.x : c.x - w;
    let dx = 0;
    if (x0 < 2) dx = 2 - x0; else if (x0 + w > view.w - 2) dx = view.w - 2 - (x0 + w);
    let dy = 0;
    const y0 = c.y - LAB_H + 2;
    if (y0 < 2) dy = 2 - y0; else if (y0 + LAB_H > view.h - 2) dy = view.h - 2 - (y0 + LAB_H);
    const box = { x0: x0 + dx, y0: y0 + dy, x1: x0 + dx + w, y1: y0 + dy + LAB_H };
    // the label must not sit on its own dot either
    const score = obstacles.filter(o => overlapsCircle(box, o)).length * 10 + placed.filter(p => overlapsBox(box, p)).length * 10
      + (overlapsCircle(box, { ...dot, r: 4 }) ? 5 : 0) + (Math.abs(dx) + Math.abs(dy)) / 10;
    if (score < bestScore) { bestScore = score; best = { x: c.x + dx, y: c.y + dy, anchor: c.anchor, box }; }
  }
  return best!;
}
