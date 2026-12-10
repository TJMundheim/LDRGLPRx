/**
 * Calm Switch: practices + the 3-minute guided reset (source: docs/calm-switch/LIBRARY.md, sections 1-3, 7).
 * Bonus only. Completing a reset never touches streaks or the server; the tally is local.
 */
export type Practice = { name: string; fourM: 'Mind' | 'Mitigate' | 'Muscle' | 'Motivate'; time: string; how: string };

export const CALM_LINE = 'The line between your gut and your brain. One minute to flip it.';

export const PRACTICES: Practice[] = [
  { name: 'Hum Break', fourM: 'Mind', time: '1 min', how: 'Breathe in through your nose for a slow count of 4. Close your lips and hum on the way out, low and steady, for a count of 6 to 8. Five times. If you can\'t hum where you are, do the Long Exhale.' },
  { name: 'The Long Exhale', fourM: 'Mind', time: '1 min', how: 'In through the nose for 4. Out for 6 to 8, slow and quiet, like fogging a window very gently. Five times. Nobody around you will notice.' },
  { name: 'Chew to 32', fourM: 'Mitigate', time: 'each meal', how: 'Take one bite. Put the fork down. Chew it 32 times. Slow chewing tells your gut a meal is coming, and it tells your body to slow down.' },
  { name: 'Three Breaths Before the First Bite', fourM: 'Mitigate', time: '20 sec', how: 'Before you start eating, sit back and take three slow breaths with long exhales. Put the phone face down. Your body digests best in rest mode, so start the meal there.' },
  { name: 'Cold Splash', fourM: 'Mitigate', time: '30 sec', how: 'Cold water on your face for 15 to 30 seconds, or the last 30 seconds of your shower on cold. Safety: if you have a heart condition, ask your doctor before cold exposure. Start with cool, not icy.' },
  { name: 'The 10-Minute Walk After a Meal', fourM: 'Muscle', time: '10 min', how: 'A short, easy walk after eating helps your blood sugar and your digestion, and it\'s a break from the screen. Do the Long Exhale as you go.' },
  { name: 'Car Concert', fourM: 'Motivate', time: 'the drive', how: 'Sing along, loudly, in the car. Singing is a long exhale with a buzz, the same thing as a Hum Break with a better soundtrack.' },
  { name: 'A Real Laugh', fourM: 'Motivate', time: 'any', how: 'Call the person who always makes you laugh. Share the funny thing with your team. Laughing with the people you\'re doing this for counts.' },
  { name: 'Lights-Out Exhale', fourM: 'Mind', time: '2 min', how: 'In bed, lights off: breathe in for 4, out for 8, ten times. If your mind is racing, hum quietly on the exhale.' },
];

export type ResetStep = { id: string; name: string; seconds: number; inSec: number; outSec: number; cue: string };

export function resetSteps(): ResetStep[] {
  return [
    { id: 'exhale', name: 'The Long Exhale', seconds: 60, inSec: 4, outSec: 8, cue: 'In through your nose. Out slow, like fogging a window.' },
    { id: 'hum', name: 'Hum Break', seconds: 60, inSec: 4, outSec: 8, cue: 'In through your nose. Lips closed, hum it out, low and steady.' },
    { id: 'quiet', name: 'Just breathe', seconds: 60, inSec: 0, outSec: 0, cue: 'Just breathe. Notice your shoulders.' },
  ];
}
export const RESET_SECONDS = 180;

export type PhaseInfo = { done: boolean; step: number; phase: 'in' | 'out' | 'quiet'; secondsLeft: number; stepSecondsLeft: number; scale: number };
const MIN_SCALE = 0.55;

/** Where the reset is at `elapsed` seconds: step, breath phase, whole seconds left in it, circle scale (0.55 to 1). */
export function phaseAt(elapsed: number): PhaseInfo {
  const steps = resetSteps();
  const e = Math.max(0, elapsed);
  if (e >= RESET_SECONDS) return { done: true, step: steps.length - 1, phase: 'quiet', secondsLeft: 0, stepSecondsLeft: 0, scale: MIN_SCALE };
  let idx = 0, start = 0;
  while (idx < steps.length - 1 && e >= start + steps[idx].seconds) { start += steps[idx].seconds; idx++; }
  const s = steps[idx], t = e - start, stepSecondsLeft = Math.ceil(s.seconds - t);
  if (!s.inSec) return { done: false, step: idx, phase: 'quiet', secondsLeft: stepSecondsLeft, stepSecondsLeft, scale: MIN_SCALE };
  const cyc = s.inSec + s.outSec, c = t % cyc;
  if (c < s.inSec) return { done: false, step: idx, phase: 'in', secondsLeft: Math.ceil(s.inSec - c), stepSecondsLeft, scale: MIN_SCALE + (1 - MIN_SCALE) * (c / s.inSec) };
  const o = c - s.inSec;
  return { done: false, step: idx, phase: 'out', secondsLeft: Math.ceil(s.outSec - o), stepSecondsLeft, scale: 1 - (1 - MIN_SCALE) * (o / s.outSec) };
}

export const RESETS_KEY = 'm4m_calm_resets';
export function readResets(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RESETS_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; }
}
export function recordReset(now: Date = new Date()): void {
  try { localStorage.setItem(RESETS_KEY, JSON.stringify([...readResets(), now.toISOString()].slice(-200))); } catch { /* storage unavailable */ }
}
/** Resets since Monday 00:00 local of the current week. */
export function resetsThisWeek(now: Date = new Date()): number {
  const mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  return readResets().filter(s => { const d = new Date(s); return d >= mon && d <= now; }).length;
}
