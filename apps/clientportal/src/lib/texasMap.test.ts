import { describe, it, expect } from 'vitest';
import { TEXAS_OUTLINE, CITIES } from './texasGeo';
import { routePoints, pointAtMile, legendOrder, passedTown, outlinePath, pickLabelSpot, VIEW } from './texasMap';

const route = [
  { town: 'El Paso', mile: 0 }, { town: 'Midland', mile: 305 }, { town: 'Abilene', mile: 455 }, { town: 'Fort Worth', mile: 605 },
  { town: 'Dallas', mile: 637 }, { town: 'Waco', mile: 732 }, { town: 'Austin', mile: 834 }, { town: 'San Antonio', mile: 914 },
  { town: 'Houston', mile: 1111 }, { town: 'Galveston', mile: 1161 },
];

describe('texasGeo', () => {
  it('has a plausible outline and all ten towns', () => {
    expect(TEXAS_OUTLINE.length).toBeGreaterThanOrEqual(60);
    expect(TEXAS_OUTLINE.length).toBeLessThanOrEqual(120);
    for (const [lon, lat] of TEXAS_OUTLINE) { expect(lon).toBeGreaterThan(-107); expect(lon).toBeLessThan(-93); expect(lat).toBeGreaterThan(25.5); expect(lat).toBeLessThan(36.6); }
    for (const r of route) expect(CITIES[r.town]).toBeTruthy();
  });
  it('outline path is closed and inside the view box', () => {
    const d = outlinePath();
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...nums)).toBeLessThanOrEqual(Math.max(VIEW.w, VIEW.h));
  });
});

describe('routePoints / pointAtMile', () => {
  const pts = routePoints(route);
  it('El Paso is west of Galveston and Houston is south of Dallas', () => {
    expect(pts[0].x).toBeLessThan(pts[9].x);
    expect(pts[8].y).toBeGreaterThan(pts[4].y);
    expect(pts).toHaveLength(10);
  });
  it('skips towns it has no coordinates for', () => {
    expect(routePoints([...route, { town: 'Atlantis', mile: 1200 }])).toHaveLength(10);
  });
  it('clamps at 0 and past the finish', () => {
    expect(pointAtMile(pts, 0)).toMatchObject({ x: pts[0].x, y: pts[0].y });
    expect(pointAtMile(pts, -50)).toMatchObject({ x: pts[0].x, y: pts[0].y });
    expect(pointAtMile(pts, 1161)).toMatchObject({ x: pts[9].x, y: pts[9].y });
    expect(pointAtMile(pts, 5000)).toMatchObject({ x: pts[9].x, y: pts[9].y });
    expect(pointAtMile(pts, NaN)).toMatchObject({ x: pts[0].x, y: pts[0].y });
  });
  it('lands exactly on a town at its mile and halfway between towns', () => {
    expect(pointAtMile(pts, 455)).toMatchObject({ x: pts[2].x, y: pts[2].y });
    const mid = pointAtMile(pts, 380);
    expect(mid.x).toBeCloseTo((pts[1].x + pts[2].x) / 2, 5);
    expect(mid.y).toBeCloseTo((pts[1].y + pts[2].y) / 2, 5);
  });
});

describe('legendOrder', () => {
  it('sorts by miles desc with shared ranks on ties and stable names', () => {
    const l = legendOrder([
      { name: 'Delta', miles: 900, mine: false }, { name: 'Alpha', miles: 512, mine: true },
      { name: 'Beta', miles: 640, mine: false }, { name: 'Zed', miles: 512, mine: false }, { name: 'Title Pros', miles: 75, mine: false },
    ]);
    expect(l.map(e => [e.rank, e.name])).toEqual([[1, 'Delta'], [2, 'Beta'], [3, 'Alpha'], [3, 'Zed'], [5, 'Title Pros']]);
    expect(l.find(e => e.name === 'Alpha')!.mine).toBe(true);
  });
  it('ties of three or more share one rank', () => {
    const l = legendOrder([{ name: 'A', miles: 10, mine: false }, { name: 'B', miles: 5, mine: false }, { name: 'C', miles: 5, mine: false }, { name: 'D', miles: 5, mine: false }]);
    expect(l.map(e => e.rank)).toEqual([1, 2, 2, 2]);
  });
});

