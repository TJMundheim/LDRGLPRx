import { describe, it, expect } from 'vitest';
import { buildRaceEmail } from './compose';

const base = { team: 'Alpha', miles: 470, rank: 2, ofRanked: 4, top3: [{ name: 'Beta', miles: 600 }, { name: 'Alpha', miles: 470 }, { name: 'Gamma', miles: 300 }] };

describe('buildRaceEmail', () => {
  it('past a stop: subject, last town, next stop and miles to go', () => {
    const e = buildRaceEmail(base);
    expect(e.subject).toBe('Your team rolled past Abilene');
    expect(e.html).toContain('Alpha');
    expect(e.html).toContain('470 map miles');
    expect(e.html).toContain('Fort Worth');
    expect(e.html).toContain('135 miles to go');
    expect(e.html).toContain('#2 of 4');
  });
  it('before the first stop', () => {
    expect(buildRaceEmail({ ...base, miles: 120 }).subject).toBe('Your team is on the road to Midland');
  });
  it('finished', () => {
    const e = buildRaceEmail({ ...base, miles: 1200 });
    expect(e.subject).toBe('Your team made it to Galveston!');
    expect(e.html).not.toContain('miles to go');
  });
  it('omits rank when only one team is ranked', () => {
    expect(buildRaceEmail({ ...base, rank: null, ofRanked: 1 }).html).not.toContain(' of ');
  });
  it('has the button, rule line, footer; no prices or age ranges', () => {
    const h = buildRaceEmail(base).html;
    expect(h).toContain('https://app.my4mlife.com/?from=race');
    expect(h).toContain('See the map');
    expect(h).toContain('Every 1,000 steps moves your team 5 map miles. Teams move by their average, so size doesn’t matter.'.replace('’', "'"));
    expect(h).toContain("Don't lose your identity and your dignity while you still have a choice.");
    expect(h).toContain('The My4MLife at Work team');
    expect(h).toContain('max-width:600px');
    expect(h).not.toMatch(/\$\d|\b\d{2}\s?[-–]\s?\d{2}\b|Dr\. TJ/);
  });
  it('escapes team names', () => {
    expect(buildRaceEmail({ ...base, team: '<b>x</b>' }).html).not.toContain('<b>x</b>');
  });
});
