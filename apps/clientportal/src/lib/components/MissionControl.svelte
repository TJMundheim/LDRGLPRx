<script lang="ts">
  /**
   * MissionControl — single-surface rework (TJ 2026-07-06 shakedown).
   *
   * ONE page, no click-outs: score hero → this week's Move + tappable 7-day
   * tape grid (backfillable for the whole current week) → measurements trends →
   * month dots → 12-week bars → cohort call/attest → Move ladder.
   *
   * One source of truth: the Adherence table. Legacy workbook pages carry
   * curriculum/reflections/strength-testing only.
   */
  import { onMount } from 'svelte';
  import {
    listMyAdherence,
    recordAdherence,
    upcomingEvents,
    upsertMyProfile,
    getMyProfile,
    getMyOrgCode,
    getMyWorkStart,
  } from '../api/operations.js';
  import type { AdherenceEntry, Event, UserProfile } from '../api/generated.js';
  import { focusPills, parseAwsJson } from '../focusPills.js';
  import { who, normalizeSex } from '../sex.js';
  import { riskLoadFromScores, adherencePctForWindow, mindspanBand } from '../mindspan.js';
  import { SCORED_CATEGORY_COUNT } from '../data/audit.js';
  import {
    movesFor, PROGRAM_WEEKS, moveForWeek, completedOnRampIds, bridgeMoveForWeek, workDailyTargets, type ProgramTrack, programAnchor, calendarWeek, memberWeek, startOfWeekMon,
    moveProgress, movesCompleted, programCumulativePct, programWeekRaw, daysHitInWeek,
    weeklyPctSeries, weeklyAggregate,
  } from '../program.js';
  import { pushToast } from '../toast/toast.svelte.js';
  import { yearViewModel } from '../yearView.js';
  import { workWeekCopy } from '../content/workOnRamp.js';
  import CountsCard from './CountsCard.svelte';
  import BrainRiskMap from './BrainRiskMap.svelte';
  import CompanyChallengeCard from './CompanyChallengeCard.svelte';
  import WeightSeasonCard from './WeightSeasonCard.svelte';
  import WorkExtras from './WorkExtras.svelte';
  import LessonCard from './LessonCard.svelte';
  import HomeMore from './HomeMore.svelte';
  import WorkHero from './WorkHero.svelte';
  import CalmSwitchCard from './CalmSwitchCard.svelte';
  import { heroModel } from '../workHome.js';
  import { countFieldsFor } from '../counts.js';
  import StrengthCard from './StrengthCard.svelte';
  import WorkdayPicker from './WorkdayPicker.svelte';
  import { workdayFromRows, workdayCopy, WORKDAY_ACTION, WORKDAY_OPTIONS, type WorkdayKey } from '../workday.js';
  import { strengthVisible, chairStandSummary } from '../strength.js';
  import { isWorkMember } from '../workExtras.js';
  import { memberStartAt } from '../program.js';
  import { greeting } from '../greeting.js';
  import { retakeUrl } from '../thenVsNow.js';
  import { LAB_FIELDS, LAB_PHASES, labActionId, parseLab, latestLab, currentLab, type LabId, type LabPhase } from '../labs.js';
  import { weekSummary } from '../counts.js';

  // myOrg: App's single getMyOrgCode result (null = fetch failed). undefined = fetch it here.
  type Props = { firstName?: string; myOrg?: { orgCode?: string | null; programTrack?: string | null; familyTag?: string | null; familyKind?: string | null } | null };
  const { firstName = '', myOrg = undefined }: Props = $props();

  function ymd(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function addDays(d: Date, n: number): Date { const c = new Date(d); c.setDate(c.getDate() + n); return c; }

  // Clock is reactive so a resumed PWA session rolls over at midnight / Monday
  // instead of logging taps to yesterday's date (audit #18).
  let nowTick = $state(new Date());
  const now = $derived(nowTick);
  const today = $derived(ymd(now));

  let loading = $state(true);
  let entries = $state<AdherenceEntry[]>([]);
  let profile = $state<Partial<UserProfile> | null>(null);
  let weeklyEvent = $state<Event | null>(null);
  let saving = $state<Record<string, boolean>>({});

  // Program clock anchors to the SIGNUP week; the calendar alone paces it
  // (TJ 2026-10-30). The cohort-call tick is recorded but no longer gates.
  // 'work' only when the profile says so; missing/failed/anything else = standard.
  let programTrack = $state<string | null>(null);
  // Work members count from the day they switched to work (workStartedAt), else createdAt.
  let workStartedAt = $state<string | null>(null);
  const startAt = $derived(memberStartAt(programTrack, (profile?.createdAt as string | undefined) ?? null, workStartedAt));
  const anchor = $derived(programAnchor(startAt, now));
  const signupDate = $derived(startAt ? new Date(startAt as string) : undefined);
  const currentWeek = $derived(memberWeek(startAt, now));
  const track = $derived<ProgramTrack>(programTrack === 'work' ? 'work' : 'standard');
  const isWork = $derived(track === 'work');
  // Private workday-start answer (Adherence row `pref-workday`); adapts light/walk labels only.
  const workday = $derived(workdayFromRows(entries));
  const wc = $derived(workdayCopy(workday));
  const showStrength = $derived(isWork && strengthVisible(programWeekRaw(startAt, now)));
  const chair = $derived(chairStandSummary(entries));
  const move = $derived(moveForWeek(currentWeek, track));
  const isCountMove = $derived(move.actionId.startsWith('count-'));
  const workTargets = $derived(workDailyTargets(programWeekRaw(startAt, now)));

  function weekStartOf(w: number): Date { return addDays(anchor, (w - 1) * 7); }
  // The member always works on THEIR current program week — grid, Move, and
  // scoring all measure the same window (audit #1/#19).
  const currentWeekStart = $derived(weekStartOf(currentWeek));
  // Past the 12-week on-ramp the program week stays clamped at 12 (Moves, ring),
  // but every "this week" surface (grid, counts, cohort tick, one thing) follows
  // the calendar. Weeks 1-12: liveWeekStart === currentWeekStart.
  const pastOnRamp = $derived(programWeekRaw(startAt, now) > PROGRAM_WEEKS);
  const liveWeekStart = $derived(pastOnRamp ? startOfWeekMon(now) : currentWeekStart);

  function entryDate(e: AdherenceEntry): string { return e.dateActionId.slice(0, 10); }
  function entryAction(e: AdherenceEntry): string {
    const h = e.dateActionId.indexOf('#');
    return h > 0 ? e.dateActionId.slice(h + 1) : '';
  }
  function hasOn(actionId: string, dateStr: string): boolean {
    return entries.some(e => entryAction(e) === actionId && entryDate(e) === dateStr);
  }

  // ── risk (audit factor scores) ──
  const auditScores: Record<string, number> | null = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('audit-v1') : null;
      if (!raw) return null;
      const outer = JSON.parse(raw) as { scores?: Record<string, number> };
      return outer.scores ?? (outer as unknown as Record<string, number>);
    } catch { return null; }
  })();
  // Normalize against the canonical 20-category assessment basis so risk here
  // matches the /100 assessment total even when fewer keys were stored.
  const riskLoad = riskLoadFromScores(auditScores, 5, SCORED_CATEGORY_COUNT);
  const riskPills = $derived(focusPills(auditScores, profile?.auditTop3));

  // ── MindSpan v2 ──
  const ROLLING_IDS = $derived(isWork ? ['morning-routine'] : ['biome-ns-ultra', 'eating-window', 'protein-breakfast']);
  const cumulativePct = $derived(programCumulativePct(entries, now, currentWeek, anchor, signupDate, track));
  const rollingPct = $derived(adherencePctForWindow(entries, now, 7, ROLLING_IDS, track));
  const movesDone = $derived(movesCompleted(entries, now, currentWeek, anchor, signupDate, track));
  // No assessment on file → no number (never show the 50 fallback as a score).
  const mindspan = $derived(auditScores ? String(Math.round(riskLoad)) : '—');
  const mindspanLabel = $derived(auditScores ? mindspanBand(Math.round(riskLoad)) : 'Take the assessment to see yours');

  // ── week grid (tappable for the whole current week — backfill allowed) ──
  const GRID_ROWS = $derived.by(() => {
    const mv = (id: string) => !pastOnRamp && move.actionId === id;
    const rows: Array<{ id: string; label: string; cap: number; isMove: boolean }> = isWork ? [
      { id: 'morning-routine', label: wc.walkLabel, cap: 7, isMove: mv('morning-routine') },
      { id: 'cys-light', label: wc.lightLabel, cap: 7, isMove: false },
      ...(workTargets.threeHours ? [{ id: 'cys-3-hours', label: '3 hours before bed', cap: 7, isMove: mv('cys-3-hours') }] : []),
    ] : [
      { id: 'biome-ns-ultra', label: 'Gut protocol', cap: 7, isMove: move.actionId === 'biome-ns-ultra' },
      { id: 'eating-window', label: 'Eating window', cap: 5, isMove: move.actionId === 'eating-window' },
      { id: 'protein-breakfast', label: 'Protein-first', cap: 7, isMove: move.actionId === 'protein-breakfast' },
      { id: 'fasted-walk', label: 'Fasted walk', cap: 2, isMove: move.actionId === 'fasted-walk' },
      { id: 'strength', label: 'Strength', cap: 3, isMove: move.actionId === 'strength' },
      { id: 'morning-routine', label: 'Morning routine', cap: 7, isMove: move.actionId === 'morning-routine' },
    ];
    if (!move.standing && !pastOnRamp && !isCountMove && !rows.some(r => r.id === move.actionId)) rows.push({ id: move.actionId, label: move.gridLabel ?? 'The Move', cap: move.target, isMove: true });
    return rows;
  });
  const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const weekDates = $derived.by(() => {
    const out: string[] = [];
    for (let i = 0; i < 7; i++) out.push(ymd(addDays(liveWeekStart, i)));
    return out;
  });
  const mvProgress = $derived(moveProgress(entries, move, currentWeekStart, signupDate));
  const mvRingDeg = $derived(Math.round((mvProgress.done / Math.max(1, mvProgress.target)) * 360));

  const weeklyZoomAttested = $derived(!!profile?.weeklyZoomAttestedAt
    && new Date(profile.weeklyZoomAttestedAt).getTime() >= liveWeekStart.getTime());

  // ── trends ──
  const DOT_BEHAVIORS = $derived<Array<[string, string]>>(isWork ? [['morning-routine', wc.walkLabel], ['cys-light', workday && workday !== 'day' ? wc.lightLabel : 'Morning light']] : [
    ['biome-ns-ultra', 'Gut protocol'],
    ['eating-window', 'Eating window'],
    ['protein-breakfast', 'Protein-first'],
    ['fasted-walk', 'Walks'],
    ['morning-routine', 'Morning routine'],
  ]);
  const DOT_DAYS = 28;
  function dotRow(actionId: string): boolean[] {
    const out: boolean[] = [];
    for (let o = DOT_DAYS - 1; o >= 0; o--) out.push(hasOn(actionId, ymd(addDays(now, -o))));
    return out;
  }
  function dotCount(actionId: string): number {
    return dotRow(actionId).filter(Boolean).length;
  }
  const weekBars = $derived(weeklyPctSeries(entries, now, currentWeek, anchor, signupDate, track));
  const canary = $derived.by(() => {
    const w = who(profile?.sex);
    if (w.showMensTrack && w.showWomensTrack) return 'the ED canary for men, the perimenopause and menopause canary for women';
    return w.showWomensTrack ? 'your perimenopause and menopause canary' : 'your ED canary';
  });
  function openWeek3(): void { (window as any).portalAction?.('goTo', 'w3'); }
  function pastMove(w: number) { return moveProgress(entries, movesFor(track)[w - 1], weekStartOf(w), signupDate); }

  // ── weekly measurements — logged daily, averaged per program week, charted
  //    across all 12 weeks (TJ 2026-07-08). Stored as Adherence rows
  //    `measure-<id>` with a numeric value; one reading per metric per day. ──
  const BASE_VITALS: Array<[string, string, string]> = [
    ['sys', 'Systolic', 'mmHg'],
    ['dia', 'Diastolic', 'mmHg'],
    ['pulse', 'Pulse', 'bpm'],
    ['spo2', 'SpO₂', '%'],
    ['weight', 'Weight', 'lbs'],
    ['waist', 'Waist', 'in'],
  ];
  const VITAL_METRICS = $derived<Array<[string, string, string]>>(
    normalizeSex(profile?.sex) === 'female'
      ? [...BASE_VITALS, ['hot-flashes', 'Hot flashes', 'per day'], ['night-wakes', 'Night wakes', 'per night']]
      : BASE_VITALS,
  );
  function todayValue(metric: string): string {
    const e = entries.find(x => entryAction(x) === `measure-${metric}` && entryDate(x) === today);
    return e && typeof e.value === 'number' ? String(e.value) : '';
  }
  function wkAvgSpark(series: Array<number | null>): string {
    const pts = series.map((v, i) => ({ v, i })).filter(p => p.v !== null) as Array<{ v: number; i: number }>;
    if (pts.length < 2) return '';
    const vals = pts.map(p => p.v);
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = Math.max(1e-6, max - min);
    return pts.map(p => `${((p.i / (PROGRAM_WEEKS - 1)) * 110).toFixed(1)},${(26 - ((p.v - min) / span) * 20).toFixed(1)}`).join(' ');
  }
  const trackedVitals = $derived(VITAL_METRICS.map(([id, label, unit]) => {
    const weekly = weeklyAggregate(entries, `measure-${id}`, anchor, 'average', PROGRAM_WEEKS);
    const present = weekly.map((v, i) => ({ v, i })).filter(p => p.v !== null) as Array<{ v: number; i: number }>;
    const latest = present.length ? present[present.length - 1] : null;
    const first = present.length ? present[0] : null;
    const delta = latest && first && present.length >= 2 ? Math.round((latest.v - first.v) * 10) / 10 : null;
    return { id, label, unit, weekly, latest, delta, spark: wkAvgSpark(weekly) };
  }));

  // measurement entry (today's readings)
  let measureInputs = $state<Record<string, string>>({});
  let measuring = $state(false);
  async function saveMeasurements(): Promise<void> {
    if (measuring) return;
    measuring = true;
    try {
      for (const [id] of VITAL_METRICS) {
        const raw = measureInputs[id];
        if (raw === undefined || raw === '') continue;
        const v = Number(raw);
        if (Number.isNaN(v)) continue;
        await logMeasurement(`measure-${id}`, v);
      }
      measureInputs = {};
      pushToast({ message: "Today's measurements saved.", kind: 'success' });
    } finally {
      measuring = false;
    }
  }
  async function logMeasurement(actionId: string, value: number): Promise<void> {
    const saveKey = `${today}#${actionId}`;
    const optimistic = { userId: '', dateActionId: saveKey, completedAt: new Date().toISOString(), value } as AdherenceEntry;
    entries = [...entries.filter(e => e.dateActionId !== saveKey), optimistic];
    try {
      const res = await recordAdherence({ date: today, actionId, completed: true, value });
      const data = (res as any)?.data?.recordAdherence ?? (res as any)?.recordAdherence;
      if (data) entries = [...entries.filter(e => e.dateActionId !== saveKey), data as AdherenceEntry];
    } catch (err) {
      console.error('[MissionControl] measurement save failed', err);
      entries = entries.filter(e => e !== optimistic);
      pushToast({ message: 'Could not save that measurement — check your connection.', retry: () => logMeasurement(actionId, value) });
    }
  }

  // ── labs: baseline + week-12 recheck only (the one exception to the weekly-identical rule) ──
  let labInputs = $state<Record<string, string>>({});
  let labSaving = $state(false);
  let labError = $state('');
  async function saveLabs(): Promise<void> {
    if (labSaving) return;
    labError = '';
    const todo: Array<[string, number]> = [];
    for (const f of LAB_FIELDS) {
      for (const [phase] of LAB_PHASES) {
        const k = `${f.id}-${phase}`;
        const r = parseLab(f.id as LabId, labInputs[k]);
        if (!r.ok) { labError = r.error; return; }
        if (r.value !== null) todo.push([labActionId(f.id as LabId, phase as LabPhase), r.value]);
      }
    }
    labSaving = true;
    try {
      for (const [id, v] of todo) await logMeasurement(id, v);
      labInputs = {};
      if (todo.length) pushToast({ message: 'Lab results saved.', kind: 'success' });
    } finally { labSaving = false; }
  }
  const labSaved = (id: LabId, phase: LabPhase) => latestLab(entries, id, phase);

  // ── Brain Risk Map inputs: everything from data the app already holds ──
  const riskMember = $derived.by(() => {
    const avg = (id: string) => { const w = weeklyAggregate(entries, `measure-${id}`, anchor, 'average', PROGRAM_WEEKS).filter((v): v is number => v !== null); return w.length ? w[w.length - 1] : null; };
    const sum = weekSummary(entries, liveWeekStart);
    let top3: string[] = [];
    try {
      const raw = profile?.auditTop3;
      const arr = parseAwsJson(raw);
      // auditTop3 rows are {id, label, slug, score}; the next-step picker speaks solution slugs.
      if (Array.isArray(arr)) top3 = arr.map((x: any) => String(typeof x === 'string' ? x : x?.slug ?? x?.id ?? '')).filter(Boolean);
    } catch { /* ignore */ }
    return {
      sex: normalizeSex(profile?.sex), top3, track,
      a1c: currentLab(entries, 'a1c'), ldl: currentLab(entries, 'ldl'),
      sys: avg('sys'), dia: avg('dia'), waistIn: avg('waist'),
      avgSteps: sum.avgSteps, sleepAvgH: sum.avgSleep,
    };
  });

  // Past the 12-week on-ramp: a separate view model drives header + "one thing" card.
  // Year steps are tagged with assessment category ids (auditTop3 row `id`), not solution slugs.
  const auditIds = $derived.by(() => {
    try {
      const raw = profile?.auditTop3;
      const arr = parseAwsJson(raw);
      return Array.isArray(arr) ? arr.map((x: any) => String(typeof x === 'string' ? x : x?.id ?? '')).filter(Boolean) : [];
    } catch { return []; }
  });
  const yv = $derived(yearViewModel(startAt, now, auditIds, isWork ? completedOnRampIds(entries, startAt, now, track) : undefined, track));
  const yCard = $derived(yv.card);
  // Work members: weeks 13-18 show the bridge step instead of the calendar year step.
  const rawWeek = $derived(programWeekRaw(startAt, now));
  const inBridge = $derived(isWork && yv.bridge);
  const bridgeMove = $derived(inBridge ? bridgeMoveForWeek(rawWeek) : null);
  const bridgeCopy = $derived(inBridge ? workWeekCopy(rawWeek) : null);
  const bridgeDone = $derived(bridgeMove ? moveProgress(entries, bridgeMove, liveWeekStart, signupDate).done : 0);
  const workCopy = $derived(isWork && !pastOnRamp ? workWeekCopy(currentWeek) : null);
  const stepDone = $derived(yCard?.kind === 'step'
    ? Math.min(daysHitInWeek(entries, yCard.step.actionId, liveWeekStart), yCard.step.target) : 0);
  // Employer tag: display-only for the step-challenge card; nothing else reads it.
  let orgCode = $state<string | null>(null);
  let familyTag = $state<string | null>(null);
  let familyKind = $state<string | null>(null);
  const showWorkExtras = $derived(isWorkMember({ track: programTrack, familyTag }));
  // Employees and their family get the simple home; everything else sits behind "More".
  const simple = $derived(showWorkExtras);
  // The Move / focus / count-note blocks only show when neither the bridge card nor the year card replaced them.
  const moveBranch = $derived(!(bridgeMove && bridgeCopy) && !(pastOnRamp && yCard));
  const retakeDue = $derived((move.actionId === 'move-retake-assessment' && !pastOnRamp) || bridgeMove?.actionId === 'move-retake-assessment');
  const retestLine = $derived(pastOnRamp ? 'Retake your assessment every quarter.' : isWork ? 'You retest in week 18.' : 'You retest in Week 12.');

  // ── mutations ──
  // Work Moves that aren't a count (walk, 3-hour rule, invite, keepers): one tap logs the Move's
  // own action (so the week's progress counts it) plus 'work-move-done', the plain "I did it" record.
  async function doneMoveToday(): Promise<void> {
    await logAction(move.actionId, today);
    await logAction('work-move-done', today);
  }
  async function logAction(actionId: string, dateStr: string): Promise<void> {
    const saveKey = `${dateStr}#${actionId}`;
    if (saving[saveKey] || hasOn(actionId, dateStr)) return;
    saving[saveKey] = true;
    const optimistic = {
      userId: '', dateActionId: saveKey, completedAt: new Date().toISOString(),
    } as AdherenceEntry;
    entries = [...entries, optimistic];
    try {
      const res = await recordAdherence({ date: dateStr, actionId, completed: true });
      const data = (res as any)?.data?.recordAdherence ?? (res as any)?.recordAdherence;
      if (data) entries = [...entries.filter(e => e !== optimistic), data as AdherenceEntry];
    } catch (err) {
      console.error('[MissionControl] recordAdherence failed', err);
      entries = entries.filter(e => e !== optimistic);
      pushToast({ message: 'Could not save that action — check your connection.', retry: () => logAction(actionId, dateStr) });
    } finally {
      saving[saveKey] = false;
    }
  }

  async function setWorkday(key: WorkdayKey): Promise<void> {
    const value = WORKDAY_OPTIONS.find(o => o.key === key)!.value;
    const id = `${today}#${WORKDAY_ACTION}`;
    const prev = entries;
    entries = [...entries.filter(e => e.dateActionId !== id), { userId: '', dateActionId: id, completedAt: new Date().toISOString(), value } as AdherenceEntry];
    try {
      await recordAdherence({ date: today, actionId: WORKDAY_ACTION, completed: true, value } as any);
    } catch (err) {
      console.error('[MissionControl] workday save failed', (err as Error)?.message ?? 'error');
      entries = prev;
      pushToast({ message: 'Could not save that — check your connection.', retry: () => setWorkday(key) });
    }
  }

  async function attestZoom(): Promise<void> {
    if (saving['__zoom']) return;
    saving['__zoom'] = true;
    try {
      const res = await upsertMyProfile({
        weeklyZoomAttestedAt: new Date().toISOString(),
        weeklyZoomAttestedEventId: weeklyEvent?.eventId ?? null,
      } as any);
      const data = (res as any)?.data?.upsertMyProfile ?? (res as any)?.upsertMyProfile;
      if (data) profile = data;
    } catch (err) {
      console.error('[MissionControl] attest failed', err);
      pushToast({ message: 'Could not record your attestation — check your connection.', retry: () => attestZoom() });
    } finally {
      saving['__zoom'] = false;
    }
  }

  onMount(async () => {
    // Refresh the clock when the PWA regains focus so day/week rollover is live.
    const refresh = () => { if (!document.hidden) nowTick = new Date(); };
    document.addEventListener('visibilitychange', refresh);
    const iv = setInterval(refresh, 60_000);
    // Fail-alone org/track query, started in parallel and settled before the
    // first render so a work member never sees a flash of standard (gut
    // protocol) copy. Capped at 3s so it can never hold the dashboard.
    if (myOrg !== undefined) {
      orgCode = myOrg?.orgCode ?? null;
      programTrack = myOrg?.programTrack ?? null;
      familyTag = myOrg?.familyTag ?? null;
      familyKind = myOrg?.familyKind ?? null;
    }
    const orgReady = myOrg !== undefined ? Promise.resolve() : Promise.race([
      getMyOrgCode()
        .then(r => {
          const p = (r as any)?.data?.getMyProfile ?? (r as any)?.getMyProfile;
          orgCode = p?.orgCode ?? null;
          programTrack = p?.programTrack ?? null;
          familyTag = p?.familyTag ?? null;
          familyKind = p?.familyKind ?? null;
        })
        .catch(() => { orgCode = null; programTrack = null; familyTag = null; familyKind = null; }),
      new Promise<void>(res => setTimeout(res, 3000)),
    ]);
    try {
      const wsReady = Promise.race([
        Promise.resolve().then(() => getMyWorkStart()).then(r => {
          workStartedAt = ((r as any)?.data?.getMyProfile ?? (r as any)?.getMyProfile)?.workStartedAt ?? null;
        }).catch(() => { workStartedAt = null; }),
        new Promise<void>(res => setTimeout(res, 3000)),
      ]);
      const prof = await getMyProfile();
      profile = ((prof as any)?.data?.getMyProfile ?? (prof as any)?.getMyProfile ?? null) as UserProfile | null;
      await orgReady; await wsReady;
      const anchorMon = programAnchor(startAt, new Date());
      const rangeEnd = addDays(startOfWeekMon(new Date()), 6);
      const [adh, evs] = await Promise.all([
        listMyAdherence(ymd(anchorMon), ymd(rangeEnd)),
        upcomingEvents(20),
      ]);
      entries = ((adh as any)?.data?.listMyAdherence ?? (adh as any)?.listMyAdherence ?? []) as AdherenceEntry[];
      const evList = ((evs as any)?.data?.upcomingEvents ?? (evs as any)?.upcomingEvents ?? []) as Event[];
      const wkStart = programWeekRaw(startAt, new Date()) > PROGRAM_WEEKS
        ? startOfWeekMon(new Date()) : weekStartOf(calendarWeek(anchorMon, new Date()));
      weeklyEvent = evList.find(e => {
        if (e.type !== 'zoom-weekly') return false;
        const t = new Date(e.startsAt).getTime();
        return t >= wkStart.getTime() && t <= addDays(wkStart, 6).getTime() + 86399999;
      }) ?? null;
    } catch (err) {
      console.error('[MissionControl] load failed', err);
    } finally {
      await orgReady;
      loading = false;
    }
    return () => { document.removeEventListener('visibilitychange', refresh); clearInterval(iv); };
  });

  const headerDate = $derived(now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }));

  // ── At Work hero (work track on the simple home only; everyone else keeps the plain header) ──
  const showHero = $derived(simple && isWork);
  const heroTitle = $derived(bridgeMove ? bridgeMove.title
    : pastOnRamp ? (yCard?.kind === 'step' ? yCard.step.title : 'Keep what you\u2019ve built')
    : move.title);
  const heroTheme = $derived(bridgeMove ? bridgeMove.theme : pastOnRamp ? '' : move.theme);
  const hero_ = $derived(heroModel({ week: rawWeek, title: heroTitle, theme: heroTheme, entries, today }));
  /** Hero CTA: jump to My counts and put the cursor in this week's count box (else the first box). */
  function goLog(): void {
    const root = document.querySelector('.mc .counts');
    if (!root) return;
    const f = countFieldsFor('work').find(x => x.actionId === move.actionId && !pastOnRamp);
    const input = (f && root.querySelector<HTMLInputElement>(`input[aria-label="${f.label} ${f.unit}"]`)) || root.querySelector<HTMLInputElement>('input');
    (root as HTMLElement).scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    input?.focus({ preventScroll: true });
  }
  function fmtEvent(e: Event): string {
    return new Date(e.startsAt).toLocaleString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  }
