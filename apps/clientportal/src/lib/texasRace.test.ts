import { describe, it, expect } from 'vitest';
import { raceSpot, raceSentence, type RoutePoint } from './texasRace';

const route: RoutePoint[] = [
  { town: 'El Paso', mile: 0 }, { town: 'Midland', mile: 305 }, { town: 'Abilene', mile: 455 },
  { town: 'Fort Worth', mile: 605 }, { town: 'Galveston', mile: 1161 },
];

describe('texasRace', () => {
  it('finds the last and next town from the route it is given', () => {
    expect(raceSpot(route, 512)).toMatchObject({ miles: 512, last: 'Abilene', next: 'Fort Worth', done: false });
    expect(raceSpot(route, 512).pct).toBeCloseTo(44.1, 1);
  });
  it('done and capped', () => {
    expect(raceSpot(route, 2000)).toMatchObject({ last: 'Galveston', next: null, done: true, pct: 100 });
  });
  it('negative or NaN clamps to the start', () => {
    expect(raceSpot(route, -3)).toMatchObject({ miles: 0, last: 'El Paso' });
  });
  it('sentences', () => {
    expect(raceSentence(route, 512)).toBe('Past Abilene, 512 map miles. Next stop: Fort Worth.');
    expect(raceSentence(route, 1161)).toBe('Made it to Galveston!');
    expect(raceSentence(route, 1500)).toBe('Made it to Galveston!');
    expect(raceSentence(route, 434.4)).toBe('Past Midland, 434 map miles. Next stop: Abilene.');
  });
  it('no route -> no sentence', () => {
    expect(raceSentence(undefined, 512)).toBe('');
    expect(raceSentence([], 512)).toBe('');
  });
});

describe('raceSentence before the first stop', () => {
  it('says Left El Paso, not Past El Paso', () => {
    const route = [{ town: 'El Paso', mile: 0 }, { town: 'Midland', mile: 305 }, { town: 'Galveston', mile: 1161 }];
    expect(raceSentence(route, 120)).toBe('Left El Paso, 120 map miles. Next stop: Midland.');
  });
});
