import { util } from '@aws-appsync/utils';

// Known action ids the app scores (audit #31 — reject typos / stale client
// versions / arbitrary ids so no invisible-effort rows can be minted).
const ALLOWED_ACTIONS = {
  'biome-ns-ultra': true, 'eating-window': true, 'protein-breakfast': true,
  'fasted-walk': true, 'strength': true, 'morning-routine': true,
  'move-pantry-purge': true, 'move-intensity': true, 'move-sleep-protocol': true,
  'move-name-your-face': true, 'move-heat-cold': true, 'move-book-labs': true,
  'move-retake-assessment': true,
  // Numeric measurements (stored with `value`, averaged per week on the dash).
  'measure-sys': true, 'measure-dia': true, 'measure-pulse': true,
  // My counts (Count Yourself Skinny): numeric `value`, notes = {"source":"manual"|"healthkit"|"airpods"}.
  'count-steps': true, 'count-chews': true, 'count-water': true, 'count-sleep': true,
  // At Work Count Yourself Skinny counts: overnight hours and drinks.
  'count-overnight': true, 'count-drinks': true,
  // At Work weight season: weekly weigh-in, `value` = lbs. Read only by work-weight-season (never returned as a weight).
  'count-weight': true,
  // Bonus action the app auto-logs at 10,000 steps.
  '10k-steps': true,
  'measure-spo2': true, 'measure-weight': true, 'measure-waist': true,
  // Lab results (My4MLife at Work Brain Risk Map): baseline + week-12 recheck only.
  'measure-a1c-baseline': true, 'measure-a1c-week12': true,
  'measure-ldl-baseline': true, 'measure-ldl-week12': true,
  // Year-round weekly steps (My4MLife at Work, week 13+). One line per step in
  // apps/clientportal/src/lib/content/yearSteps.ts; api.test.ts checks they match.
  'step-jan-1-name-the-face': true, 'step-jan-2-write-your-why': true,
  'step-jan-3-keep-your-daily-slot': true, 'step-jan-4-say-who-you-are': true,
  // My4MLife at Work employee on-ramp (program.ts WORK_MOVES).
  'work-name-the-face': true, 'work-find-numbers': true,
  'work-stop-one-thing': true, 'work-bring-one': true,
  // At Work Count Yourself Skinny dashboard actions (used by the dashboard, not only WORK_MOVES).
  'cys-light': true, 'cys-3-hours': true, 'cys-keep-two': true,
  // At Work two-minute lessons (weeks 1-18): one row = "read".
  'lesson-01': true, 'lesson-02': true, 'lesson-03': true, 'lesson-04': true, 'lesson-05': true, 'lesson-06': true,
  'lesson-07': true, 'lesson-08': true, 'lesson-09': true, 'lesson-10': true, 'lesson-11': true, 'lesson-12': true,
  'lesson-13': true, 'lesson-14': true, 'lesson-15': true, 'lesson-16': true, 'lesson-17': true, 'lesson-18': true,
  // At Work strength snacks (weekly tap), 30-second chair-stand count (`value`), and the private workday-start answer (`value` 1-5).
  // Symptom vitals (women) and the "I did it today" tap on a Move that has no count.
  'measure-hot-flashes': true, 'measure-night-wakes': true, 'work-move-done': true,
  'strength-day': true, 'chair-stand-30s': true, 'pref-workday': true,
};

export function request(ctx) {
  const userId = ctx.identity.sub;
  const { date, actionId, completed, value, notes } = ctx.args.input;
  if (!ALLOWED_ACTIONS[actionId]) {
    util.error(`unknown actionId: ${actionId}`, 'BadRequest');
  }
  // AWSDate is format-validated by AppSync; block future-dated writes so the
  // grid can't be pre-logged from the console.
  const todayStr = util.time.nowISO8601().slice(0, 10);
  if (date > todayStr) {
    util.error('cannot log a future date', 'BadRequest');
  }
  const dateActionId = `${date}#${actionId}`;
  const key = util.dynamodb.toMapValues({ userId, dateActionId });

  if (completed === false) {
    return { operation: 'DeleteItem', key };
  }

  const now = util.time.nowISO8601();
  const attrs = { completedAt: now };
  if (value !== null && value !== undefined) attrs.value = value;
  if (notes !== null && notes !== undefined) attrs.notes = notes;

  return {
    operation: 'PutItem',
    key,
    attributeValues: util.dynamodb.toMapValues(attrs),
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  const { date, actionId, completed, value, notes } = ctx.args.input;
  if (completed === false) return null;
  return {
    userId: ctx.identity.sub,
    dateActionId: `${date}#${actionId}`,
    completedAt: ctx.result?.completedAt ?? util.time.nowISO8601(),
    value: value ?? null,
    notes: notes ?? null,
  };
}