</script>

  {#snippet hero()}
      <div class="hero">
        <div class="klabel">MindSpan Score</div>
        <div class="ms-num" data-testid="mindspan-hero">{mindspan}</div>
        <div class="ms-unit">of 100</div>
        <div class="ms-band">{mindspanLabel}</div>
        <div class="caption">Lower is better.</div>
        <div class="klabel" style="margin-top:16px">Your progress</div>
        <div class="drivers">
          <div class="drv"><div class="dl">Program completed</div><div class="dv">{cumulativePct}%</div></div>
          <div class="drv"><div class="dl">Moves done</div><div class="dv" class:g={movesDone >= currentWeek - 1}>{movesDone} of {PROGRAM_WEEKS}</div></div>
          <div class="drv"><div class="dl">Last 7 days</div><div class="dv" class:g={rollingPct >= 70}>{rollingPct}%</div></div>
        </div>
        {#if riskPills.length}
          <div class="klabel">Focus areas</div>
          <div class="pills">
            {#each riskPills as p}
              <div class="pill" class:hot={p.hot} class:ranked={p.ranked}><b>{p.label}</b><span class="pill-s">{p.status}</span></div>
            {/each}
          </div>
          <div class="drivers-note">Your top risk areas, from your assessment. {pastOnRamp ? 'Retake your assessment every quarter.' : isWork ? 'You retest in week 18.' : 'You retest in Week 12.'}</div>
        {/if}
      </div>
  {/snippet}

  {#snippet topCard()}
        {#if bridgeMove && bridgeCopy}
          <div class="zoomcard" style="margin:0 0 12px">
            <div class="mtag">This week's one thing</div>
            {#if bridgeCopy.intro}<div class="zm">{bridgeCopy.intro}</div>{/if}
            <div class="mtitle2">{bridgeMove.title}</div>
            <div class="zm">{bridgeCopy.why}</div>
            <ul class="zm">{#each bridgeCopy.how as h}<li>{h}</li>{/each}</ul>
            <div class="zm"><b>Tonight:</b> {bridgeCopy.tonight}</div>
            <button class="zbtn" style="border:none;cursor:pointer"
              disabled={hasOn(bridgeMove.actionId, today) || !!saving[`${today}#${bridgeMove.actionId}`]}
              onclick={() => logAction(bridgeMove.actionId, today)}>{hasOn(bridgeMove.actionId, today) ? '✓ Done today' : 'I did it today'}</button>
            <div class="zm">{bridgeDone}/{bridgeMove.target} days this week</div>
          </div>
        {:else if pastOnRamp && yCard}
          <div class="zoomcard" style="margin:0 0 12px">
            <div class="mtag">This week's one thing</div>
            {#if yCard.kind === 'step'}
              <div class="mtitle2">{yCard.step.title}</div>
              <div class="zm">{yCard.step.why}</div>
              <ul class="zm">{#each yCard.step.how as h}<li>{h}</li>{/each}</ul>
              <div class="zm"><b>Tonight:</b> {yCard.step.tonight}</div>
              <button class="zbtn" style="border:none;cursor:pointer"
                disabled={hasOn(yCard.step.actionId, today) || !!saving[`${today}#${yCard.step.actionId}`]}
                onclick={() => logAction(yCard.step.actionId, today)}>{hasOn(yCard.step.actionId, today) ? '✓ Done today' : 'I did it today'}</button>
              <div class="zm">{stepDone}/{yCard.step.target} days this week</div>
            {:else if yCard.kind === 'review'}
              <div class="mtitle2">Keep all of this month's steps going</div>
              <ul class="zm">{#each yCard.steps as st}<li>{st.title}</li>{/each}</ul>
            {:else}
              <div class="mtitle2">Keep what you've built</div>
              {#if isWork}
                <div class="zm">Keep your standing habits going: your morning walk, your water, your sleep, and the small steps you built.</div>
              {:else}
                <div class="zm">Keep your standing habits going: your eating window, protein first, your fasted walk, strength twice a week, and your morning routine.</div>
              {/if}
              <div class="zm">Sunday, do your 4M check. Motivate: read your why. Mitigate: what did I stop? Muscle: did I walk daily and lift twice? Mind: what do I notice?</div>
            {/if}
          </div>
        {:else}
        <div class="movebanner">
          <div class="mring" style="background: conic-gradient(var(--mc-gold) {mvRingDeg}deg, var(--mc-line-soft) 0)"><b>{mvProgress.done}/{mvProgress.target}</b></div>
          <div>
            <div class="mtag">Week {currentWeek} · The Move</div>
            <div class="mtitle2">{move.title}</div>
            <div class="mco">{isWork ? 'Your step this week.' : "Your whole cohort is on this Move this week — it comes up on this week's Zoom."}</div>
            {#if isWork && !isCountMove}
              <button class="zbtn" style="border:none;cursor:pointer;margin-top:8px"
                disabled={hasOn(move.actionId, today) || !!saving[`${today}#${move.actionId}`]}
                onclick={() => doneMoveToday()}>{hasOn(move.actionId, today) ? '✓ Done today' : 'I did it today'}</button>
            {/if}
          </div>
        </div>
        {/if}
  {/snippet}

  {#snippet focusBlock()}
        {#if workCopy}
          <div class="zoomcard" style="margin:0 0 12px">
            {#if workCopy.focus}<div class="zm"><b>This week's focus:</b> {workCopy.focus}</div>{/if}
            <div class="zm">{workCopy.why}</div>
            <ul class="zm">{#each workCopy.how as h}<li>{h}</li>{/each}</ul>
            <div class="zm"><b>Tonight:</b> {workCopy.tonight}</div>
          </div>
          {#if showWorkExtras}<LessonCard week={currentWeek} {entries} />{/if}
        {/if}
  {/snippet}

  {#snippet countMoveNote()}
        {#if isCountMove}
          <div class="zoomcard" style="margin:0 0 12px">
            <div class="zm">Log this one in <b>My counts</b> below. {mvProgress.done} of {mvProgress.target} days hit this week.</div>
          </div>
        {/if}
  {/snippet}

  {#snippet week3Card()}
          <div class="zoomcard" style="margin:0 0 12px">
            <div class="zt">Week 3 is the hormones week</div>
            <div class="zm">Ten honest markers for {canary}, your lab lane, and one decision: start with a free care coordinator call, or set a 90-day date.</div>
            <button class="zbtn" style="border:none;cursor:pointer" onclick={openWeek3}>Open the self-audit</button>
          </div>
  {/snippet}

  {#snippet strengthCard()}
        <StrengthCard {entries} {weekDates} {today} week={rawWeek} onEntries={(next) => { entries = next as AdherenceEntry[]; }} />
  {/snippet}

  {#snippet gridCard()}
        <div class="gridcard">
          <table>
            <thead>
              <tr><th></th>{#each dayLetters as d, i}<th class:tod={weekDates[i] === today}>{d}</th>{/each}<th class="goal">Goal</th></tr>
            </thead>
            <tbody>
              {#each GRID_ROWS as row}
                <tr class:mv={row.isMove}>
                  <td>{row.label}{#if row.isMove}<em class="mvtag">Move</em>{/if}</td>
                  {#each weekDates as d}
                    <td>
                      {#if d <= today}
                        <button class="cell tappable" class:f={hasOn(row.id, d)} class:tod={d === today}
                          aria-label="Log {row.label} for {d}"
                          disabled={hasOn(row.id, d) || !!saving[`${d}#${row.id}`]}
                          onclick={() => logAction(row.id, d)}>{hasOn(row.id, d) ? '✓' : ''}</button>
                      {:else}
                        <span class="cell future"></span>
                      {/if}
                    </td>
                  {/each}
                  <td class="goal">{row.isMove && move.standing ? `${move.target}×` : row.cap === 7 ? 'daily' : `${row.cap}×`}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if isWork}
            <p class="gridhint">{move.actionId === 'morning-routine' ? 'Tap any day this week you walked.' : 'Tap each day you did these.'}</p>
          {:else}
            <p class="gridhint">Tap any day this week you completed it. Window goal is 5 of 7 (up to two off-days: breakfast with the kids or grandkids, then walk 30 minutes after).</p>
          {/if}
        </div>
  {/snippet}

  {#snippet countsCard()}
        <CountsCard {entries} {today} {weekDates} weekStart={liveWeekStart} {track} week={rawWeek} {workday} onEntries={(next) => { entries = next as AdherenceEntry[]; }} />
  {/snippet}

  {#snippet measurements()}
        <h2 class="sec">Measurements <span class="secnote">log today · dashboard shows each week's average</span></h2>
        <div class="measure-entry">
          <div class="me-title">Today's readings</div>
          <div class="me-grid">
            {#each VITAL_METRICS as [id, label, unit]}
              <label class="me-field">
                <span>{label} <em>{unit}</em></span>
                <input type="number" inputmode="decimal" placeholder={todayValue(id) || '—'}
                  bind:value={measureInputs[id]} />
              </label>
            {/each}
          </div>
          <button class="me-save" onclick={saveMeasurements} disabled={measuring}>
            {measuring ? 'Saving…' : "Save today's measurements"}
          </button>
          <p class="me-hint">Measure blood pressure, pulse, and SpO₂ whenever you like — the dashboard averages each week's readings and {showWorkExtras ? 'shows how each week compares.' : 'charts week 1 through 12.'}</p>
        </div>
        <div class="measure-entry labs">
          <div class="me-title">From your lab results <span class="secnote">{showWorkExtras ? 'enter once at the start, once at your retest' : 'enter once at the start, once at week 12'}</span></div>
          <div class="me-grid">
            {#each LAB_FIELDS as f}
              {#each LAB_PHASES as [phase, plabel]}
                <label class="me-field">
                  <span>{f.label} · {showWorkExtras && phase === 'week12' ? 'Recheck at your retest' : plabel} <em>{f.unit}</em></span>
                  <input type="number" inputmode="decimal" min={f.min} max={f.max} step="any"
                    placeholder={labSaved(f.id as LabId, phase as LabPhase)?.toString() ?? '—'}
                    bind:value={labInputs[`${f.id}-${phase}`]} />
                </label>
              {/each}
            {/each}
          </div>
          {#if labError}<p class="me-hint" role="alert">{labError}</p>{/if}
          <button class="me-save" onclick={saveLabs} disabled={labSaving}>{labSaving ? 'Saving…' : 'Save lab results'}</button>
          <p class="me-hint">A1C and LDL come from a blood test, so you only add them twice. They feed your Brain Risk Map below.</p>
        </div>
        <div class="vitals">
          {#each trackedVitals as vm}
            <div class="vit" class:empty={!vm.latest}>
              <div class="vl">{vm.label}</div>
              {#if vm.latest}
                <div class="vv">{vm.latest.v}<small> {vm.unit}</small></div>
                <div class="vwk">wk {vm.latest.i + 1} avg</div>
                {#if vm.spark}
                  <svg width="110" height="28" viewBox="0 0 110 28" aria-label="{vm.label} weekly averages">
                    <polyline points={vm.spark} fill="none" stroke="var(--mc-gold)" stroke-width="1.8"/>
                  </svg>
                {/if}
                {#if vm.delta !== null}
                  <div class="vd">{vm.delta > 0 ? '+' : ''}{vm.delta} since week 1</div>
                {/if}
              {:else}
                <div class="vv vv-empty">—</div>
                <div class="vd">no readings yet</div>
              {/if}
            </div>
          {/each}
        </div>
  {/snippet}

  {#snippet brainMap()}
        <BrainRiskMap member={riskMember} />
  {/snippet}

  {#snippet companyCard()}
        <CompanyChallengeCard {orgCode} sex={riskMember.sex} top3={riskMember.top3} sleepAvgH={riskMember.sleepAvgH} />
        {#if isWork && showWorkExtras && orgCode}<WeightSeasonCard {entries} {today} onEntries={(next) => { entries = next as AdherenceEntry[]; }} />{/if}
  {/snippet}

  {#snippet dotsStrip()}
        <h2 class="sec">This month <span class="secnote">one dot per day · gold = done</span></h2>
        <div class="strips">
          {#each DOT_BEHAVIORS as [id, label]}
            <div class="strip">
              <div class="shead"><b>{label}</b><span>{dotCount(id)} of {DOT_DAYS} days</span></div>
              <div class="dots">
                {#each dotRow(id) as f}<i class="dt" class:f={f}></i>{/each}
              </div>
            </div>
          {/each}
        </div>
  {/snippet}

  {#snippet arcStrip()}
        {#if pastOnRamp}<h2 class="sec">Your first 12 weeks</h2>{/if}
        <h2 class="sec">Program arc <span class="secnote">each bar = one week's adherence</span></h2>
        <div class="strip">
          <div class="shead"><b>Weekly adherence</b><span>{pastOnRamp ? 'your first 12 weeks' : showWorkExtras ? `week ${currentWeek}` : `week ${currentWeek} of ${PROGRAM_WEEKS}`}</span></div>
          <div class="bars">
            {#each weekBars as pct, i}
              <div class="bar" class:f={pastOnRamp || i < currentWeek - 1} class:now={!pastOnRamp && i === currentWeek - 1}
                style="height:{Math.max(8, pct)}%" title="W{i + 1}: {pct}%"></div>
            {/each}
          </div>
        </div>
  {/snippet}

  {#snippet retakeCard()}
      <div class="zoomcard">
        <div class="zt">Close the loop</div>
        <div class="zm">{bridgeMove ? 'Retake the assessment, then tap I did it today. Your new score against your first one is the whole point.' : 'Retake the assessment, then tap the Move — your new score against Week 1 is the whole point.'}</div>
        <a class="zbtn" href={showWorkExtras ? retakeUrl({ orgCode, familyTag }) : 'https://my4mlife.com/assessment'} target="_blank" rel="noreferrer">Retake the assessment</a>
      </div>
  {/snippet}

  {#snippet zoomCard()}
    {#if !showWorkExtras}
    <div class="zoomcard">
      <div class="zt">{weeklyEvent ? weeklyEvent.title : "This week's cohort call"}</div>
      {#if weeklyEvent}
        <div class="zm">{fmtEvent(weeklyEvent)}{(weeklyEvent as any).recordingUrl ? ' · recording available' : ''}</div>
        {#if (weeklyEvent as any).recordingUrl}
          <a class="zbtn" href={(weeklyEvent as any).recordingUrl} target="_blank" rel="noreferrer">Watch recording</a>
        {/if}
      {:else}
        <div class="zm">Weekly Zoom, scheduled based on demand; recording available if you can't attend</div>
      {/if}
      {#if weeklyZoomAttested}
        <div class="attested">✓ Attended. {pastOnRamp ? 'See you on the call.' : currentWeek < PROGRAM_WEEKS ? `Week ${currentWeek + 1}'s Move appears here Monday morning — same tape, one new Move.` : 'Final week — see you on the call.'}</div>
      {:else}
        <label class="attest-row">
          <input type="checkbox" checked={false} disabled={!!saving['__zoom']}
            onchange={(e) => { if ((e.currentTarget as HTMLInputElement).checked) { attestZoom(); } else { (e.currentTarget as HTMLInputElement).checked = false; } }} />
          I attended live or watched the recording
        </label>
      {/if}
    </div>
    {/if}
  {/snippet}

  {#snippet movesList()}
    <h2 class="sec">{showWorkExtras ? 'Your weekly steps' : pastOnRamp ? 'Your 12 Moves' : 'The 12 Moves'} <span class="secnote">{showWorkExtras ? 'one per week' : 'one per week, whole cohort together'}</span></h2>
    <div class="wkcards">
      {#each movesFor(track) as m}
        <div class="wkcard" class:locked={m.week > currentWeek} class:current={!pastOnRamp && m.week === currentWeek}>
          <span class="wn">W{m.week}</span>
          <span class="wt">{m.title}<small>{m.theme}{!pastOnRamp && m.week === currentWeek ? ' · this week' : ''}</small></span>
          <span class="pc">
            {#if m.week < currentWeek || pastOnRamp}{pastMove(m.week).complete ? '✓ done' : `${pastMove(m.week).done}/${pastMove(m.week).target}`}
            {:else if m.week === currentWeek}{mvProgress.done}/{mvProgress.target}
            {:else}—{/if}
          </span>
        </div>
      {/each}
    </div>
  {/snippet}


<div class="mc" class:simple>
  {#if loading}
    <p class="meta">Loading…</p>
  {:else}
    {#if showHero}
      <WorkHero model={hero_} greeting={`${greeting(now)}${firstName ? `, ${firstName}` : ''}.`} dateLine={`${headerDate} · ${yv.headerLine}`} onCta={goLog} />
    {:else}
    <h1 class="head">{greeting(now)}{firstName ? `, ${firstName}` : ''}.</h1>
    <p class="sub">{headerDate} · {isWork || pastOnRamp ? yv.headerLine : `Week ${currentWeek} of ${PROGRAM_WEEKS} · ${isWork ? move.theme : `${move.theme} month`}`}</p>
    {/if}

    {#if simple}
      <section class="simple-block" data-testid="simple-today">
        {#if !workday}
          <h2 class="sec simple-h">Today</h2>
          <WorkdayPicker mode="card" onPick={setWorkday} />
        {/if}
        {@render countsCard()}
        <CalmSwitchCard />
      </section>
      <section class="simple-block" data-testid="simple-week">
        <h2 class="sec simple-h">This week</h2>
        {@render topCard()}
        {#if moveBranch}{@render focusBlock()}{/if}
        {#if inBridge}<LessonCard week={rawWeek} {entries} />{/if}
        {#if showStrength}{@render strengthCard()}{/if}
      </section>
      <section class="simple-block" data-testid="your-number">
        <h2 class="sec simple-h">Your number</h2>
        <div class="zoomcard" style="margin:0">
          <div class="zt">MindSpan Score: {mindspan} of 100 · {mindspanLabel}</div>
          <div class="zm">Lower is better. It changes when you retake the assessment.</div>
          {#if riskPills.length}
            <div class="pills">{#each riskPills as p}<div class="pill" class:hot={p.hot} class:ranked={p.ranked}><b>{p.label}</b><span class="pill-s">{p.status}</span></div>{/each}</div>
          {/if}
          {#if !retakeDue}<div class="zm">{retestLine}</div>{/if}
          {#if chair.latest !== null}
            <div class="zm" data-testid="chair-number">30-second chair stand: <b>{chair.latest}</b>{#if chair.delta !== null} ({chair.delta >= 0 ? '+' : ''}{chair.delta} since your baseline of {chair.baseline}){:else} (your baseline){/if}</div>
          {/if}
        </div>
        {#if retakeDue}{@render retakeCard()}{/if}
      </section>
      {@render companyCard()}
      <WorkExtras track={programTrack} {orgCode} {familyTag} {familyKind} {entries} createdAt={startAt} {now} />
      <HomeMore work={showWorkExtras}>
        <WorkdayPicker mode="change" value={workday} onPick={setWorkday} />
        {@render hero()}
        {@render gridCard()}
        {@render measurements()}
        {@render brainMap()}
        {@render dotsStrip()}
        {@render arcStrip()}
        {@render zoomCard()}
        {@render movesList()}
      </HomeMore>
    {:else}
    <div class="dash-grid">
      {@render hero()}

      <div>
        {@render topCard()}
        {#if moveBranch}
          {@render focusBlock()}
          {@render countMoveNote()}
        {/if}
        {#if currentWeek === 3 && !isWork}{@render week3Card()}{/if}

        {@render gridCard()}

        {@render countsCard()}

        <CalmSwitchCard />

        {#if showStrength}{@render strengthCard()}{/if}

        {@render measurements()}

        {@render brainMap()}
        {@render companyCard()}

        {@render dotsStrip()}

        {@render arcStrip()}
      </div>
    </div>

    {#if retakeDue}
      {@render retakeCard()}
    {/if}

    {@render zoomCard()}

    {@render movesList()}
    {/if}
  {/if}
  {#if !simple}
  <WorkExtras track={programTrack} {orgCode} {familyTag} {familyKind} {entries} createdAt={startAt} {now} />
  {/if}
</div>

<style>
  .mc { max-width: 980px; padding: 8px 4px 24px; }
  .head { font-family: var(--mc-font-display); font-size: 26px; font-weight: 700; color: var(--mc-ink); margin: 4px 0 2px; letter-spacing: -.01em; }
  .sub { font-size: 11.5px; color: var(--mc-muted); margin: 0 0 20px; letter-spacing: .08em; text-transform: uppercase; }
  .sec { font-size: 11px; font-weight: 600; color: var(--mc-muted); letter-spacing: .2em; text-transform: uppercase; margin: 22px 0 10px; }
  .secnote { font-weight: 400; color: var(--mc-faint); text-transform: none; letter-spacing: 0; font-size: 11px; margin-left: 6px; }
  .simple-block { margin-bottom: 8px; }
  /* Simple (At Work) home: warmer, sentence-case section heads with a gold rule instead of tiny grey caps. */
  .simple-h { margin: 26px 0 10px; font-family: var(--mc-font-display); font-size: 19px; font-weight: 700; color: var(--mc-ink); letter-spacing: 0; text-transform: none; display: flex; align-items: center; gap: 10px; max-width: 640px; }
  .simple-h::after { content: ''; flex: 1; height: 1px; background: var(--mc-gold-line); }
  .mc.simple [data-testid="simple-week"] .movebanner { background: linear-gradient(135deg, var(--mc-gold-tint), var(--mc-panel) 70%); max-width: 640px; }
  .mc.simple [data-testid="simple-week"] .zoomcard { border-color: var(--mc-line); box-shadow: var(--mc-shadow-sm); }
  .mc.simple [data-testid="simple-week"] .zm { font-size: 14px; line-height: 1.55; color: var(--mc-ink); }
  .mc.simple [data-testid="simple-week"] ul.zm { padding-left: 18px; }
  .mc.simple [data-testid="your-number"] .zoomcard { border-color: var(--mc-line); }
  .meta { font-size: 11.5px; color: var(--mc-muted); margin: 6px 0 4px; }

  .dash-grid { display: grid; grid-template-columns: minmax(300px, 380px) 1fr; gap: 20px; align-items: start; }
  @media (max-width: 900px) { .dash-grid { grid-template-columns: 1fr; } }

  .hero { background: radial-gradient(130% 130% at 50% 0%, var(--mc-panel-raised) 0%, var(--mc-panel) 58%); border: 1px solid var(--mc-line); border-radius: var(--mc-r-lg); padding: 24px 20px; text-align: center; }
  .klabel { font-size: 10px; letter-spacing: .24em; text-transform: uppercase; color: var(--mc-gold); }
  .ms-num { font-family: var(--mc-font-display); font-weight: 700; font-size: 64px; line-height: 1; color: var(--mc-ink); margin-top: 14px; font-variant-numeric: tabular-nums; }
  .ms-unit { font-size: 10px; letter-spacing: .14em; color: var(--mc-muted); text-transform: uppercase; margin-top: 4px; }
  .ms-band { font-size: 14px; font-weight: 600; color: var(--mc-gold); margin-top: 8px; }
  .caption { font-size: 11px; color: var(--mc-muted); margin-top: 8px; max-width: 32ch; margin-inline: auto; line-height: 1.5; }
  .drivers { margin-top: 16px; border-top: 1px solid var(--mc-line); padding-top: 13px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 6px; }
  .drv .dl { font-size: 8.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--mc-faint); }
  .drv .dv { font-size: 15px; font-weight: 600; margin-top: 3px; font-variant-numeric: tabular-nums; color: var(--mc-ink); }
  .drv .dv.g { color: var(--mc-good-bright); }
  .drivers-note { font-size: 10px; color: var(--mc-faint); margin-top: 9px; }
  .pills { display: flex; gap: 7px; margin-top: 12px; }
  .pill { display: flex; flex-direction: column; align-items: flex-start; flex: 1; min-width: 0; overflow-wrap: anywhere; background: var(--mc-panel-2); border: 1px solid var(--mc-line); border-radius: 9px; padding: 8px 10px; font-size: 10px; color: var(--mc-muted); }
  .pill b { display: block; font-size: 12.5px; color: var(--mc-ink); font-weight: 600; }
  .pill-s { display: block; margin-top: 2px; white-space: nowrap; font-size: 10px; }
  .pill.hot { background: var(--mc-crit-tint); border-color: var(--mc-crit); }
  .pill.hot b { color: var(--mc-crit); }

  .movebanner { display: flex; gap: 14px; align-items: center; background: linear-gradient(135deg, var(--mc-panel-raised), var(--mc-panel)); border: 1px solid var(--mc-gold-line); border-radius: var(--mc-r-lg); padding: 15px 16px; margin-bottom: 12px; }
  .mring { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; }
  .mring b { background: var(--mc-panel); width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; color: var(--mc-gold); font-variant-numeric: tabular-nums; }
  .mtag { font-size: 9.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--mc-gold); font-weight: 700; }
  .mtitle2 { font-size: 15px; font-weight: 600; color: var(--mc-ink); margin: 3px 0 2px; }
  .mco { font-size: 11.5px; color: var(--mc-muted); }

  .gridcard { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-lg); padding: 14px; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 10.5px; color: var(--mc-muted); font-weight: 600; padding: 4px 2px; text-align: center; }
  th.tod { color: var(--mc-gold); }
  th.goal, td.goal { font-size: 9.5px; color: var(--mc-faint); text-align: right; padding-right: 4px; white-space: nowrap; }
  td { text-align: center; padding: 5px 2px; }
  td:first-child { text-align: left; font-size: 12.5px; color: var(--mc-ink); white-space: nowrap; padding-right: 8px; }
  tr.mv td:first-child { color: var(--mc-gold); }
  .mvtag { font-style: normal; font-size: 8.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--mc-gold); margin-left: 6px; }
  .cell { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 7px; background: var(--mc-panel-2); border: 1px solid var(--mc-line); font-size: 12px; color: var(--mc-ink); }
  .cell.f { background: var(--mc-gold); font-weight: 800; }
  .cell.future { background: var(--mc-panel-2); opacity: .45; }
  button.cell.tappable { cursor: pointer; border: 1px solid var(--mc-gold-line); }
  button.cell.tappable.tod { outline: 1.5px solid var(--mc-gold); }
  button.cell.tappable:disabled { cursor: default; border-color: transparent; }
  .gridhint { font-size: 11px; color: var(--mc-faint); margin: 10px 2px 0; line-height: 1.5; }

  .measure-entry { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 13px 14px; margin-bottom: 10px; }
  .me-title { font-size: 11px; font-weight: 600; color: var(--mc-ink); margin-bottom: 10px; }
  .me-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  @media (max-width: 640px) { .me-grid { grid-template-columns: repeat(2, 1fr); } }
  .me-field { display: flex; flex-direction: column; gap: 3px; }
  .me-field span { font-size: 9.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--mc-muted); }
  .me-field span em { font-style: normal; color: var(--mc-faint); text-transform: none; letter-spacing: 0; }
  .me-field input { background: var(--mc-panel-raised); border: 1px solid var(--mc-line); border-radius: 8px; padding: 8px 9px; font-size: 14px; color: var(--mc-ink); width: 100%; font-variant-numeric: tabular-nums; }
  .me-field input:focus { outline: none; border-color: var(--mc-gold-line); }
  .me-save { margin-top: 11px; width: 100%; border: none; cursor: pointer; background: var(--mc-gold); color: var(--mc-on-gold); border-radius: 9px; padding: 11px; font-size: 13px; font-weight: 700; }
  .me-save:hover:not(:disabled) { background: var(--mc-gold-soft); }
  .me-save:disabled { opacity: .6; cursor: default; }
  .me-hint { font-size: 10.5px; color: var(--mc-faint); margin: 9px 2px 0; line-height: 1.5; }
  .vit .vwk { font-size: 8.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--mc-gold); margin-top: 2px; }

  .vitals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  @media (max-width: 640px) { .vitals { grid-template-columns: repeat(2, 1fr); } }
  .vit { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 11px 12px; }
  .vit.empty { opacity: .55; }
  .vit .vl { font-size: 9px; letter-spacing: .12em; text-transform: uppercase; color: var(--mc-muted); }
  .vit .vv { font-size: 19px; font-weight: 600; color: var(--mc-ink); margin-top: 4px; font-variant-numeric: tabular-nums; }
  .vit .vv small { font-size: 10px; color: var(--mc-muted); font-weight: 400; }
  .vit .vv-empty { color: var(--mc-faint); }
  .vit svg { display: block; margin-top: 4px; }
  .vit .vd { font-size: 10px; color: var(--mc-muted); margin-top: 3px; }

  .strips { display: flex; flex-direction: column; gap: 10px; }
  .strip { background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 11px 13px; }
  .shead { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 8px; }
  .shead b { color: var(--mc-ink); font-weight: 600; }
  .shead span { color: var(--mc-muted); font-variant-numeric: tabular-nums; }
  .dots { display: grid; grid-template-columns: repeat(28, 1fr); gap: 3px; }
  .dt { aspect-ratio: 1; border-radius: 3px; background: var(--mc-line-soft); }
  .dt.f { background: var(--mc-gold); }
  .bars { display: flex; gap: 5px; align-items: flex-end; height: 44px; }
  .bar { flex: 1; background: var(--mc-line-soft); border-radius: 2px 2px 0 0; }
  .bar.f { background: var(--mc-gold); }
  .bar.now { background: var(--mc-gold-soft); outline: 1px solid var(--mc-gold); }

  .wkcards { display: flex; flex-direction: column; gap: 8px; max-width: 640px; }
  .wkcard { display: flex; align-items: center; gap: 12px; background: var(--mc-panel); border: 1px solid var(--mc-line); border-radius: var(--mc-r-md); padding: 10px 14px; }
  .wkcard.current { border-color: var(--mc-gold-line); }
  .wkcard.locked { opacity: .45; }
  .wkcard .wn { font-family: var(--mc-font-display); color: var(--mc-gold); font-size: 15px; width: 36px; flex-shrink: 0; }
  .wkcard .wt { flex: 1; font-size: 12.5px; color: var(--mc-ink); }
  .wkcard .wt small { display: block; color: var(--mc-muted); font-size: 10px; letter-spacing: .08em; text-transform: uppercase; margin-top: 2px; }
  .wkcard .pc { font-size: 12px; color: var(--mc-good-bright); font-variant-numeric: tabular-nums; }
  .wkcard.locked .pc { color: var(--mc-muted); }

  .zoomcard { background: var(--mc-panel); border: 1px solid var(--mc-gold-line); border-radius: var(--mc-r-md); padding: 15px 16px; margin-top: 14px; max-width: 640px; }
  .zt { font-family: var(--mc-font-display); font-size: 15px; font-weight: 600; color: var(--mc-ink); }
  .zm { font-size: 11.5px; color: var(--mc-muted); margin-top: 4px; }
  .zbtn { display: inline-block; margin-top: 11px; font-size: 11.5px; font-weight: 700; letter-spacing: .05em; color: var(--mc-on-gold); background: var(--mc-gold); border-radius: 8px; padding: 8px 16px; text-decoration: none; }
  .zbtn:hover { background: var(--mc-gold-soft); }
  .attest-row { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--mc-muted); padding: 10px 2px 0; cursor: pointer; flex-wrap: wrap; }
  .attest-why { color: var(--mc-faint); font-size: 11px; }
  .attested { font-size: 12px; color: var(--mc-good-bright); font-weight: 600; margin-top: 10px; line-height: 1.5; }

  @media (max-width: 480px) {
    .dots { grid-template-columns: repeat(14, 1fr); }
  }
</style>