describe('passedTown', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  it('first load records and does not celebrate', () => {
    const s = mem();
    expect(passedTown(s, 'k', route, 'Abilene', 500)).toBeNull();
    expect(s.getItem('m4m_race_seen_k')).toBe('Abilene');
  });
  it('dropping back and re-crossing a town never re-shows the postcard', () => {
    const s = mem();
    passedTown(s, 'k', route, 'Abilene', 500);
    expect(passedTown(s, 'k', route, 'Fort Worth', 620)).not.toBeNull();
    expect(passedTown(s, 'k', route, 'Abilene', 500)).toBeNull();
    expect(passedTown(s, 'k', route, 'Fort Worth', 620)).toBeNull();
  });
  it('a new town celebrates once', () => {
    const s = mem();
    passedTown(s, 'k', route, 'Abilene', 500);
    expect(passedTown(s, 'k', route, 'Fort Worth', 620)).toEqual({ town: 'Fort Worth', next: 'Dallas', milesToNext: 17 });
    expect(passedTown(s, 'k', route, 'Fort Worth', 620)).toBeNull();
  });
  it('no celebration when going backwards (average dropped) but it records', () => {
    const s = mem();
    passedTown(s, 'k', route, 'Dallas', 640);
    expect(passedTown(s, 'k', route, 'Abilene', 500)).toBeNull();
    expect(s.getItem('m4m_race_seen_k')).toBe('Dallas');
  });
  it('finish has no next stop', () => {
    const s = mem();
    passedTown(s, 'k', route, 'Houston', 1115);
    expect(passedTown(s, 'k', route, 'Galveston', 1161)).toEqual({ town: 'Galveston', next: null, milesToNext: 0 });
  });
  it('works when storage throws', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(passedTown(bad, 'k', route, 'Abilene', 500)).toBeNull();
  });
});

describe('pickLabelSpot', () => {
  const dot = { x: 100, y: 100 };
  it('puts the label above by default', () => {
    const l = pickLabelSpot(dot, 'Dallas', [], { w: 400, h: 400 });
    expect(l.y).toBeLessThan(dot.y);
  });
  it('avoids a marker sitting above the dot', () => {
    const l = pickLabelSpot(dot, 'Dallas', [{ x: 100, y: 88, r: 16 }], { w: 400, h: 400 });
    expect(l.box.y0).toBeGreaterThanOrEqual(0);
    const hits = (b: any, o: any) => b.x1 > o.x - o.r && b.x0 < o.x + o.r && b.y1 > o.y - o.r && b.y0 < o.y + o.r;
    expect(hits(l.box, { x: 100, y: 88, r: 16 })).toBe(false);
  });
  it('avoids markers above and below, picking a side', () => {
    const obs = [{ x: 100, y: 86, r: 16 }, { x: 100, y: 114, r: 16 }];
    const l = pickLabelSpot(dot, 'Fort Worth', obs, { w: 400, h: 400 });
    const hits = (b: any, o: any) => b.x1 > o.x - o.r && b.x0 < o.x + o.r && b.y1 > o.y - o.r && b.y0 < o.y + o.r;
    expect(obs.some(o => hits(l.box, o))).toBe(false);
  });
  it('clamps inside the view box', () => {
    const l = pickLabelSpot({ x: 395, y: 5 }, 'Galveston', [], { w: 400, h: 400 });
    expect(l.box.x1).toBeLessThanOrEqual(400); expect(l.box.x0).toBeGreaterThanOrEqual(0);
    expect(l.box.y0).toBeGreaterThanOrEqual(0); expect(l.box.y1).toBeLessThanOrEqual(400);
  });
});
