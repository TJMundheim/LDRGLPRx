/**
 * HTML-string renderer ported from the original app.js.
 *
 * Consumes typed content files (factors, supplements, morningProtocol, etc.)
 * and a Workbook instance. Produces HTML strings that Svelte injects via
 * `{@html}`. Inline event handlers call into actions exposed on `window`
 * by App.svelte — this is an explicit, documented pattern so the legacy
 * rendering remains visually identical during the beta polish pass.
 *
 * When the design system is componentized page-by-page, individual
 * renderX() functions below can be replaced by dedicated .svelte views.
 */

import { factors } from './content/factors';
import type { Factor } from './content/factors';
import { supplements } from './content/supplements';
import { stepsForWeek } from './content/morningProtocol';
// nutrition.ts content is no longer imported centrally — fasting data lives in weekNutrData below
import { tabs, weekMeta } from './content/weeks';
import type { Workbook } from './data/schema';
import { AUDIT_CATEGORIES } from './data/audit';
import { who, type Sex } from './sex';
import { mindspanBand } from './mindspan';

export interface RenderContext {
  W: Workbook;
  curTab: string;
  openFactor: string | null;
  factorTab: 'imm' | 'tools' | 'adv' | 'res';
  /** From UserProfile.sex. Absent/null = unknown → paired fallback copy. */
  sex?: Sex | null;
  /** UserProfile.programTrack. 'work' hides the product-led Month 1 week tabs. */
  track?: 'work' | 'standard' | null;
}

// Product-led tabs (gut protocol Month 1 weeks + regenerative bonus) are not shown to the work track.
const WORK_HIDDEN_TABS = new Set(['w1', 'w2', 'w3', 'w4', 'regen']);
function tabsFor(track?: RenderContext['track']) {
  return track === 'work' ? tabs.filter(t => !WORK_HIDDEN_TABS.has(t.id)) : tabs;
}

// Mission Control (Direction C) palette — used throughout inline styles below.
// Pillar/week brand accents (from content/weeks.ts) are left untouched; this
// const only replaces the light-theme literal hexes that used to hardcode
// backgrounds, borders, and body/muted text colors.
const C = {
  ink: 'var(--mc-ink)',
  muted: 'var(--mc-muted)',
  panel: 'var(--mc-panel)',
  panel2: 'var(--mc-panel-2)',
  line: 'var(--mc-line)',
  gold: 'var(--mc-gold)',
  goldTint: 'var(--mc-gold-tint)',
  good: 'var(--mc-good)',
  goodBright: 'var(--mc-good-bright)',
  warn: 'var(--mc-warn-bright)',
  crit: 'var(--mc-crit-bright)',
  info: 'var(--mc-info)',
};

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function auditFilled(W: Workbook): number {
  return Object.values(W.factorScores).filter(v => (v ?? 0) > 0).length;
}
export function auditTotal(W: Workbook): number {
  return Object.values(W.factorScores).reduce((a, b) => a + (Number(b) || 0), 0);
}
export function mornings(W: Workbook): number {
  let n = 0;
  for (const wk of [1, 2, 3, 4] as const) {
    n += Object.values(W.weekLogs[wk].morn).filter(Boolean).length;
  }
  return n;
}
export function colds(W: Workbook): number {
  let n = 0;
  for (const wk of [1, 2, 3, 4] as const) {
    n += Object.values(W.weekLogs[wk].cold).filter(Boolean).length;
  }
  return n;
}

function riskBand(score: number): { label: string; color: string; bg: string } {
  if (score <= 28) return { label: 'Low risk', color: C.goodBright, bg: 'var(--mc-good-tint)' };
  if (score <= 49) return { label: 'Moderate risk', color: C.warn, bg: 'var(--mc-warn-tint)' };
  return { label: 'High risk — fastest results', color: C.crit, bg: 'var(--mc-crit-tint)' };
}

function scoreBtnColor(n: number): string {
  if (n <= 2) return C.goodBright;
  if (n === 3) return C.warn;
  return C.crit;
}

function weekBanner(w: 1 | 2 | 3 | 4): string {
  const wc = weekMeta[w];
  return `<div class="week-banner" style="background:${wc.bg}CC;border:1px solid ${wc.ac}55">
    <div class="week-tag" style="color:${wc.ac};margin-bottom:4px">WEEK ${w} OF 4</div>
    <div class="week-name">${wc.label}</div>
    <div class="week-sub" style="margin-top:5px">${wc.sub}</div>
    <div style="margin-top:8px;display:inline-block;background:color-mix(in srgb, var(--mc-panel) 15%, transparent);padding:4px 10px;border-radius:5px;font-size:10px;font-weight:700;letter-spacing:.06em;color:${C.panel2}">⭐ ${wc.focus}</div>
  </div>`;
}

function scoreBtns(W: Workbook, fNum: string): string {
  const sc = W.factorScores[fNum] || 0;
  return [1, 2, 3, 4, 5].map(n => {
    const c = scoreBtnColor(n);
    const active = sc === n;
    return `<button class="score-btn"
      style="background:${active ? c : C.panel2};color:${active ? C.panel2 : C.muted};border-color:${active ? c : C.line}"
      onclick="portalAction('setScore','${fNum}',${n});event.stopPropagation()">${n}</button>`;
  }).join('');
}

// ── Gut Health Self-Assessment ────────────────────────────────────────────────
// State is persisted to localStorage under key `gut-assessment-v1` and managed
// entirely by gutAssessmentAction() exposed on window in App.svelte.
// No workbook state is touched — assessment is self-contained.

const GUT_QUESTIONS: string[] = [
  'I frequently feel bloated after meals.',
  'I have excess gas or flatulence on a regular basis.',
  'I experience abdominal discomfort, cramping, or pain.',
  'My stools are irregular — constipation, diarrhea, or both.',
  'I have multiple food sensitivities or reactions.',
  'I feel brain fog or fatigue after eating.',
  'I have skin issues — acne, eczema, rashes, or rosacea.',
  'I have joint pain without injury, or an autoimmune diagnosis.',
  "I've had 3+ courses of antibiotics in the past 5 years.",
  "I'm under chronic stress, or had a major stress event in the past year.",
];

interface GutAssessmentState {
  answers: Record<number, boolean>;   // index → true (yes) / false (no)
  score: number | null;
  completedAt: string | null;         // ISO date string
}

function loadGutState(): GutAssessmentState {
  if (typeof localStorage === 'undefined') {
    return { answers: {}, score: null, completedAt: null };
  }
  try {
    const raw = localStorage.getItem('gut-assessment-v1');
    if (raw) return JSON.parse(raw) as GutAssessmentState;
  } catch (_) { /* ignore */ }
  return { answers: {}, score: null, completedAt: null };
}

function isGutResultRecent(completedAt: string | null): boolean {
  if (!completedAt) return false;
  const diff = Date.now() - new Date(completedAt).getTime();
  return diff < 90 * 24 * 60 * 60 * 1000; // 90 days
}

function gutBand(score: number): { title: string; body: string; cta: string } {
  if (score <= 2) {
    return {
      title: 'Your gut is in good shape.',
      body: "Stay consistent with Week 1's protocol — bone broth, fermented foods, and your foundational stack maintain what you've built.",
      cta: 'Anchor with Biome NS Ultra',
    };
  }
  if (score <= 5) {
    return {
      title: 'Clear gut-axis signals.',
      body: "Your gut is sending signals worth listening to. Week 1's gut-repair protocol plus Biome NS Ultra daily will drive measurable change in 30 days. Retake this assessment then.",
      cta: 'Start with Biome NS Ultra',
    };
  }
  return {
    title: 'Strong gut-repair indication.',
    body: 'These are the patterns Biome NS Ultra was built for. Anchor your entire Month 1 in gut repair: Biome NS Ultra daily, eliminate sugar/seed oils/alcohol immediately, prioritize bone broth and fermented foods. Retake in 30 days.',
    cta: 'Begin with Biome NS Ultra today',
  };
}

export function renderGutAssessment(): string {
  const state = loadGutState();
  const showResult = state.score !== null && isGutResultRecent(state.completedAt);
  const ac = C.goodBright;

  // Build question rows
  const questionRows = GUT_QUESTIONS.map((q, i) => {
    // JSON serialisation turns numeric keys to strings; coerce both sides.
    const ans = (state.answers as Record<string, boolean>)[String(i)];
    const yesActive = ans === true;
    const noActive = ans === false;
    return `<div data-gut-row="${i}" style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--mc-good-tint)">
      <span style="font-size:12.5px;color:${C.ink};line-height:1.5;flex:1">${esc(q)}</span>
      <div style="display:flex;gap:6px;flex-shrink:0">
        <button class="day-btn"
          style="background:${yesActive ? ac : C.panel2};color:${yesActive ? C.panel2 : C.muted};border-color:${yesActive ? ac : C.line};min-width:44px;font-size:12px;font-weight:700;padding:5px 10px"
          onclick="gutAssessmentAction('answer',${i},true)">Yes</button>
        <button class="day-btn"
          style="background:${noActive ? C.info : C.panel2};color:${noActive ? C.panel2 : C.muted};border-color:${noActive ? C.info : C.line};min-width:44px;font-size:12px;font-weight:700;padding:5px 10px"
          onclick="gutAssessmentAction('answer',${i},false)">No</button>
      </div>
    </div>`;
  }).join('');

  const answeredCount = Object.keys(state.answers).length;
  const allAnswered = answeredCount === GUT_QUESTIONS.length;

  // Result block
  let resultHtml = '';
  if (showResult && state.score !== null) {
    const band = gutBand(state.score);
    const scoreColor = state.score <= 2 ? C.goodBright : state.score <= 5 ? C.warn : C.crit;
    resultHtml = `<div id="gut-result-block" style="display:block">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
        <div style="width:56px;height:56px;border-radius:50%;background:${scoreColor}20;border:2px solid ${scoreColor};display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <span style="font-size:22px;font-weight:800;color:${scoreColor}">${state.score}</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:700;color:${C.ink};line-height:1.3">${esc(band.title)}</div>
          <div style="font-size:10px;color:${C.muted};margin-top:2px">Score: ${state.score}/10</div>
        </div>
      </div>
      <div style="font-size:12.5px;color:${C.muted};line-height:1.7;margin-bottom:16px">${esc(band.body)}</div>
      <a href="https://my4mlife.com/assessment" style="display:inline-block;background:${ac};color:${C.panel2};font-size:13px;font-weight:700;padding:11px 20px;border-radius:8px;text-decoration:none;letter-spacing:.02em">${esc(band.cta)} →</a>
      <div style="margin-top:16px">
        <button onclick="gutAssessmentAction('retake')"
          style="background:none;border:none;color:${C.muted};font-size:12px;cursor:pointer;text-decoration:underline;padding:0">Retake assessment</button>
      </div>
    </div>
    <div id="gut-questions-block" style="display:none">
      ${questionRows}
      <div style="margin-top:16px;text-align:center">
        <button id="gut-submit-btn" onclick="gutAssessmentAction('submit')"
          style="background:${ac};color:${C.panel2};font-size:13px;font-weight:700;padding:12px 28px;border-radius:8px;border:none;cursor:pointer;opacity:${allAnswered ? '1' : '.45'};pointer-events:${allAnswered ? 'auto' : 'none'}"
          ${allAnswered ? '' : 'disabled'}>See your result</button>
      </div>
    </div>`;
  } else {
    resultHtml = `<div id="gut-questions-block" style="display:block">
      ${questionRows}
      <div style="margin-top:16px;text-align:center">
        <button id="gut-submit-btn" onclick="gutAssessmentAction('submit')"
          style="background:${ac};color:${C.panel2};font-size:13px;font-weight:700;padding:12px 28px;border-radius:8px;border:none;cursor:pointer;opacity:${allAnswered ? '1' : '.45'};pointer-events:${allAnswered ? 'auto' : 'none'}"
          ${allAnswered ? '' : 'disabled'}>See your result</button>
      </div>
    </div>
    <div id="gut-result-block" style="display:none"></div>`;
  }

  return `<div class="card" style="border-color:${ac}55">
    <div class="card-title" style="color:${ac}">Gut Health Self-Assessment — 5 minutes</div>
    <div style="font-size:12px;color:${C.muted};margin-bottom:16px;line-height:1.5">How much of what's happening in your brain starts in your gut? Find out.</div>
    ${resultHtml}
  </div>`;
}

function morningTracker(W: Workbook, w: 1 | 2 | 3 | 4): string {
  // Removed 2026-07-06 (TJ): redundant with the Mission Control daily tape.
  // Day-buttons, video links, and cold-shower tracking retired; reflection
  // moved to the cohort call + logbook. Data helpers (mornings/colds) remain
  // for historical stats only.
  void W; void w;
  return '';
}
function workoutLog(W: Workbook, w: 1 | 2 | 3 | 4): string {
  // Per-exercise completion checkboxes — one tap, nothing to type.
  // Zone 2 cardio + HIIT are optional (not done every session) but always available to check off.
  const exercises: Array<[string, string, boolean]> = [
    ['squat', 'Squat / goblet squat', false],
    ['hingeRDL', 'Hip hinge / RDL', false],
    ['pushPull', 'Push + pull superset', false],
    ['zone2', 'Zone 2 cardio', true],
    ['hiit', 'HIIT training', true]
  ];
  const days = ['Day 1', 'Day 2', 'Day 3'];
  const color = C.crit;

  // Strength baseline tests — Day 1 of each week is a retest. Show prior week's value for comparison.
  const baselineFields: Array<[string, string]> = [
    ['pushups', 'Max push-ups (single set)'],
    ['pullups', 'Max pull-ups (single set)'],
    ['squats', 'Max bodyweight squats'],
    ['plankSec', 'Plank hold (seconds)'],
    ['deadhang', 'Dead hang (seconds)']
  ];
  const baselineHeader = `
    <div style="background:var(--mc-crit-tint);border:1.5px solid color-mix(in srgb, var(--mc-crit) 30%, transparent);border-radius:9px;padding:14px;margin-bottom:14px">
      <div style="font-size:11px;font-weight:700;color:${color};letter-spacing:.07em;margin-bottom:5px">⭐ STRENGTH BASELINE — RETEST DAY 1 OF WEEK ${w}</div>
      <div style="font-size:11.5px;color:${C.muted};line-height:1.55;margin-bottom:12px">
        Day 1 of every week starts with retesting your baselines. ${w === 1
          ? 'These numbers become your benchmark for the rest of the program.'
          : `Compare to last week — let your new numbers shape the rest of this week's work.`}
      </div>
      <div style="overflow-x:auto">
      <div style="display:grid;grid-template-columns:1.6fr 1fr 1fr 0.7fr;gap:8px;margin-bottom:5px;min-width:320px">
        ${['Test', `Week ${w} retest`, w > 1 ? `Week ${w - 1}` : 'Notes', 'Δ'].map(h =>
          `<div style="font-size:9px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:${C.muted}">${h}</div>`
        ).join('')}
      </div>
      ${baselineFields.map(([k, l]) => {
        const curKey = `w${w}_baseline_${k}`;
        const cur = W.trainLog[curKey] ?? '';
        const prevKey = w > 1 ? `w${w - 1}_baseline_${k}` : '';
        const prev = prevKey ? (W.trainLog[prevKey] ?? '') : '';
        const delta = cur && prev ? (Number(cur) - Number(prev)).toFixed(0) : '';
        const deltaColor = delta && Number(delta) > 0 ? C.goodBright : delta && Number(delta) < 0 ? C.crit : C.muted;
        return `
        <div style="display:grid;grid-template-columns:1.6fr 1fr 1fr 0.7fr;gap:8px;margin-bottom:6px;align-items:center;min-width:320px">
          <div style="font-size:11px;color:${C.muted}">${l}</div>
          <input placeholder="this week" style="font-size:11px"
            value="${esc(cur)}"
            oninput="portalField('trainLog.${curKey}',this.value)">
          ${w > 1
            ? `<div style="font-size:11px;color:${C.muted};padding:7px 9px;background:var(--mc-crit-tint);border-radius:7px">${prev || '—'}</div>`
            : `<input placeholder="form / notes" style="font-size:11px" value="${esc(W.trainLog[`w1_baseline_${k}_notes`] ?? '')}" oninput="portalField('trainLog.w1_baseline_${k}_notes',this.value)">`}
          <div style="font-size:12px;font-weight:700;color:${deltaColor};text-align:center">
            ${delta ? (Number(delta) > 0 ? '+' : '') + delta : '—'}
          </div>
        </div>`;
      }).join('')}
      </div>
    </div>

    <div class="card-title" style="font-size:10px;margin-bottom:6px">WORKOUT LOG — WEEK ${w}</div>
    <div style="font-size:11px;color:${C.muted};margin-bottom:10px">
      3 sessions this week — recommend every other day (Mon/Wed/Fri or Tue/Thu/Sat). Just tap to check off what you did; no numbers to log here. Day 1 is your retest day above.
    </div>`;
  return baselineHeader + `
    ${days.map((dLabel, di) => {
      const d = di + 1;
      return `
      <div style="border:1px solid color-mix(in srgb, var(--mc-crit) 30%, transparent);border-radius:9px;padding:12px;margin-bottom:10px;background:var(--mc-crit-tint)">
        <div style="font-size:11px;font-weight:700;color:${color};letter-spacing:.07em;margin-bottom:10px">${dLabel.toUpperCase()}</div>
        <div style="display:flex;flex-direction:column;gap:5px">
        ${exercises.map(([k, l, opt]) => {
          const done = W.trainLog[`w${w}d${d}_${k}_done`] === '1';
          return `
          <label style="display:flex;align-items:center;gap:10px;padding:9px 11px;border:1.5px solid ${done ? C.goodBright : C.line};border-radius:8px;background:${done ? C.goldTint : C.panel2};cursor:pointer;font-size:12.5px;color:${C.ink}">
            <input type="checkbox" ${done ? 'checked' : ''} style="width:20px;height:20px;flex-shrink:0;accent-color:${C.goodBright};cursor:pointer"
              onchange="var l=this.closest('label');l.style.borderColor=this.checked?'${C.goodBright}':'${C.line}';l.style.background=this.checked?'${C.goldTint}':'${C.panel2}';window.portalField&&window.portalField('trainLog.w${w}d${d}_${k}_done',this.checked?'1':'')">
            <span style="flex:1">${l}${opt ? ` <span style="font-size:10px;color:${C.muted}">(optional)</span>` : ``}</span>
          </label>`;
        }).join('')}
        </div>
      </div>`;
    }).join('')}`;
}

function fastingDailyTracker(W: Workbook, w: 1 | 2 | 3 | 4): string {
  // Removed 2026-07-06 (TJ): duplicated the Mission Control eating-window tape.
  void W; void w;
  return '';
}
function priorityActionReminder(W: Workbook, selectedName: string): string {
  if (!selectedName) return '';
  const f = factors.find(x => x.name === selectedName);
  if (!f) return '';
  const actions = f.imm ?? f.act ?? [];
  if (!actions.length) return '';
  return `<div style="margin-top:10px;background:var(--mc-gold-tint);border:1px solid var(--mc-gold-line);border-radius:8px;padding:10px 12px">
    <div style="font-size:10px;font-weight:700;color:${C.gold};letter-spacing:.06em;margin-bottom:6px">
      ▸ IMMEDIATE ACTIONS FOR THIS FACTOR
    </div>
    ${actions.map(a => `<div style="display:flex;gap:8px;padding:3px 0;font-size:11.5px;color:${C.ink};line-height:1.5">
      <span style="color:${C.gold};flex-shrink:0;font-weight:700">✓</span>
      <span>${esc(a)}</span>
    </div>`).join('')}
  </div>`;
}

function factorNameSelect(currentVal: string, field: string): string {
  const opts = factors.map(f =>
    `<option value="${esc(f.name)}" ${currentVal === f.name ? 'selected' : ''}>${f.n}. ${esc(f.name)}</option>`
  ).join('');
  return `<select onchange="portalField('${field}',this.value)">
    <option value="" ${!currentVal ? 'selected' : ''}>— select factor —</option>
    ${opts}
  </select>`;
}

function factorDetail(W: Workbook, f: Factor, factorTab: RenderContext['factorTab']): string {
  const tabsDef = [
    { k: 'imm' as const, l: 'Immediate' },
    { k: 'tools' as const, l: 'Tools' },
    { k: 'adv' as const, l: 'Advanced' },
    { k: 'res' as const, l: 'Resources' }
  ];
  const tabBtns = tabsDef.map(t =>
    `<button class="ftab${factorTab === t.k ? ' active' : ''}" onclick="portalAction('setFactorTab','${t.k}')">${t.l}</button>`
  ).join('');

  const bullet = (items: string[], color: string): string => items.map(item =>
    `<div class="bitem"><span class="dot" style="color:${color}">▸</span><span style="color:${C.ink}">${esc(item)}</span></div>`
  ).join('');

  let content = '';
  if (factorTab === 'imm') content = bullet(f.imm ?? f.act ?? [], C.gold);
  else if (factorTab === 'tools') content = bullet(f.tools ?? [], C.info);
  else if (factorTab === 'adv') content = bullet(f.adv ?? [], C.warn);
  else content = `<div style="display:flex;flex-wrap:wrap;gap:7px">
    ${f.res.map(r => `<a class="res-pill" href="${r.u}" target="_blank">${esc(r.n)} ↗</a>`).join('')}
  </div>`;

  return `<div class="factor-body">
    ${f.cm ? `<div style="background:${C.info};border-radius:9px;padding:12px 14px;margin-bottom:12px">
      <div style="font-size:12px;font-weight:700;color:${C.panel2};margin-bottom:4px">Connected Mind — Complete Before Scoring</div>
      <div style="font-size:11px;color:${C.info}">Complete this assessment before finalizing your score for Factor 01.</div>
    </div>` : ''}
    <div class="info-box" style="background:var(--mc-gold-tint);border:1px solid var(--mc-gold-line);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <span style="font-size:11px;color:${C.muted}"><strong style="color:${C.gold}">Box breathing</strong> — 4 counts in · hold 4 · out 4 · hold 4 · repeat 4 times</span>
      <a href="https://youtube.com/watch?v=tybOi4hjZFQ" target="_blank" class="btn xs primary">▶ Watch</a>
    </div>
    <div class="ftab-row">${tabBtns}</div>
    <div style="margin-bottom:14px">${content}</div>
    <label for="factor-plan-${f.n}">My personal action plan for this factor</label>
    ${(() => {
      const sugg = (f.imm ?? f.act ?? []).slice(0, 5);
      if (!sugg.length) return '';
      return `<div style="margin-bottom:8px">
        <div style="font-size:10px;font-weight:700;letter-spacing:.06em;color:${C.muted};text-transform:uppercase;margin-bottom:6px">Tap to add a commitment</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${sugg.map(s => `<button type="button" data-text="${esc(s)}"
            onclick="var t=document.getElementById('factor-plan-${f.n}');var a=this.getAttribute('data-text');t.value=(t.value?t.value+'\\n':'')+a;window.portalField&&window.portalField('factorPlans.${f.n}',t.value);this.style.opacity='0.45';this.disabled=true"
            style="text-align:left;font-size:11.5px;line-height:1.4;color:${C.ink};background:${C.goldTint};border:1px solid ${C.line};border-radius:8px;padding:8px 11px;cursor:pointer">+ ${esc(s)}</button>`).join('')}
        </div>
      </div>` ;
    })()}
    <textarea id="factor-plan-${f.n}" placeholder="Tap a commitment above, or write your own: what specifically will I do? When? How will I measure progress?"
      oninput="portalField('factorPlans.${f.n}',this.value)">${esc(W.factorPlans[f.n] ?? '')}</textarea>
  </div>`;
}

// ── Audit Summary Card (Fix 1) ────────────────────────────────────────────────
// Reads audit-v1.scores from localStorage (set by intake Stage 4).
// Only renders if intake-complete-v1 is set and at least one score is non-zero.

interface AuditScores { [categoryId: string]: number }

const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1';

function loadAuditScores(): AuditScores | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem('audit-v1');
    if (DEBUG) console.debug('[4M] audit-v1 raw:', raw);
    if (!raw) { if (DEBUG) console.debug('[4M] audit-v1 not found in localStorage'); return null; }
    const intakeOk = !!localStorage.getItem('intake-complete-v1');
    if (DEBUG) console.debug('[4M] intake-complete-v1 present:', intakeOk);
    if (!intakeOk) { if (DEBUG) console.debug('[4M] intake not complete — audit suppressed'); return null; }
    const outer = JSON.parse(raw) as { scores?: AuditScores };
    const parsed: AuditScores = outer.scores ?? (outer as unknown as AuditScores);
    if (DEBUG) console.debug('[4M] parsed audit scores:', parsed);
    if (Object.values(parsed).every(v => v === 0)) { if (DEBUG) console.debug('[4M] all scores are 0 — returning null'); return null; }
    return parsed;
  } catch (e) { if (DEBUG) console.debug('[4M] loadAuditScores error:', e); return null; }
}

// Scoring rules (TJ 2026-07-13, 20-question assessment — mirror in
// website assessment.astro + website/src/data/audit-questions.ts +
// website/src/lib/survey-scoring.ts):
//   - already-diagnosed is a Yes/No FLAG (transmitted 0|5) — NEVER ranked;
//     it routes to regenerative medicine outside the top-3
//   - gut-microbiome +3, weight-body-fat +2 (bonus forfeited at raw 0)
//   - ties break by question order (pillar order embedded in AUDIT_CATEGORIES)
const AUDIT_BONUS_BY_ID: Record<string, number> = {
  'gut-microbiome': 3,
  'weight-body-fat': 2,
};

function selectTop3(scores: AuditScores): Array<{ label: string; score: number }> {
  return AUDIT_CATEGORIES
    .map((cat, i) => ({
      label: cat.label,
      id: cat.id,
      order: i,
      raw: scores[cat.id] ?? 0,
    }))
    .filter(x => x.id !== 'already-diagnosed' && x.raw > 0)
    .map(x => ({ ...x, total: x.raw + (AUDIT_BONUS_BY_ID[x.id] ?? 0) }))
    .sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return a.order - b.order;
    })
    .slice(0, 3)
    .map(({ label, total }) => ({ label, score: total }));
}

/**
 * Total + max for stored audit scores (0-5 per item), always on the canonical
 * 20-category basis (max 100) so the app matches the website's /100 total and
 * its 15/35 band thresholds — regardless of how many keys the stored payload
 * carries (legacy handoffs stored fewer). Unanswered categories count 0.
 * 'already-diagnosed' is a flag, not a scored item, so it's excluded.
 */
function auditTotals(scores: AuditScores): { total: number; max: number } {
  const scored = AUDIT_CATEGORIES.filter(cat => cat.id !== 'already-diagnosed');
  const total = scored.reduce((a, cat) => a + (Number(scores[cat.id]) || 0), 0);
  return { total, max: scored.length * 5 };
}

function auditBand200(total: number, max = 100): { label: string; color: string; bg: string } {
  // Percent-of-max bands aligned with the website's 15/35 thresholds.
  const pct = max > 0 ? total / max : 0;
  const label = mindspanBand(pct * 100);
  if (label === 'Sharp') return { label, color: C.goodBright, bg: 'var(--mc-good-tint)' };
  if (label === 'Act now') return { label, color: C.crit, bg: 'var(--mc-crit-tint)' };
  return { label, color: C.warn, bg: 'var(--mc-warn-tint)' };
}

function renderAuditSummaryCard(): string {
  const scores = loadAuditScores();
  if (!scores) return '';
  const { total, max } = auditTotals(scores);
  const band = auditBand200(total, max);
  const top3 = selectTop3(scores);

  const top3Html = top3.map(item => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;
      padding:8px 12px;background:${C.panel2};border:1px solid ${C.line};border-radius:8px;margin-bottom:6px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:13px">⭐</span>
        <span style="font-size:12.5px;color:${C.ink};font-weight:600">${esc(item.label)}</span>
      </div>
      <span style="font-size:13px;font-weight:700;color:${band.color}">${item.score}</span>
    </div>`).join('');

  return `<div class="card" style="background:${band.bg};border-color:${band.color}55">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px">
      <div>
        <div class="card-title" style="color:${band.color}">MindSpan Score</div>
        <div style="font-size:11px;color:${C.muted}">Your baseline from the MindSpan assessment</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:42px;font-weight:800;color:${band.color};line-height:1">${total}</div>
        <div style="font-size:9px;color:${C.muted}">/ ${max}</div>
        <div style="font-size:10px;font-weight:700;color:${band.color};margin-top:2px">${band.label}</div>
      </div>
    </div>
    ${top3.length > 0 ? `
    <div style="font-size:10px;font-weight:700;letter-spacing:.07em;color:${C.muted};margin-bottom:8px;text-transform:uppercase">Top 3 Priorities</div>
    ${top3Html}` : ''}
    <button class="btn" style="margin-top:12px;width:100%;justify-content:center"
      onclick="portalAction('goTo','audit-review')">Review Full Assessment →</button>
  </div>`;
}

function renderConsultCTA(): string {
  if (typeof localStorage === 'undefined') return '';
  if (!localStorage.getItem('intake-complete-v1')) return '';
  return `<div class="card" style="background:linear-gradient(135deg,${C.panel},${C.panel});border:2px solid ${C.gold};margin-bottom:4px">
    <div style="font-size:10px;font-weight:700;letter-spacing:.1em;color:${C.muted};text-transform:uppercase;margin-bottom:8px">Next Step</div>
    <div style="font-size:17px;font-weight:800;color:${C.gold};line-height:1.25;margin-bottom:8px">
      Schedule Your Comprehensive 4M Consult
    </div>
    <div style="font-size:12.5px;color:${C.muted};line-height:1.7;margin-bottom:10px">
      One consult, full review — see if you're a candidate for weight loss medication (GLP-1s), peptides (nootropic + GH), hormone optimization, prescription protocols, practitioner-grade supplements, and the rest of your personalized 4M plan.
    </div>
    <ul style="margin:0 0 14px;padding:0 0 0 1rem;list-style:none">
      <li style="font-size:11.5px;color:${C.muted};padding:2px 0;padding-left:1rem;position:relative"><span style="position:absolute;left:0;color:${C.gold};font-weight:700">•</span>Weight loss medication candidacy (GLP-1s)</li>
      <li style="font-size:11.5px;color:${C.muted};padding:2px 0;padding-left:1rem;position:relative"><span style="position:absolute;left:0;color:${C.gold};font-weight:700">•</span>Hormone optimization (TRT, thyroid, peptides)</li>
      <li style="font-size:11.5px;color:${C.muted};padding:2px 0;padding-left:1rem;position:relative"><span style="position:absolute;left:0;color:${C.gold};font-weight:700">•</span>Nootropic peptides &amp; cognitive support</li>
      <li style="font-size:11.5px;color:${C.muted};padding:2px 0;padding-left:1rem;position:relative"><span style="position:absolute;left:0;color:${C.gold};font-weight:700">•</span>Practitioner-grade supplement protocol</li>
      <li style="font-size:11.5px;color:${C.muted};padding:2px 0;padding-left:1rem;position:relative"><span style="position:absolute;left:0;color:${C.gold};font-weight:700">•</span>Prescription protocols &amp; lab review</li>
    </ul>
    <a href="https://calendly.com/my4mlife/consult" target="_blank" rel="noopener noreferrer"
      style="display:block;text-align:center;background:${C.gold};color:${C.panel2};font-size:14px;font-weight:700;padding:14px 20px;border-radius:9px;text-decoration:none;letter-spacing:.02em;margin-bottom:12px">
      Book My Comprehensive 4M Consult →
    </a>
    <div style="text-align:center">
      <button onclick="portalAction('goTo','w1')"
        style="background:none;border:none;color:${C.muted};font-size:12px;cursor:pointer;text-decoration:underline;padding:0;font-family:inherit">
        Skip for now — explore my Month 1 plan
      </button>
    </div>
  </div>`;
}

// Strength trend — the weekly Monday retest numbers laid out side by side, with the
// month-over-month change. This is the "month in review" view, surfaced on the dashboard
// so progress is always visible.
//
// FORWARD-COMPATIBLE FOR THE FULL PROGRAM ARC: today the columns read Month 1's weekly
// baseline keys (`w1..w4_baseline_<metric>`). As Months 2-6 ship, append their columns here
// using month-prefixed keys (e.g. `m2w1_baseline_<metric>`) and the same trend renders across
// the entire time a Protégé stays engaged. The metric set never changes, so the line stays
// continuous month over month.
function strengthTrendCard(W: Workbook): string {
  const metrics: Array<[string, string, string]> = [
    ['pushups', 'Max push-ups', ''],
    ['pullups', 'Max pull-ups', ''],
    ['squats', 'Max air squats', ''],
    ['plankSec', 'Plank hold', 's'],
    ['deadhang', 'Dead hang', 's']
  ];
  // Month 1 week columns. (Cross-month: future months append their own [label, keyPrefix] pairs.)
  const cols: Array<[string, string]> = [['W1', 'w1'], ['W2', 'w2'], ['W3', 'w3'], ['W4', 'w4']];

  const val = (k: string, wk: string): string => W.trainLog[`${wk}_baseline_${k}`] ?? '';
  const anyData = metrics.some(([k]) => cols.some(([, wk]) => val(k, wk) !== ''));

  const head = `<div class="card"><div class="card-title">⭐ Strength Trend — Month 1</div>`;

  if (!anyData) {
    return head + `<div style="font-size:12px;color:${C.muted};line-height:1.6">
      Every Monday you'll retest five basics — push-ups, pull-ups, air squats, plank hold, dead hang —
      in your weekly workout. Your week-over-week progress shows up here, side by side, so you can watch the numbers climb.
      This trend keeps following you across every month you stay in the program.
    </div></div>`;
  }

  const cellCols = `1.5fr repeat(${cols.length}, 1fr) 0.7fr`;
  const headRow = `<div style="display:grid;grid-template-columns:${cellCols};gap:6px;margin-bottom:6px;min-width:360px">
    ${['Test', ...cols.map(([l]) => l), 'Δ'].map(h =>
      `<div style="font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.muted};text-align:center">${h}</div>`
    ).join('')}
  </div>`;

  const rows = metrics.map(([k, label, unit]) => {
    const vals = cols.map(([, wk]) => val(k, wk));
    const present = vals.map((v, i) => [v, i] as [string, number]).filter(([v]) => v !== '');
    let deltaCell = '—';
    let dColor = C.muted;
    if (present.length >= 2) {
      const first = Number(present[0][0]);
      const last = Number(present[present.length - 1][0]);
      if (!isNaN(first) && !isNaN(last)) {
        const delta = last - first;
        dColor = delta > 0 ? C.goodBright : delta < 0 ? C.crit : C.muted;
        deltaCell = (delta > 0 ? '+' : '') + delta;
      }
    }
    return `<div style="display:grid;grid-template-columns:${cellCols};gap:6px;margin-bottom:6px;align-items:center;min-width:360px">
      <div style="font-size:11px;color:${C.muted};font-weight:600">${label}</div>
      ${vals.map(v => `<div style="font-size:12px;color:${v ? C.ink : C.muted};text-align:center">${v ? esc(v) + unit : '—'}</div>`).join('')}
      <div style="font-size:12px;font-weight:700;color:${dColor};text-align:center">${deltaCell}</div>
    </div>`;
  }).join('');

  return head + `
    <div style="font-size:11px;color:${C.muted};margin-bottom:10px;line-height:1.5">Your weekly Monday retest, side by side. Δ = change from your first logged week to your latest. This trend keeps tracking across every month you stay in the program.</div>
    <div style="overflow-x:auto"><div style="min-width:360px">${headRow}${rows}</div></div>
    </div>`;
}

// Protein target reminder line — shows the gram goal carried from the Week 1 calc.
function proteinTargetLine(W: Workbook): string {
  const n = Math.round(Number(W.protein));
  if (!(n > 0)) return '';
  return `<div style="background:var(--mc-gold-tint);border:1px solid var(--mc-gold-line);border-radius:9px;padding:10px 13px;margin-bottom:14px;font-size:12px;color:${C.muted};line-height:1.5">
    <strong>Protein target: ${n} g/day</strong> — carried from your Week 1 calculation (1 g per pound of ideal body weight). Hit it at least 5 of 7 days.
  </div>`;
}

// Vitals tracker — baseline + weekly BP / resting pulse / SpO2 on one cumulative chart so
// the trend is visible across Month 1. Cells are editable everywhere it's shown (values
// persist to W.vitalsLog). Not a medical device — for the member's own tracking.
function vitalsTracker(W: Workbook): string {
  // Weekly Measurements — TJ strategy 2026-07-06: every metric gets a baseline
  // (taken before Week 1) plus one identical measurement slot per week, all 12
  // weeks. The Mission Control dashboard charts these week-over-week. Values
  // persist to W.vitalsLog under `${col}_${metric}` (base, w1..w12).
  const metrics: Array<[string, string]> = [
    ['weight', 'Body weight (lbs)'],
    ['waist', 'Waist at navel (in)'],
    ['sys', 'Systolic (mmHg)'],
    ['dia', 'Diastolic (mmHg)'],
    ['pulse', 'Resting pulse (bpm)'],
    ['spo2', 'SpO₂ (%)']
  ];
  const cols: Array<[string, string]> = [
    ['Base', 'base'],
    ...Array.from({ length: 12 }, (_, i) => [`W${i + 1}`, `w${i + 1}`] as [string, string]),
  ];
  const gridCols = `grid-template-columns:1.6fr repeat(${cols.length},minmax(52px,1fr))`;
  const headRow = `<div style="display:grid;${gridCols};gap:5px;margin-bottom:6px;min-width:880px">
    ${['Measure', ...cols.map(c => c[0])].map(h => `<div style="font-size:9px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${C.muted};text-align:center">${h}</div>`).join('')}
  </div>`;
  const rows = metrics.map(([m, label]) => {
    const cells = cols.map(([, c]) => {
      const k = `${c}_${m}`;
      return `<input type="number" inputmode="decimal" value="${esc(W.vitalsLog?.[k] ?? '')}" placeholder="—"
        oninput="portalField('vitalsLog.${k}',this.value)"
        style="font-size:12px;text-align:center;padding:6px 2px;width:100%">`;
    }).join('');
    return `<div style="display:grid;${gridCols};gap:5px;margin-bottom:6px;align-items:center;min-width:880px">
      <div style="font-size:11px;color:${C.ink};font-weight:600">${label}</div>
      ${cells}
    </div>`;
  }).join('');
  return `<div class="card">
    <div class="card-title">Weekly Measurements — baseline + every week</div>
    <div style="font-size:11px;color:${C.muted};line-height:1.55;margin-bottom:12px">
      Take every measurement once before Week 1 (your baseline), then once each week — same day, same conditions. The dashboard charts the trend. Scroll sideways for later weeks.
    </div>
    <div style="overflow-x:auto"><div style="min-width:880px">${headRow}${rows}</div></div>
    <div style="font-size:10px;color:${C.muted};font-style:italic;margin-top:8px">For your own tracking — not a medical device or diagnosis. Share these numbers with your physician.</div>
  </div>`;
}
function renderDash(W: Workbook, track?: RenderContext['track']): string {
  // Use intake audit data (localStorage audit-v1) for dashboard stats
  const auditScores = loadAuditScores();
  const auditTotal200 = auditScores ? auditTotals(auditScores).total : null;
  const auditBand = auditScores && auditTotal200 !== null ? auditBand200(auditTotal200, auditTotals(auditScores).max) : null;
  const auditCategoryCount = auditScores ? Object.values(auditScores).filter(v => v > 0).length : 0;

  // Read name from workbook first; fall back to basics-v1 captured during intake
  let displayName = W.name?.trim() ?? '';
  if (!displayName && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('basics-v1');
      if (raw) {
        const basics = JSON.parse(raw) as { name?: string };
        if (basics.name?.trim()) displayName = basics.name.trim();
      }
    } catch { /* ignore */ }
  }
  const greeting = displayName
    ? `Welcome back, ${esc(displayName)}`
    : 'Welcome to your 4M Dashboard';

  void greeting; // Mission Control owns the dashboard greeting (TJ 2026-07-06)
  return `
  <div class="card">
    <div class="card-title">Your Profile</div>
    <div class="g3">
      <div><label for="dash-name">Full name</label>
        <input id="dash-name" value="${esc(W.name)}" placeholder="Your name"
          oninput="portalField('name',this.value)"></div>
      <div><label for="dash-startdate">Start date</label>
        <input id="dash-startdate" value="${esc(W.startDate)}" placeholder="e.g. April 14, 2026"
          oninput="portalField('startDate',this.value)"></div>
    </div>
  </div>

  <div class="stat-grid">
    <div class="stat-card"><div class="stat-num" style="color:${C.gold}">${auditTotal200 !== null ? auditTotal200 : '—'}</div><div class="stat-lbl">MINDSPAN SCORE /100</div></div>
    <div class="stat-card"><div class="stat-num" style="color:${C.gold}">${auditBand ? auditBand.label : '—'}</div><div class="stat-lbl">MINDSPAN BAND</div></div>
  </div>

  ${auditBand && auditTotal200 !== null ? `<div class="card" style="background:${auditBand.bg};border-color:${auditBand.color}55;margin-bottom:16px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:15px;font-weight:700;color:${auditBand.color};margin-bottom:3px">${auditBand.label}</div>
        <div style="font-size:12px;color:${C.muted}">
          ${auditTotal200 <= 15 ? 'Strong foundations — focus on fine-tuning and optimization.'
            : auditTotal200 <= 35 ? 'Multiple factors working against you. Targeted action yields rapid results.'
              : 'This program was built for you. Major gains are available very quickly.'}
        </div>
        <div style="font-size:11px;color:${C.muted};margin-top:4px">${auditCategoryCount} of 20 categories scored</div>
      </div>
      <div style="font-size:52px;font-weight:700;color:${auditBand.color};line-height:1">${auditTotal200}</div>
    </div>
  </div>` : ''}

  <!-- Month 1 Progress card removed 2026-07-06: bars tracked the retired morning/cold trackers -->

  ${strengthTrendCard(W)}

  <!-- vitalsTracker removed 2026-07-08: measurements now log daily on the
       Mission Control dashboard and chart weekly averages across all 12 weeks.
       The old single-value-per-week workbook table would duplicate that. -->

  ${renderAuditSummaryCard()}

  <div class="card">
    <div class="card-title">Quick Navigation</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      ${tabsFor(track).slice(1).map(t =>
        `<button class="btn" onclick="portalAction('goTo','${t.id}')">${t.icon} ${t.label}</button>`
      ).join('')}
    </div>
  </div>`;
}

// ── Week 1 adherence helpers ────────────────────────────────────────────────
// localStorage cache key pattern: `adherence-cache-<YYYY-MM-DD>-<actionId>` = '1'
// For weekly counters we read all 7 dates of the current ISO week and count
// entries for that actionId. App.svelte writes the same keys when logAdherence
// succeeds; the source of truth is DDB, this is purely a render-time cache.
function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function weekDates(): string[] {
  const out: string[] = [];
  const today = new Date();
  const dow = today.getDay(); // 0 = Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dow + 6) % 7));
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }
  return out;
}
function adhDoneToday(actionId: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  return !!localStorage.getItem(`adherence-cache-${todayYMD()}-${actionId}`);
}
function adhCountThisWeek(actionId: string): number {
  if (typeof localStorage === 'undefined') return 0;
  return weekDates().filter(d => !!localStorage.getItem(`adherence-cache-${d}-${actionId}`)).length;
}

function w1ActiveDaily(actionId: string, label: string): string {
  const done = adhDoneToday(actionId);
  return `<div class="w1-action-row${done ? ' done' : ''}" onclick="portalAction('logAdherence','${actionId}')">
    <div class="w1-action-text">${label}</div>
    <div class="w1-action-state ${done ? '' : 'pending'}">${done ? '✓ Done today' : 'Tap to log'}</div>
  </div>`;
}
function w1ActiveWeekly(actionId: string, label: string, target: number): string {
  const count = adhCountThisWeek(actionId);
  const doneToday = adhDoneToday(actionId);
  const reached = count >= target;
  return `<div class="w1-action-row${reached ? ' done' : ''}" onclick="portalAction('logAdherence','${actionId}')">
    <div class="w1-action-text">${label}</div>
    <div class="w1-action-state ${reached ? '' : 'pending'}">${count}/${target}${doneToday && !reached ? ' · logged today' : ''}</div>
  </div>`;
}
function w1DimWrap(_unlockWeek: number, inner: string): string {
  // 2026-06-14: gating disabled for UX-testing access — full Month 1 (all 4 weeks) is open
  // to every Protégé. The dim/lock pattern stays in source so we can re-enable later by
  // reverting this one function. The unlockWeek arg is preserved for callers.
  return inner;
}

// Compute Mon..Sun YYYY-MM-DD strings for the current ISO week (Mon-anchored).
function weekdayDates(): { mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string } {
  const all = weekDates();
  return { mon: all[0], tue: all[1], wed: all[2], thu: all[3], fri: all[4], sat: all[5], sun: all[6] };
}

// Renders a row of weekday checkboxes for a given adherence actionId.
// days: 'mf' = Mon-Fri (5 boxes), 'all' = Mon-Sun (7 boxes).
function w1WeekdayRow(actionId: string, label: string, days: 'mf' | 'all', minimum: number): string {
  const wd = weekdayDates();
  const labels: Array<[string, string]> = days === 'mf'
    ? [['M', wd.mon], ['T', wd.tue], ['W', wd.wed], ['T', wd.thu], ['F', wd.fri]]
    : [['M', wd.mon], ['T', wd.tue], ['W', wd.wed], ['T', wd.thu], ['F', wd.fri], ['S', wd.sat], ['S', wd.sun]];
  const today = todayYMD();
  const boxes = labels.map(([dl, date]) => {
    const done = typeof localStorage !== 'undefined' && !!localStorage.getItem(`adherence-cache-${date}-${actionId}`);
    const isFuture = date > today;
    const bg = done ? C.goodBright : isFuture ? C.panel2 : C.panel2;
    const fg = done ? C.panel2 : isFuture ? C.muted : C.ink;
    const border = done ? C.goodBright : C.line;
    const cursor = isFuture ? 'not-allowed' : 'pointer';
    const onclick = isFuture ? '' : `onclick="portalAction('logAdherence','${actionId}','${date}')"`;
    return `<div ${onclick} style="display:flex;flex-direction:column;align-items:center;gap:3px;cursor:${cursor};flex:1;min-width:0">
      <div style="width:34px;height:34px;border-radius:8px;border:1.5px solid ${border};background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700">${done ? '✓' : ''}</div>
      <div style="font-size:10px;font-weight:600;color:${C.muted}">${dl}</div>
    </div>`;
  }).join('');
  const done = labels.filter(([, date]) => typeof localStorage !== 'undefined' && !!localStorage.getItem(`adherence-cache-${date}-${actionId}`)).length;
  return `<div style="background:${C.panel2};border:1.5px solid ${C.line};border-radius:9px;padding:11px 12px;margin-bottom:9px">
    <div style="font-size:12.5px;font-weight:700;color:${C.ink};margin-bottom:8px">${label}</div>
    <div style="display:flex;gap:6px;justify-content:space-between;margin-bottom:6px">${boxes}</div>
    <div style="font-size:10.5px;color:${C.muted};text-align:center">Recommended minimum: ${minimum} per week · Logged: ${done}</div>
  </div>`;
}

// Standing carry-forward rule (TJ 2026-06-19): data entered once is recalled
// automatically in later weeks. Returns the value to display — the user's per-week
// override if they've typed one, otherwise the canonical earlier-week value — plus a
// "(carried from Week 1)" hint shown only while the carried-over value is in use.
function carryForward(override: string | undefined, source: string, fromLabel = 'carried from Week 1'): { value: string; hint: string } {
  const hasOverride = (override ?? '').trim() !== '';
  const value = hasOverride ? (override as string) : (source ?? '');
  const hint = !hasOverride && (source ?? '').trim() !== ''
    ? ` <span style="font-size:10px;color:${C.info};font-style:italic;font-weight:600">(${fromLabel})</span>`
    : '';
  return { value, hint };
}

function renderW1(ctx: RenderContext): string {
  const { W } = ctx;

  const pillarHeader = (num: string, title: string, color: string, tagline: string): string =>
    `<div style="display:flex;align-items:center;gap:14px;padding:14px 20px;
      background:${color};border-radius:10px 10px 0 0;margin:-20px -20px 16px">
      <div style="width:36px;height:36px;border-radius:50%;background:color-mix(in srgb, var(--mc-panel) 20%, transparent);
        display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;
        color:${C.panel2};flex-shrink:0">${num}</div>
      <div>
        <div style="font-size:15px;font-weight:700;color:${C.panel2};letter-spacing:.02em">${title}</div>
        <div style="font-size:10px;color:color-mix(in srgb, var(--mc-panel) 80%, transparent);letter-spacing:.04em">${tagline}</div>
      </div>
    </div>`;

  const thisWeekBox = (items: string[], color: string): string =>
    `<div style="background:${color}0F;border:1.5px solid ${color}44;border-radius:9px;
      padding:13px 16px;margin-top:14px">
      <div style="font-size:10px;font-weight:700;letter-spacing:.1em;color:${color};margin-bottom:9px">
        ▶ START THIS WEEK
      </div>
      ${items.map(i => `<div style="display:flex;gap:9px;padding:5px 0;font-size:12px;
        color:${C.ink};line-height:1.5;border-bottom:1px solid ${color}22">
        <span style="color:${color};flex-shrink:0;font-weight:700">✓</span>
        <span>${i}</span>
      </div>`).join('')}
    </div>`;

  const motivationOptions = [
    "Fear of cognitive decline — I don't want to lose my sharpness or independence as I age",
    'Desire to optimize — I want to perform at my absolute peak for as long as possible',
    'Both equally — motivated by avoiding decline AND reaching my highest potential'
  ];

  const W1 = who(ctx.sex);

  return `${weekBanner(1)}

  <!-- vitals entry lives on the dashboard (single instrument, 2026-07-06) -->

  <div style="background:linear-gradient(135deg,${C.panel},${C.panel});border:2px solid ${C.gold};border-radius:13px;padding:20px 22px;margin-bottom:20px">
    <div style="font-size:17px;font-weight:800;color:${C.gold};margin-bottom:7px;letter-spacing:.01em;line-height:1.25">
      Week 1: Repair the Gut. Restore the Brain.
    </div>
    <div style="font-size:12.5px;color:${C.muted};line-height:1.75">
      Most cognitive issues start in the gut. This week we calm inflammation, rebuild the lining, and restore the gut–brain axis so your neurotransmitters can do their job.
    </div>
  </div>


  <div class="card">
    ${pillarHeader('M4', 'MOTIVATE — Foundation', C.info, 'Why are you here? Lock in your reason before anything else.')}
    <div class="w1-active">
      <div class="w1-active-label">This week</div>
      <div style="font-size:12px;color:${C.muted};padding:6px 0">Attend (or watch the recording of) this week's Protégé Zoom, then <strong>tick it on the dashboard</strong>. Next week opens Monday on its own.</div>
    </div>
    <div style="margin-top:6px;margin-bottom:14px">
      <div style="font-size:12.5px;font-weight:700;color:${C.ink};margin-bottom:8px">What is driving you?</div>
      ${motivationOptions.map((opt, i) => `
        <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;
          background:${W.motivation === String(i) ? 'color-mix(in srgb, #4b3fb0 10%, transparent)' /* darkened from #6B5ED4/rgba(107,94,212) for AA contrast on white */ : C.panel2};
          border:1.5px solid ${W.motivation === String(i) ? C.info : C.line};
          border-radius:8px;cursor:pointer;margin-bottom:7px"
          onclick="portalFieldRender('motivation','${i}')">
          <div style="width:16px;height:16px;border-radius:50%;
            border:2px solid ${W.motivation === String(i) ? C.info : C.line};
            background:${W.motivation === String(i) ? C.info : 'transparent'};flex-shrink:0"></div>
          <span style="font-size:12.5px;color:${C.ink};font-weight:500">${esc(opt)}</span>
        </div>`).join('')}
    </div>
    ${w1DimWrap(2, `<label for="w1-personal-why">${esc(W1.whyLabel)}</label>
    <textarea id="w1-personal-why" style="min-height:70px" placeholder="Write it here — you will read this aloud on graduation day..."
      oninput="portalField('personalWhy',this.value)">${esc(W.personalWhy)}</textarea>`)}
    ${w1DimWrap(3, `<label for="w1-accountability">Who are you doing this for? (you'll read your "why" aloud to them on graduation day)</label>
    <input id="w1-accountability" placeholder="${esc(W1.accountabilityPlaceholder)}" value="${esc(W.accountabilityTarget)}"
      oninput="portalField('accountabilityTarget',this.value)">
    <div style="font-size:11.5px;color:${C.muted};margin:6px 0 0">If no one is on the other end of this, you won't do it. Pick a person — see their face.</div>`)}
    ${w1DimWrap(4, `<label for="w1-identity-stmt">${esc(W1.identityLabel)}</label>
    <input id="w1-identity-stmt" placeholder="${esc(W1.identityPlaceholder)}" value="${esc(W.identityStatement)}"
      oninput="portalField('identityStatement',this.value)">`)}
  </div>

  <div class="card">
    ${pillarHeader('M1', 'MITIGATE — Week 1 Deep Focus', C.gold, 'Review your assessment results. Gut first — what you remove matters more than what you add.')}
    <div class="w1-active">
      <div class="w1-active-label">This week</div>
      <div style="font-size:12px;color:${C.muted};padding:6px 0">Log your gut protocol and your eating window on the <strong>dashboard tape</strong> — one tap per day, it feeds your MindSpan Score directly.</div>
    </div>
    <div style="font-size:12px;font-weight:600;color:${C.gold};margin-bottom:12px;font-style:italic">
      Your MindSpan assessment was completed during intake. Review your scores on the dashboard.
    </div>
    <button class="btn" style="margin-bottom:16px" onclick="portalAction('goTo','audit-review')">View Full Assessment →</button>
    ${shopStackButton()}
    <div>
      <div class="card-title">My Top 3 Priority Factors</div>
      ${(() => {
        const intakeOk = typeof localStorage !== 'undefined' && !!localStorage.getItem('intake-complete-v1');
        if (!intakeOk) return `<div style="font-size:12px;color:${C.muted};font-style:italic;padding:8px 0">Complete your assessment to see your top 3 priorities.</div>`;
        const auditScores = loadAuditScores();
        const top3 = auditScores ? selectTop3(auditScores) : [];
        const PRIORITY_TIER_IDS = ['leaky-gut', 'gut-microbiome', 'weight-body-fat', 'hormone-balance'];
        return [0, 1, 2].map(i => {
          const fromAudit = top3[i];
          const isPriority = fromAudit ? PRIORITY_TIER_IDS.includes(
            AUDIT_CATEGORIES.find(c => c.label === fromAudit.label)?.id ?? ''
          ) : false;
          const auditPrefill = fromAudit ? `${fromAudit.label}` : '';
          const displayVal = W.priorities[i] || auditPrefill || '—';
          const label = ['Highest score — fastest results', 'Second priority', 'Third priority'][i];
          return `<div style="margin-bottom:10px;padding:10px 12px;background:${C.goldTint};border:1.5px solid ${C.line};border-radius:8px">
            <div style="font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.ink};margin-bottom:3px">${i + 1}. ${label}${isPriority ? ` <span style="font-size:9.5px;background:${C.warn}22;color:${C.warn};border-radius:4px;padding:2px 6px;font-weight:700">⭐ Priority</span>` : ''}</div>
            <div style="font-size:14px;font-weight:700;color:${C.ink}">${esc(displayVal)}</div>
          </div>`;
        }).join('');
      })()}
    </div>
    ${w1DimWrap(2, `<div class="card-title" style="margin-top:12px">My Specific Commitments</div>
    ${[0, 1, 2].map(i => `
      <div style="margin-bottom:9px">
        <label for="w1-commitment-${i}">Priority ${i + 1} — this week I will</label>
        <input id="w1-commitment-${i}" value="${esc(W.commitments[i] ?? '')}" placeholder="Be specific — what, when, how..."
          oninput="portalField('commitments.${i}',this.value)">
      </div>`).join('')}`)}
  </div>

  <div class="card">
    ${pillarHeader('M2', 'MUSCLE — Establish Your Baseline', C.crit, 'Record where you are starting.')}
    <div class="w1-active">
      <div class="w1-active-label">This week</div>
      <div style="font-size:12px;color:${C.muted};padding:6px 0">Log each strength session on the <strong>dashboard tape</strong> (2 this week, 3 from Week 2). Form: the Logbook's compound lifts. New to lifting? Start with countertop push-ups 3×10 + supported air squats 3×10.</div>
    </div>
    <div class="card-title">Body Composition — Week 1 Baseline</div>
    ${(() => {
      // Pre-fill weight from basics-v1 (captured in Stage 1 intake)
      let basicsWeight = '';
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('basics-v1') : null;
        if (raw) {
          const basics = JSON.parse(raw) as { weight?: string | number };
          if (basics.weight !== undefined && String(basics.weight).trim()) basicsWeight = String(basics.weight);
        }
      } catch { /* ignore */ }
      const fields: [string, string, string][] = [
        ['weight', 'Body weight (lbs)', basicsWeight],
        ['waist', 'Waist at navel (in)', ''],
        ['energy', 'Morning energy (1–10)', ''],
        ['mood', 'Mood rating (1–10)', ''],
      ];
      return `<div class="g2" style="margin-bottom:16px">
      ${fields.map(([k, l, prefill]) => {
        const val = W.bodyBaseline[k as keyof typeof W.bodyBaseline] || prefill;
        const hint = prefill && !W.bodyBaseline[k as keyof typeof W.bodyBaseline]
          ? `<div style="font-size:10px;color:${C.muted};font-style:italic;margin-top:3px">from intake answers</div>` : '';
        return `<div>
          <label for="bodyBaseline-${k}">${esc(l)}</label>
          <input id="bodyBaseline-${k}" value="${esc(val)}" placeholder="Record now..."
            oninput="portalField('bodyBaseline.${k}',this.value)">${hint}
        </div>`;
      }).join('')}
    </div>`;
    })()}
    <label for="w1-protein-target">Ideal body weight (lbs)</label>
    <div style="font-size:11px;color:${C.muted};margin:0 0 6px;line-height:1.5">Your daily protein target = <strong>1 gram per pound of ideal body weight</strong> (e.g. 200 lb ideal = 200 g/day).</div>
    <input id="w1-protein-target" type="number" placeholder="e.g. 185" value="${esc(W.protein)}"
      oninput="portalField('protein',this.value);(function(v){var n=Number(v);var r=document.getElementById('w1-protein-result');var g=document.getElementById('w1-protein-grams');if(r)r.style.display=n>0?'flex':'none';if(g)g.textContent=(n>0?Math.round(n):0)+'g';})(this.value)">
    <div id="w1-protein-result" style="margin-top:10px;background:${C.goldTint};border:1.5px solid ${C.line};border-radius:9px;padding:12px;align-items:center;justify-content:center;gap:10px;display:${Number(W.protein) > 0 ? 'flex' : 'none'}">
      <div id="w1-protein-grams" style="font-size:28px;font-weight:700;color:${C.gold}">${Math.round(Number(W.protein))}g</div>
      <div style="font-size:10px;color:${C.muted}">protein per day target</div>
    </div>
  </div>

  <div class="card" style="border-left:4px solid ${C.crit}">
    <div class="card-title" style="color:${C.crit}">M2 — MUSCLE: Week 1 Workout Log — Baseline</div>
    <div style="background:var(--mc-crit-tint);border:1px solid color-mix(in srgb, var(--mc-crit) 30%, transparent);border-radius:9px;padding:12px 14px;margin-bottom:14px">
      <div style="font-size:10px;font-weight:700;color:${C.crit};letter-spacing:.07em;margin-bottom:5px">⭐ THIS WEEK</div>
      <div style="font-size:12.5px;color:${C.muted};line-height:1.6">
        Record where you start. No judgment — just honest numbers. These become your comparison point for Week 4.
      </div>
    </div>

    ${workoutLog(W, 1)}

    <div style="margin-top:14px">
      <label for="w1-other-workout">Any other workout activity completed this week you'd like to document?</label>
      <textarea id="w1-other-workout" style="min-height:60px" placeholder="Walks, yard work, bike rides, sports — anything that got you moving..."
        oninput="portalField('weekReflections.w1_other_workout',this.value)">${esc(W.weekReflections['w1_other_workout'] ?? '')}</textarea>
    </div>
  </div>

  <!-- Circadian Anchor card removed 2026-07-06 (TJ): fasted walk lives on the Mission Control tape -->

  <div class="card" style="border-color:${C.info}55;background:var(--mc-info-tint)">
    <div class="card-title" style="color:${C.info}">How to Box Breathe (~2 minutes daily)</div>
    <ol style="margin:10px 0 12px;padding-left:20px;display:flex;flex-direction:column;gap:7px">
      <li style="font-size:12.5px;color:${C.ink};line-height:1.5"><strong>Inhale</strong> through your nose for 4 seconds.</li>
      <li style="font-size:12.5px;color:${C.ink};line-height:1.5"><strong>Hold</strong> at the top for 4 seconds.</li>
      <li style="font-size:12.5px;color:${C.ink};line-height:1.5"><strong>Exhale</strong> through your mouth for 4 seconds.</li>
      <li style="font-size:12.5px;color:${C.ink};line-height:1.5"><strong>Hold</strong> at the bottom for 4 seconds.</li>
      <li style="font-size:12.5px;color:${C.ink};line-height:1.5">Repeat for 5–10 cycles.</li>
    </ol>
    <div style="font-size:12px;color:${C.info};line-height:1.65;border-top:1px solid var(--mc-info-line);padding-top:10px">
      Box breathing calms the autonomic nervous system, lowers cortisol, and primes focus for the day. Used by Navy SEALs and elite performers.
    </div>
  </div>

  ${morningTracker(W, 1)}

  ${renderWeekCogTraining(W, 1)}

  <div style="margin-top:16px">
    <!-- fastingDailyTracker removed 2026-07-06: eating window logs on the Mission Control tape -->
  </div>

  ${renderWeekNutritionSection(W, 1)}`;
}

// Audit category id → factor.name in factors.ts. Used to carry the audit
// top 3 forward into Week 2's MITIGATE picker. Categories without a direct
// factor in the catalog stay blank — user picks manually.
export const AUDIT_ID_TO_FACTOR_NAME: Record<string, string> = {
  // Complete map (TJ 2026-07-07; extended 2026-07-13 for the 20-question
  // assessment): every audit category auto-fills the Mitigate pickers — the
  // member's top 3 are fixed for Month 1, no manual selection.
  'gut-microbiome': 'Gut microbiome health',
  'sleep': 'Sleep quality & duration',
  'weight-body-fat': 'Excess body fat',
  'nutrition': 'Poor nutrition quality',
  'cognitive': 'Cognitive disengagement',
  'alcohol': 'Alcohol consumption',
  'already-diagnosed': 'Cognitive disengagement',
  'environment': 'Sunlight & vitamin D',
  'erectile-dysfunction': 'Hormones & the canaries',
  'hormone-balance': 'Hormones & the canaries',
  // 20-question additions (nearest factor in the catalog):
  // Combined item (TJ 2026-07-14): maps to the dental factor — it's the
  // actionable Mitigate protocol of the three (hearing/vision are referrals).
  'hearing-vision-dental': 'Poor dental health & oral microbiome',
  'mood': 'Mental health & mental wellness',
  'social-connection': 'Social isolation & lack of purpose',
  'mental-challenge': 'Cognitive disengagement',
  'movement-strength': 'Physical inactivity & injuries',
  'pain-injury': 'Injury history & joint health',
  'blood-pressure': 'Excess body fat',
  'blood-sugar': 'Excess body fat',
  'ldl-cholesterol': 'Excess body fat',
  'purpose-accountability': 'Social isolation & lack of purpose',
  // 'smoking-nicotine' has no factor in the catalog yet — picker stays blank
  // for that one (user picks manually) until a smoking factor is added.
};

function auditTop3WithIds(): Array<{ id: string; rawScore: number }> {
  const scores = loadAuditScores();
  if (!scores) return [];

  // Honor the same override rule as selectTop3 (locked 2026-06-01):
  // already-diagnosed >= 3 → forced #1, remaining 2 picked from others.
  const diagId = 'already-diagnosed';
  const diagScore = scores[diagId] ?? 0;
  const ranked = AUDIT_CATEGORIES
    .map(cat => ({ id: cat.id, raw: scores[cat.id] ?? 0, bonus: AUDIT_BONUS_BY_ID[cat.id] ?? 0 }))
    .map(x => ({ ...x, total: x.raw + x.bonus }));

  if (diagScore >= 3) {
    const diag = ranked.find(x => x.id === diagId);
    if (diag) {
      const others = ranked
        .filter(x => x.id !== diagId && x.raw > 0)
        .sort((a, b) => b.total - a.total || b.bonus - a.bonus || a.id.localeCompare(b.id))
        .slice(0, 2);
      return [diag, ...others].map(x => ({ id: x.id, rawScore: x.raw }));
    }
  }

  return ranked
    .filter(x => x.raw > 0)
    .sort((a, b) => b.total - a.total || b.bonus - a.bonus || a.id.localeCompare(b.id))
    .slice(0, 3)
    .map(x => ({ id: x.id, rawScore: x.raw }));
}

function renderW2(W: Workbook): string {
  const wRef = W.weekReflections;
  const g = (k: string) => esc(wRef[k] ?? '');
  const top3 = auditTop3WithIds();
  const proteinTargetFallback = Number(W.protein) > 0 ? `${Math.round(Number(W.protein))}g/day` : '';

  const pillarActionBox = (color: string, content: string) =>
    `<div style="background:${color}0F;border:1px solid ${color}33;border-radius:9px;padding:12px 14px">
      <div style="font-size:10px;font-weight:700;color:${color};letter-spacing:.07em;margin-bottom:5px">▶ ACTION THIS WEEK</div>
      <div style="font-size:12px;color:${C.ink};line-height:1.6">${content}</div>
    </div>`;

  return `${weekBanner(2)}

  <!-- vitals entry lives on the dashboard (single instrument, 2026-07-06) -->

  <div class="card" style="background:var(--mc-crit-tint);border:1px solid color-mix(in srgb, var(--mc-crit) 30%, transparent)">
    <div style="font-size:14px;font-weight:700;color:${C.crit};margin-bottom:6px">All 4 Pillars Continue — Week 2</div>
    <div style="font-size:12.5px;color:${C.muted};line-height:1.7">
      Your baseline is set. This week everything moves from measurement to action.
      Deep focus this week is <strong>Muscle</strong> — your movement protocol and protein target.
      All four pillars get check-ins and action items below.
    </div>
  </div>

  <!-- MOTIVATE W2 -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M4 — MOTIVATE: Week 2 Check-In</div>
    <div style="margin-bottom:12px">
      ${(() => { const c = carryForward(wRef['w2_why'], W.personalWhy); return `
      <label for="w2-my-why">My WHY (from Week 1) — read it out loud right now${c.hint}</label>
      <textarea id="w2-my-why" style="min-height:52px;background:${C.panel2};border-color:var(--mc-gold-line);font-size:13px;font-style:italic"
        placeholder="Your Week 1 why carries over here automatically — edit it if it has evolved."
        oninput="portalField('weekReflections.w2_why',this.value)">${esc(c.value)}</textarea>`; })()}
    </div>
    <div class="g2" style="margin-bottom:12px">
      <div>
        <label for="w2-identity-check">Did my Week 1 identity statement feel true?</label>
        <textarea id="w2-identity-check" style="min-height:52px" placeholder="Honest reflection..."
          oninput="portalField('weekReflections.w2_identity_check',this.value)">${g('w2_identity_check')}</textarea>
      </div>
      <div>
        ${(() => { const c = carryForward(wRef['w2_acct'], W.accountabilityTarget); return `
        <label for="w2-acct">Who is my accountability partner in this program?${c.hint}</label>
        <input id="w2-acct" placeholder="Name and check-in method..."
          value="${esc(c.value)}" oninput="portalField('weekReflections.w2_acct',this.value)">`; })()}
        <div style="margin-top:6px">
          <label for="w2-acct-freq">We agreed to check in every</label>
          <input id="w2-acct-freq" placeholder="e.g. Sunday evening by text..."
            value="${g('w2_acct_freq')}" oninput="portalField('weekReflections.w2_acct_freq',this.value)">
        </div>
      </div>
    </div>
    ${pillarActionBox(C.info, 'Send your WHY statement to your accountability partner by Wednesday. No explanation needed — just send it. Let someone outside your own head know what you are doing and why.')}
  </div>

  <!-- MITIGATE W2 -->
  <div class="card" style="border-left:4px solid ${C.gold}">
    <div class="card-title" style="color:${C.gold}">M1 — MITIGATE: Top 3 Factor Actions</div>
    <div style="font-size:12.5px;color:${C.muted};margin-bottom:12px;line-height:1.6">
      You identified your top 3 highest-scoring risk factors in Week 1.
      This week (Week 2): execute one immediate action for each factor, then assess it at the end of Week 2.
    </div>
    ${[1, 2, 3].map(n => {
      const userSetName = g(`w2_factor${n}_name`);
      const userSetScore = g(`w2_factor${n}_score`);
      const auditItem = top3[n - 1];
      const fallbackName = auditItem ? (AUDIT_ID_TO_FACTOR_NAME[auditItem.id] ?? '') : '';
      const fallbackScore = auditItem ? String(auditItem.rawScore) : '';
      const selectedName = userSetName || fallbackName;
      const displayScore = userSetScore || fallbackScore;
      const prefilled = !userSetName && !!fallbackName;
      const prefillTag = prefilled ? ` <span style="font-size:10px;color:${C.muted};font-style:italic;font-weight:600">(auto-filled from assessment)</span>` : '';
      return `
    <div style="background:${C.goldTint};border:1px solid ${C.line};border-radius:9px;padding:14px;margin-bottom:10px">
      <div style="font-size:10px;font-weight:700;color:${C.gold};letter-spacing:.06em;margin-bottom:7px">PRIORITY FACTOR ${n}</div>
      <div class="g2">
        <div>
          <label for="w2-f${n}-name">Factor name (from your Week 1 assessment)${prefillTag}</label>
          ${factorNameSelect(selectedName, `weekReflections.w2_factor${n}_name`)}
        </div>
        <div>
          <label for="w2-f${n}-score">Week 1 score (0–5) you gave it</label>
          <input id="w2-f${n}-score" type="number" min="0" max="5" placeholder="0–5"
            value="${esc(displayScore)}"
            oninput="portalField('weekReflections.w2_factor${n}_score',this.value)">
        </div>
      </div>
      ${priorityActionReminder(W, selectedName)}
      <div style="margin-top:8px">
        <label for="w2-f${n}-action">Immediate action I took in Week 2 for this factor</label>
        <textarea id="w2-f${n}-action" style="min-height:48px" placeholder="What did you actually do?"
          oninput="portalField('weekReflections.w2_factor${n}_action',this.value)">${g(`w2_factor${n}_action`)}</textarea>
      </div>
      <div style="margin-top:8px">
        <label for="w2-f${n}-result">End of Week 2 — did this action move the needle? How?</label>
        <input id="w2-f${n}-result" placeholder="Honest assessment..."
          value="${g(`w2_factor${n}_result`)}"
          oninput="portalField('weekReflections.w2_factor${n}_result',this.value)">
      </div>
    </div>`;
    }).join('')}
    ${pillarActionBox(C.gold, 'One immediate action per factor. No perfect plans. Just one small move on each of your top 3. Progress compounds — even a 4/10 is better than an 8/10 by week 4.')}
  </div>

  <!-- MUSCLE W2 DEEP FOCUS -->
  <div class="card" style="border-left:4px solid ${C.crit}">
    <div class="card-title" style="color:${C.crit}">M2 — MUSCLE: Week 2 Deep Focus — Movement & Protein</div>
    <div style="background:var(--mc-crit-tint);border:1px solid color-mix(in srgb, var(--mc-crit) 30%, transparent);border-radius:9px;padding:12px 14px;margin-bottom:14px">
      <div style="font-size:10px;font-weight:700;color:${C.crit};letter-spacing:.07em;margin-bottom:5px">⭐ THIS WEEK'S DEEP FOCUS</div>
      <div style="font-size:12.5px;color:${C.muted};line-height:1.6">
        <strong>The lift goes in.</strong> 3 sessions this week, A / B / A, from the Logbook.
        No gym? The KOT beginner playlist (Ben Patrick / Knees Over Toes Guy) is your gym-free foundation.
        Protein target must be hit at least 5 out of 7 days.
        Eating window: still 9 AM to 6 PM, with your first bite after your morning training or walk.
      </div>
    </div>

    ${workoutLog(W, 2)}

    <div style="margin-top:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">PROTEIN & EATING WINDOW COMPLIANCE</div>
      <div class="g2">
        <div>
          <label for="w2-protein-target">My protein target (from Week 1 calculator)${!wRef['w2_protein_target'] && proteinTargetFallback ? ` <span style="font-size:10px;color:${C.muted};font-style:italic;font-weight:600">(from Week 1)</span>` : ''}</label>
          <input id="w2-protein-target" placeholder="e.g. 165g/day" value="${esc(wRef['w2_protein_target'] ?? proteinTargetFallback)}"
            oninput="portalField('weekReflections.w2_protein_target',this.value)">
        </div>
        <div>
          <label for="w2-protein-days">Days I hit protein target (out of 7)</label>
          <input id="w2-protein-days" type="number" min="0" max="7" placeholder="0–7"
            value="${g('w2_protein_days')}"
            oninput="portalField('weekReflections.w2_protein_days',this.value)">
        </div>
        <div>
          <label for="w2-fasting-days">Days I held the 9–6 eating window (out of 7)</label>
          <input id="w2-fasting-days" type="number" min="0" max="7" placeholder="0–7"
            value="${g('w2_fasting_days')}"
            oninput="portalField('weekReflections.w2_fasting_days',this.value)">
        </div>
        <div>
          <label for="w2-nutr-win">Biggest nutrition win this week</label>
          <input id="w2-nutr-win" placeholder="What worked?"
            value="${g('w2_nutr_win')}" oninput="portalField('weekReflections.w2_nutr_win',this.value)">
        </div>
      </div>
    </div>

    <div style="margin-top:16px">
      <!-- fastingDailyTracker removed 2026-07-06: eating window logs on the Mission Control tape -->
    </div>

    ${pillarActionBox(C.crit, `3 strength sessions. Hit protein 5 of 7 days. Hold your 9–6 window 5 of 7.
      These three numbers are the only scorecard that matters this week.
      <a class="res-pill" href="https://www.youtube.com/c/TheKneesovertoesguy"
        target="_blank" style="margin-left:8px">KOT Playlist ↗</a>`)}
  </div>

  <!-- MIND W2 -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M3 — MIND: Week 2 Cognitive Check-In</div>
    <div class="g3" style="margin-bottom:14px">
      ${[['focus', 'Focus'], ['memory', 'Memory'], ['mood', 'Mood']].map(([k, l]) => `
        <div>
          <label for="w2-cog-${k}">W2 ${l} (1–10)</label>
          <input id="w2-cog-${k}" type="number" min="1" max="10" placeholder="1–10"
            value="${esc(W.cogRatings[`w2_${k}`] ?? '')}"
            oninput="portalField('cogRatings.w2_${k}',this.value)">
          <div style="font-size:9px;color:${C.muted};margin-top:3px">W1 baseline: ${esc(W.cogRatings[`w1_${k}`] ?? '—')}</div>
        </div>`).join('')}
    </div>

    <div style="margin-bottom:12px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">WEEK 2 SUPPLEMENT COMPLIANCE</div>
      ${['Gut protocol'].map((name, i) => {
        const key = `w2s${i}`;
        const resp = W.supplements[key]?.response ?? '';
        return `<div style="display:flex;justify-content:space-between;align-items:center;
          padding:9px 0;border-bottom:1px solid ${C.line}">
          <div style="font-size:12px;color:${C.ink}">${esc(name)}</div>
          <div style="display:flex;gap:5px">
            ${(['Yes', 'No'] as const).map(v => `
              <button class="btn xs"
                style="background:${resp === v ? (v === 'Yes' ? C.goodBright : C.line) : C.panel2};
                  color:${resp === v ? C.panel2 : C.muted};
                  border-color:${resp === v ? (v === 'Yes' ? C.goodBright : C.muted) : C.line}"
                onclick="portalAction('setSupp','${key}','${v}')">${v}</button>`).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>

    <div>
      <label for="w2-mind-obs">Am I noticing anything different? Sleep, energy, digestion, focus — anything?</label>
      <textarea id="w2-mind-obs" style="min-height:58px" placeholder="Honest early observations only. No judgment."
        oninput="portalField('weekReflections.w2_mind_obs',this.value)">${g('w2_mind_obs')}</textarea>
    </div>

    ${pillarActionBox(C.info, `<strong>Your gut protocol continues every day</strong> — it anchors Month 1.
      Score your cognitive triad (focus / memory / mood) on Sunday.
      Read at least 10 pages of <em>Begin with the End in Mind</em> each day — check off each day in the Cognitive Training section below.`)}
  </div>

  ${renderWeekCogTraining(W, 2)}

  ${morningTracker(W, 2)}

  <div class="card">
    <div class="card-title">Week 2 Reflection — All 4 Pillars</div>
    ${[['w2_motivate_ref', 'MOTIVATE: Did sharing your WHY make it feel more real?'],
       ['w2_mitigate_ref', 'MITIGATE: Which factor action was hardest to start?'],
       ['w2_muscle_ref', 'MUSCLE: How did your body feel after your first full week of lifting?'],
       ['w2_mind_ref', 'MIND: Any early signals from supplements or sleep quality change?']
    ].map(([k, l]) => `
      <div style="margin-bottom:12px">
        <label for="ref-${k}">${l}</label>
        <textarea id="ref-${k}" oninput="portalField('weekReflections.${k}',this.value)">${g(k)}</textarea>
      </div>`).join('')}
  </div>

  ${renderWeekNutritionSection(W, 2)}`;
}

// ── Week 3 — Hormones and the Canaries ────────────────────────────────────────
// Two tracks, equal weight: the ED canary (men) and the perimenopause canary
// (women). Shown by UserProfile.sex; unknown shows both, which is what the
// printed Logbook does. All state lives in W.weekReflections, so it persists
// and syncs through the existing portalField → saveWorkbook path.

const CONSULT_TESTOSTERONE = 'https://my4mlife.com/consult?lane=testosterone-ed';
const CONSULT_MENOPAUSE = 'https://my4mlife.com/consult?lane=menopause-hrt';

/** Ten honesty markers, 0–10 each. Keys are `${prefix}_m1` … `${prefix}_m10`. */
const MENS_MARKERS: string[] = [
  'Morning erections (0 = absent, 10 = present most mornings)',
  'Libido compared to 5 years ago (5 = the same)',
  'Erection quality during intimacy',
  'Recovery after exertion (0 = days to feel normal, 10 = next day)',
  'Energy at 3 PM',
  'Mood stability (0 = flat or reactive, 10 = grounded)',
  'Muscle response to lifting',
  'Midsection — visceral creep (0 = significant new fat, 10 = unchanged or leaner)',
  'Sleep quality',
  'Cognitive sharpness compared to 5 years ago (5 = the same)',
];

const WOMENS_MARKERS: string[] = [
  'Sleep continuity — waking at 2 or 3 AM (0 = most nights, 10 = sleep through)',
  'Hot flashes or night sweats (0 = daily and disruptive, 10 = none)',
  'Cycle change — length, flow, PMS (0 = markedly changed, 10 = unchanged). Past your last period, rate how settled things are. No cycle to read? Score it 5.',
  'Mood — fuse length and flatness (0 = short fuse, anxious in the body; 10 = grounded)',
  'Brain fog — word-finding and recall compared to 5 years ago (5 = the same)',
  'Libido and comfort with intimacy compared to 5 years ago (5 = the same)',
  'Joint aches, skin, hair, urinary or genitourinary change (0 = several new, 10 = none)',
  'Where the weight sits — midsection shift (0 = significant new midsection fat, 10 = unchanged or leaner)',
  'Energy at 3 PM',
  'Muscle and strength response to training (0 = absent, 10 = visible response within weeks)',
];

const MENS_LABS: [string, string][] = [
  ['total_t', 'Total testosterone (ng/dL)'],
  ['free_t', 'Free testosterone'],
  ['shbg', 'SHBG'],
  ['e2', 'Estradiol (E2)'],
  ['dheas', 'DHEA-S'],
  ['bp', 'Resting blood pressure'],
  ['lipids', 'Lipid panel — LDL / HDL / triglycerides'],
  ['a1c', 'Fasting insulin / HbA1c / hs-CRP'],
];

const WOMENS_LABS: [string, string][] = [
  ['e2', 'Estradiol (E2)'],
  ['progesterone', 'Progesterone'],
  ['fsh', 'FSH'],
  ['total_t', 'Total testosterone'],
  ['free_t', 'Free testosterone'],
  ['shbg', 'SHBG'],
  ['tsh', 'TSH'],
  ['cortisol', 'AM cortisol'],
  ['dheas', 'DHEA-S'],
  ['bp', 'Resting blood pressure'],
  ['lipids', 'Lipid panel — LDL / HDL / triglycerides'],
  ['a1c', 'Fasting glucose / HbA1c / hs-CRP'],
];

function markerRows(W: Workbook, prefix: string, labels: string[]): string {
  const wRef = W.weekReflections;
  return labels.map((label, i) => {
    const key = `${prefix}_m${i + 1}`;
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;
      padding:9px 0;border-bottom:1px solid ${C.line}">
      <label for="${key}" style="font-size:12px;color:${C.ink};margin:0;flex:1">${i + 1}. ${label}</label>
      <input id="${key}" type="number" min="0" max="10" placeholder="0–10" style="width:82px;flex:none"
        value="${esc(wRef[key] ?? '')}"
        oninput="portalField('weekReflections.${key}',this.value)">
    </div>`;
  }).join('');
}

function markerTotal(W: Workbook, prefix: string): number {
  let t = 0;
  for (let i = 1; i <= 10; i++) {
    const v = Number(W.weekReflections[`${prefix}_m${i}`]);
    if (Number.isFinite(v)) t += v;
  }
  return t;
}

function labRows(W: Workbook, prefix: string, labs: [string, string][]): string {
  const wRef = W.weekReflections;
  return labs.map(([k, label]) => {
    const key = `${prefix}_lab_${k}`;
    return `<div>
      <label for="${key}">${label}</label>
      <input id="${key}" placeholder="Value + date — or leave blank if never drawn"
        value="${esc(wRef[key] ?? '')}"
        oninput="portalField('weekReflections.${key}',this.value)">
    </div>`;
  }).join('');
}

function decisionBox(W: Workbook, prefix: string, consultHref: string, laneLabel: string): string {
  const key = `${prefix}_decision`;
  const cur = W.weekReflections[key] ?? '';
  const opt = (value: string, label: string) => `<div
    style="display:flex;align-items:center;gap:10px;padding:10px 14px;
      background:${cur === value ? C.goldTint : C.panel2};
      border:1.5px solid ${cur === value ? C.gold : C.line};
      border-radius:8px;cursor:pointer;margin-bottom:7px"
    onclick="portalFieldRender('weekReflections.${key}','${value}')">
    <div style="width:16px;height:16px;border-radius:50%;flex-shrink:0;
      border:2px solid ${cur === value ? C.gold : C.line};
      background:${cur === value ? C.gold : 'transparent'}"></div>
    <span style="font-size:12.5px;color:${C.ink};font-weight:500">${label}</span>
  </div>`;
  return `<div style="margin-top:14px">
    <div class="card-title" style="font-size:10px;margin-bottom:8px">THE ONE DECISION THIS WEEK</div>
    <div style="font-size:12px;color:${C.muted};line-height:1.6;margin-bottom:10px">
      This is a decision week, not a new-protocol week. Everything from Weeks 1 and 2 stays exactly as it is.
    </div>
    ${opt('consult', `Start with a free care coordinator call — ${esc(laneLabel)}`)}
    ${opt('otc', 'Stay on the OTC foundation and reassess in 90 days with this same page')}
    <a class="res-pill" href="${consultHref}" target="_blank" rel="noopener"
      style="margin-top:4px;display:inline-block">Start with a free care coordinator call — ${esc(laneLabel)} ↗</a>
    <div style="margin-top:10px">
      <label for="${prefix}_decision_note">Date booked, or reassessment date 90 days out</label>
      <input id="${prefix}_decision_note" placeholder="Put a date on it — a decision without a date is a wish."
        value="${esc(W.weekReflections[`${prefix}_decision_note`] ?? '')}"
        oninput="portalField('weekReflections.${prefix}_decision_note',this.value)">
    </div>
  </div>`;
}

function canaryTrack(
  W: Workbook,
  opts: {
    prefix: string; title: string; intro: string; markers: string[];
    labs: [string, string][]; labNote: string; consultHref: string; laneLabel: string;
  },
): string {
  const total = markerTotal(W, opts.prefix);
  return `
  <div class="card" style="border-left:4px solid ${C.gold}">
    <div class="card-title" style="color:${C.gold}">${opts.title}</div>
    <div style="font-size:12.5px;color:${C.ink};line-height:1.7;margin-bottom:14px">${opts.intro}</div>

    <div class="card-title" style="font-size:10px;margin-bottom:8px">TEN MARKERS — RATE EACH 0 TO 10</div>
    <div style="font-size:12px;color:${C.muted};margin-bottom:10px;line-height:1.6">
      If the honest number embarrasses you, that is the number to write. Nobody else reads this page.
    </div>
    ${markerRows(W, opts.prefix, opts.markers)}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;
      padding:10px 14px;background:${C.goldTint};border:1px solid ${C.line};border-radius:8px">
      <span style="font-size:12px;color:${C.ink};font-weight:600">Total honest score</span>
      <span style="font-size:18px;font-weight:800;color:${C.gold}">${total} / 100</span>
    </div>
    <div style="font-size:11.5px;color:${C.muted};margin-top:8px;line-height:1.6">
      Below 60 is not a verdict. It is information — several of these systems are talking and nobody has been listening to them as one signal.
    </div>

    <div style="margin-top:18px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">YOUR LAB LANE — WHAT YOU HAVE, AND WHAT IS MISSING</div>
      <div style="font-size:12px;color:${C.muted};margin-bottom:10px;line-height:1.6">${opts.labNote}</div>
      <div class="g2">${labRows(W, opts.prefix, opts.labs)}</div>
    </div>

    ${decisionBox(W, opts.prefix, opts.consultHref, opts.laneLabel)}
  </div>`;
}

function renderW3Hormones(W: Workbook, sex?: Sex | null): string {
  const w = who(sex);
  const intro = `
  <div class="card" style="background:var(--mc-gold-tint);border:1px solid var(--mc-gold-line)">
    <div style="font-size:14px;font-weight:700;color:${C.gold};margin-bottom:6px">Week 3 — Hormones and the Canaries</div>
    <div style="font-size:12.5px;color:${C.ink};line-height:1.7">
      Two bodies, two alarms, the same four fires underneath: hormones, cardiovascular, cognitive, and quality of life.
      One alarm is loud and humiliating, so it eventually gets acted on. The other is quiet and easy to blame on a busy life
      instead of physiology, so it gets managed as stress for six years. Both birds are singing about the same gas in the same shaft.
      This week you find out what yours has been saying.
    </div>
  </div>`;

  const mens = canaryTrack(W, {
    prefix: 'w3_ed',
    title: 'THE ED CANARY — HORMONE + SEXUAL FUNCTION SELF-AUDIT',
    intro: `Erectile dysfunction is not a separate problem. It is the first visible warning across four systems at once.
      It shows up early for a mechanical reason: penile arteries are 1–2 millimetres wide, coronary arteries 3–4.
      Endothelial dysfunction — the same arterial dysfunction that later becomes a heart attack — shows up in the small
      arteries first, often three to five years before a stress test catches anything. That is the canary.
      The mine is the whole vascular and hormonal system, and the brain runs on the same plumbing.`,
    markers: MENS_MARKERS,
    labs: MENS_LABS,
    labNote: `Fill in what you have. Every line you leave blank — or write "never" into — is the gap.
      That list is what the consult starts from.`,
    consultHref: CONSULT_TESTOSTERONE,
    laneLabel: 'Testosterone & ED lane',
  });

  const womens = canaryTrack(W, {
    prefix: 'w3_peri',
    title: 'THE PERIMENOPAUSE CANARY — PERIMENOPAUSE + MENOPAUSE SELF-AUDIT',
    intro: `The first signal is a cluster, not a single event: sleep that stopped holding at two or three in the morning,
      a shorter fuse where enthusiasm used to be, word-finding lapses that frighten you more than you admit, and weight
      that relocates to the middle on the same food and the same training. Perimenopause often begins in the early forties
      while cycles are still perfectly regular, which is why <em>are your periods still coming?</em> misses it for years.
      Estrogen is not a reproductive hormone with effects elsewhere — it is a neurological hormone, dense in the hippocampus
      and prefrontal cortex, supporting cerebral blood flow through the same endothelial nitric-oxide pathway the other canary
      reports on. The fog is not imagined. It has a mechanism.`,
    markers: WOMENS_MARKERS,
    labs: WOMENS_LABS,
    labNote: `One number in isolation tells you nothing here — estradiol swings erratically through the transition,
      and that is the point, not the exception. Fill in what you have; every blank line is the gap the consult starts from.`,
    consultHref: CONSULT_MENOPAUSE,
    laneLabel: 'Menopause & HRT lane',
  });

  const pointer = w.showMensTrack && w.showWomensTrack
    ? `<div style="font-size:12px;color:${C.muted};margin:0 0 10px">Two tracks below. Run the one that is yours.</div>` : '';
  return `${intro}
  ${pointer}
  ${w.showMensTrack ? mens : ''}
  ${w.showWomensTrack ? womens : ''}`;
}

/** Sex-aware hormone note printed under the Month 1 supplement stack. */
function stackHormoneNote(sex?: Sex | null): string {
  const note = who(sex).stackHormoneNote;
  return note.split('\n\n').map(para => `<div style="margin-top:10px;font-size:11.5px;color:${C.muted};line-height:1.65">${para}</div>`).join('');
}


function renderW3(W: Workbook, sex?: Sex | null): string {
  const W3 = who(sex);
  const wRef = W.weekReflections;
  const g = (k: string) => esc(wRef[k] ?? '');
  const { supplements } = W;

  const pillarActionBox = (color: string, content: string) =>
    `<div style="background:${color}0F;border:1px solid ${color}33;border-radius:9px;padding:12px 14px">
      <div style="font-size:10px;font-weight:700;color:${color};letter-spacing:.07em;margin-bottom:5px">▶ ACTION THIS WEEK</div>
      <div style="font-size:12px;color:${C.ink};line-height:1.6">${content}</div>
    </div>`;

  return `${weekBanner(3)}

  ${proteinTargetLine(W)}

  ${renderW3Hormones(W, sex)}

  <!-- vitals entry lives on the dashboard (single instrument, 2026-07-06) -->

  <div class="card" style="background:var(--mc-info-tint);border:1px solid var(--mc-info-line)">
    <div style="font-size:14px;font-weight:700;color:${C.info};margin-bottom:6px">All 4 Pillars — Mid-Month Deep Work</div>
    <div style="font-size:12.5px;color:${C.ink};line-height:1.7">
      Two weeks in. This is where it gets real. Your self-audit is above. This is a decision week, not a new-protocol week.
      Every other pillar gets a mid-month check-in below.
    </div>
  </div>

  <!-- MOTIVATE W3 -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M4 — MOTIVATE: Momentum & Obstacles</div>
    <div class="g2" style="margin-bottom:12px">
      <div>
        <label for="w3-big-win">My biggest win from the first 2 weeks</label>
        <textarea id="w3-big-win" style="min-height:52px" placeholder="Something that actually happened..."
          oninput="portalField('weekReflections.w3_big_win',this.value)">${g('w3_big_win')}</textarea>
      </div>
      <div>
        <label for="w3-obstacle">The hardest obstacle I ran into</label>
        <textarea id="w3-obstacle" style="min-height:52px" placeholder="Be specific — what exactly got in the way?"
          oninput="portalField('weekReflections.w3_obstacle',this.value)">${g('w3_obstacle')}</textarea>
      </div>
    </div>
    <div style="margin-bottom:12px">
      <label for="w3-recovery">What did I do when I missed a day or fell short? Did I get back on track?</label>
      <textarea id="w3-recovery" style="min-height:52px" placeholder="The recovery pattern matters more than perfection..."
        oninput="portalField('weekReflections.w3_recovery',this.value)">${g('w3_recovery')}</textarea>
    </div>
    <div style="margin-bottom:12px">
      <label for="w3-identity-evolve">${esc(W3.identityEvolveLabel)}</label>
      <textarea id="w3-identity-evolve" style="min-height:52px;font-size:13px;font-style:italic;border-color:var(--mc-gold-line)"
        placeholder="${esc(W3.identityEvolvePlaceholder)}"
        oninput="portalField('weekReflections.w3_identity_evolve',this.value)">${g('w3_identity_evolve')}</textarea>
    </div>
    ${pillarActionBox(C.info, 'Share your Week 3 identity sentence with your accountability partner. Tell someone what you are actually doing — not just that you are "eating better." Specifics only.')}
  </div>

  <!-- MITIGATE W3 -->
  <div class="card" style="border-left:4px solid ${C.gold}">
    <div class="card-title" style="color:${C.gold}">M1 — MITIGATE: Mid-Month Factor Progress</div>
    <div style="font-size:12.5px;color:${C.muted};margin-bottom:12px;line-height:1.6">
      Progress-check your top 3 factors from Week 1.
      Rescore each one based on what you have actually done. Then identify your next step.
    </div>
    ${[1, 2, 3].map(n => {
      const selectedName = g(`w3_factor${n}_name`) || g(`w2_factor${n}_name`);
      return `
    <div style="background:${C.goldTint};border:1px solid ${C.line};border-radius:9px;padding:14px;margin-bottom:10px">
      <div style="font-size:10px;font-weight:700;color:${C.gold};letter-spacing:.06em;margin-bottom:7px">FACTOR ${n} — MID-MONTH UPDATE</div>
      <div class="g2" style="margin-bottom:8px">
        <div>
          <label for="w3-f${n}-name">Factor name</label>
          ${factorNameSelect(selectedName, `weekReflections.w3_factor${n}_name`)}
        </div>
        <div>
          <label for="w3-f${n}-rescore">Re-score this factor (0–5)</label>
          <input id="w3-f${n}-rescore" type="number" min="0" max="5" placeholder="Better than Week 1?"
            value="${g(`w3_factor${n}_rescore`)}"
            oninput="portalField('weekReflections.w3_factor${n}_rescore',this.value)">
        </div>
      </div>
      ${priorityActionReminder(W, selectedName)}
      <div>
        <label for="w3-f${n}-progress">What specifically changed? What is still stuck?</label>
        <textarea id="w3-f${n}-progress" style="min-height:44px" placeholder="Honest update..."
          oninput="portalField('weekReflections.w3_factor${n}_progress',this.value)">${g(`w3_factor${n}_progress`)}</textarea>
      </div>
      <div style="margin-top:8px">
        <label for="w3-f${n}-next">Next concrete action — before Week 4 check-in</label>
        <input id="w3-f${n}-next" placeholder="Specific, time-bound action..."
          value="${g(`w3_factor${n}_next`)}"
          oninput="portalField('weekReflections.w3_factor${n}_next',this.value)">
      </div>
    </div>`;
    }).join('')}
    ${pillarActionBox(C.gold, 'Rescore all three factors. Even a half-point improvement is real progress. Focus your Week 4 deep-dive on whichever factor has moved the least.')}
  </div>

  <!-- MUSCLE W3 -->
  <div class="card" style="border-left:4px solid ${C.crit}">
    <div class="card-title" style="color:${C.crit}">M2 — MUSCLE: Mid-Month Body Check + Progression</div>

    <div style="margin-bottom:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">MID-MONTH BODY COMPOSITION CHECK</div>
      <div class="g2">
        ${[['weight_w3', 'Body weight (lbs)'], ['waist_w3', 'Waist at navel (in)'],
           ['energy_w3', 'Morning energy (1–10)'], ['sleep_w3', 'Sleep quality (1–10)']].map(([k, l]) => `
          <div>
            <label for="w3-body-${k}">${l}</label>
            <input id="w3-body-${k}" placeholder="Week 3 measurement..." value="${g(k)}"
              oninput="portalField('weekReflections.${k}',this.value)">
          </div>`).join('')}
      </div>
    </div>

    <div style="margin-bottom:14px">
      ${workoutLog(W, 3)}
    </div>

    <!-- fastingDailyTracker removed 2026-07-06: eating window logs on the Mission Control tape -->

    ${pillarActionBox(C.crit, '3 sessions this week. Hold the 9–6 window. Month 1 stays at 9–6; we do not progress the eating window this month.')}
  </div>

  <!-- MIND W3 DEEP FOCUS -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M3 — MIND: Stay Consistent</div>

    <div style="background:var(--mc-info-tint);border:1px solid var(--mc-info-line);border-radius:9px;padding:12px 14px;margin-bottom:14px">
      <div style="font-size:10px;font-weight:700;color:${C.info};letter-spacing:.07em;margin-bottom:5px">⭐ KEEP RUNNING</div>
      <div style="font-size:12.5px;color:${C.ink};line-height:1.6">
        Three weeks in — <strong>Your gut protocol with your first meal, no gaps</strong>. The gut-brain seal is built by consistency, not intensity. Keep the daily reading habit going and score your cognitive triad on Sunday.
      </div>
    </div>

    <div class="card-title" style="font-size:10px;margin-bottom:8px">MONTH 1 SUPPLEMENT</div>
    <div style="display:grid;grid-template-columns:1.8fr 0.9fr 0.9fr 0.7fr;gap:8px;padding:8px 0;margin-bottom:4px">
      ${['Supplement', 'Dose', 'Timing', 'Taking?'].map(h =>
        `<div style="font-size:9px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:${C.muted}">${h}</div>`
      ).join('')}
    </div>
    ${renderSupplementsPanel(W)}
    ${stackHormoneNote(sex)}

    <div style="margin-top:16px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">COGNITIVE PERFORMANCE — WEEKLY SCORES</div>
      <div style="font-size:12px;color:${C.muted};margin-bottom:10px">
        Score focus, memory, and mood every Sunday evening (1–10). The trend across 4 weeks is your data.
      </div>
      ${[1, 2, 3, 4].map(w => `
        <div style="margin-bottom:13px">
          <div style="font-size:10px;font-weight:700;letter-spacing:.07em;color:${C.muted};margin-bottom:7px">WEEK ${w}</div>
          <div class="g3">
            ${[['focus', 'Focus'], ['memory', 'Memory'], ['mood', 'Mood']].map(([k, l]) => `
              <div>
                <label for="cog-w${w}-${k}">${l}</label>
                <input id="cog-w${w}-${k}" type="number" min="1" max="10" placeholder="1–10"
                  value="${esc(W.cogRatings[`w${w}_${k}`] ?? '')}"
                  oninput="portalField('cogRatings.w${w}_${k}',this.value)">
              </div>`).join('')}
          </div>
        </div>`).join('')}
    </div>

    <div style="margin-top:12px">
      <label for="w3-cog-changes">What cognitive changes have I noticed across the first 3 weeks?</label>
      <textarea id="w3-cog-changes" style="min-height:58px" placeholder="Sleep quality, energy on waking, afternoon focus, stress tolerance..."
        oninput="portalField('weekReflections.w3_cog_changes',this.value)">${g('w3_cog_changes')}</textarea>
    </div>

    ${pillarActionBox(C.info, `<strong>Your gut protocol with your first meal, every day.</strong> Keep your daily 10-page reading habit going.`)}
  </div>


  ${renderWeekCogTraining(W, 3)}

  ${morningTracker(W, 3)}

  <div class="card">
    <div class="card-title">Week 3 Reflection — All 4 Pillars</div>
    ${[['w3_motivate_ref', 'MOTIVATE: How has your sense of identity shifted in 3 weeks?'],
       ['w3_mitigate_ref', 'MITIGATE: Which factor showed the most improvement?'],
       ['w3_muscle_ref', 'MUSCLE: Am I stronger or more capable than Week 1?'],
       ['w3_mind_ref', 'MIND: What did the audit tell me about my mind?']
    ].map(([k, l]) => `
      <div style="margin-bottom:12px">
        <label for="ref-${k}">${l}</label>
        <textarea id="ref-${k}" oninput="portalField('weekReflections.${k}',this.value)">${g(k)}</textarea>
      </div>`).join('')}
  </div>

  ${renderWeekNutritionSection(W, 3)}`;
}

function renderW4(W: Workbook, sex?: Sex | null): string {
  const W4 = who(sex);
  const wRef = W.weekReflections;
  const g = (k: string) => esc(wRef[k] ?? '');

  const pillarActionBox = (color: string, content: string) =>
    `<div style="background:${color}0F;border:1px solid ${color}33;border-radius:9px;padding:12px 14px">
      <div style="font-size:10px;font-weight:700;color:${color};letter-spacing:.07em;margin-bottom:5px">▶ ACTION THIS WEEK</div>
      <div style="font-size:12px;color:${C.ink};line-height:1.6">${content}</div>
    </div>`;

  const metrics: [string, string][] = [
    ['MindSpan Score (/100)', 'audit'],
    ['Morning energy (1–10)', 'energy'],
    ['Afternoon focus (1–10)', 'focus'],
    ['Sleep quality (1–10)', 'sleep'],
    ['Mood rating (1–10)', 'mood']
  ];

  const factorList: Factor[] = factors;

  return `${weekBanner(4)}

  ${proteinTargetLine(W)}

  <!-- vitals entry lives on the dashboard (single instrument, 2026-07-06) -->

  <div class="card" style="background:var(--mc-info-tint);border:1px solid var(--mc-info-tint)">
    <div style="font-size:14px;font-weight:700;color:${C.info};margin-bottom:6px">Month 1 Completion — All 4 Pillars</div>
    <div style="font-size:12.5px;color:${C.muted};line-height:1.7">
      This is the final week of Month 1. Deep focus this week is <strong>Motivate</strong> —
      locking in your identity and committing to Month 2.
      Every other pillar gets a final check-in, re-assessment, and Month 2 plan.
    </div>
  </div>

  <!-- MOTIVATE W4 DEEP FOCUS -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M4 — MOTIVATE: Week 4 Deep Focus — Identity & Month 2 Vision</div>
    <div style="background:var(--mc-info-tint);border:1px solid var(--mc-info-tint);border-radius:9px;padding:12px 14px;margin-bottom:14px">
      <div style="font-size:10px;font-weight:700;color:${C.info};letter-spacing:.07em;margin-bottom:5px">⭐ THIS WEEK'S DEEP FOCUS</div>
      <div style="font-size:12.5px;color:${C.muted};line-height:1.6">
        ${esc(W4.w4Closing)}
        This week you name who that is, commit to Month 2, and declare who you are becoming.
      </div>
    </div>

    <div style="margin-bottom:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">IDENTITY STATEMENT — Month 1 Final</div>
      <div style="font-size:11.5px;color:${C.muted};margin-bottom:10px">${esc(W4.identityHint)}</div>
      <textarea style="min-height:80px;border-color:${C.info}55;font-size:14px"
        placeholder="${esc(W4.identityPlaceholder)}"
        oninput="portalField('identityStatement',this.value)">${esc(W.identityStatement)}</textarea>
    </div>

    <div style="margin-bottom:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">MY 3 BIGGEST WINS FROM MONTH 1</div>
      ${[0, 1, 2].map(i => `
        <div style="margin-bottom:10px">
          <label for="w4-win-${i}">Win ${i + 1}</label>
          <input id="w4-win-${i}" value="${esc(W.month1Wins[i] ?? '')}" placeholder="Describe this win..."
            oninput="portalField('month1Wins.${i}',this.value)">
        </div>`).join('')}
    </div>

    <div style="margin-bottom:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">MONTH 2 COMMITMENT</div>
      ${[['training', 'Training plan — 3 days/week + Zone 2'],
         ['nutrition', 'Nutrition focus (holding the 9–6 eating window through Month 1)'],
         ['supplements', 'Supplements to continue or add in Month 2'],
         ['cognitive', 'Cognitive practice — daily reading schedule (10+ pages/day)'],
         ['accountability', 'Accountability partner and weekly check-in plan']
      ].map(([k, l]) => `
        <div style="margin-bottom:11px">
          <label for="m2-${k}">${l}</label>
          <input id="m2-${k}" value="${esc(W.month2[k as keyof typeof W.month2] ?? '')}" placeholder="${l}..."
            oninput="portalField('month2.${k}',this.value)">
        </div>`).join('')}
    </div>

    <div style="border:2px solid ${C.info}55;border-radius:10px;padding:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px;color:${C.info}">GRADUATION COMMITMENT — Read Aloud on the Final Call</div>
      <textarea style="min-height:85px;border-color:${C.info}44;font-size:13.5px"
        placeholder="Write your graduation commitment here..."
        oninput="portalField('graduation',this.value)">${esc(W.graduation)}</textarea>
      <div style="margin-top:13px;padding:12px 14px;background:var(--mc-info-tint);
        border-radius:8px;font-size:11.5px;color:${C.info};font-style:italic;text-align:center;line-height:1.6">
        ${esc(W4.commitmentSentence)}
      </div>
    </div>
  </div>

  <!-- MITIGATE W4 RE-AUDIT -->
  <div class="card" style="border-left:4px solid ${C.gold}">
    <div class="card-title" style="color:${C.gold}">M1 — MITIGATE: Full Re-Assessment — MindSpan Personal Risk Assessment</div>
    <div style="font-size:12.5px;color:${C.muted};margin-bottom:12px;line-height:1.6">
      Score every category again using the same scale as your Week 1 intake.
      Compare your final MindSpan Score to your baseline to see how far you moved in 30 days.
      Week 1 scores are <strong>auto-populated from your original assessment</strong> — no manual entry needed.
    </div>
    ${(() => {
      const w1Scores = loadAuditScores() ?? {};
      const scoredCats = AUDIT_CATEGORIES.filter(c => c.id !== 'already-diagnosed');
      const w1Total = scoredCats.reduce((s, c) => s + (w1Scores[c.id] ?? 0), 0);
      const w4Total = scoredCats.reduce((s, c) => s + (Number(W.w4audit[c.id]) || 0), 0);
      const wMax = Math.max(Object.keys(w1Scores).filter(k => k !== 'already-diagnosed').length, scoredCats.length) * 5;
      return `
    <div style="background:${C.goldTint};border:1.5px solid var(--mc-gold-line);border-radius:10px;padding:14px 16px;margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
        <div style="font-size:13px;font-weight:700;color:${C.ink}">Side-by-Side Assessment Comparison</div>
        <div style="display:flex;gap:12px;font-size:11px">
          <span style="color:${C.muted}">Week 1 total: <strong style="color:${C.gold}">${w1Total} / ${wMax}</strong></span>
          ${w4Total > 0 ? `<span style="color:${C.muted}">Week 4 total: <strong style="color:${C.info}">${w4Total} / ${wMax}</strong></span>` : ''}
        </div>
      </div>
      <div style="overflow-x:auto">
      <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:0;font-size:10.5px;min-width:320px">
        <div style="padding:5px 8px;background:${C.line};font-weight:700;color:${C.muted};border-radius:6px 0 0 0">Category</div>
        <div style="padding:5px 8px;background:${C.line};font-weight:700;color:${C.muted};text-align:center">Week 1</div>
        <div style="padding:5px 8px;background:${C.line};font-weight:700;color:${C.info};text-align:center">Week 4</div>
        <div style="padding:5px 8px;background:${C.line};font-weight:700;color:${C.crit};text-align:center;border-radius:0 6px 0 0">Δ</div>
        ${AUDIT_CATEGORIES.map((cat, i) => {
          const bg = i % 2 === 0 ? C.panel2 : C.panel2;
          const w1Raw = w1Scores[cat.id];
          const w1: number | null = typeof w1Raw === 'number' ? w1Raw : null;
          const w4Raw: unknown = W.w4audit?.[cat.id];
          const w4Str = w4Raw == null ? '' : String(w4Raw);
          const w4: number | null = w4Str !== '' && !isNaN(Number(w4Str)) ? Number(w4Str) : null;
          const delta: number | null = w1 !== null && w4 !== null ? (w4 - w1) : null;
          const color = delta === null ? C.muted : (delta < 0 ? C.goodBright : delta > 0 ? C.crit : C.muted);
          return `<div style="padding:6px 8px;background:${bg};color:${C.ink}">${esc(cat.label)}</div>
            <div style="padding:6px 8px;background:${bg};text-align:center;color:${C.muted}">${w1 !== null ? w1 : '—'}</div>
            <div style="padding:6px 8px;background:${bg};text-align:center"><input type="number" style="width:44px;text-align:center" min="0" max="5" value="${esc(String(w4 !== null ? w4 : ''))}" placeholder="—" oninput="portalField('w4audit.${cat.id}',this.value)"></div>
            <div style="padding:6px 8px;background:${bg};text-align:center;color:${color};font-weight:700">${delta === null ? '—' : (delta > 0 ? '+' : '') + delta}</div>`;
        }).join('')}
      </div>
      </div>
      <div style="margin-top:10px;font-size:11px;color:${C.muted}">
        Score 0–5 per category, the same scale as your assessment. &nbsp; <strong>0 = no issue</strong> &nbsp;·&nbsp; <strong>5 = daily and affecting my life</strong> &nbsp;·&nbsp; Lower Week 4 score = improvement.
      </div>
    </div>`;
    })()}

    <div>
      <label for="w4-most-improved">Which factor showed the most improvement over 30 days?</label>
      <input id="w4-most-improved" placeholder="Factor name and what changed..."
        value="${g('w4_most_improved')}" oninput="portalField('weekReflections.w4_most_improved',this.value)">
    </div>
    <div style="margin-top:10px">
      <label for="w4-needs-work">Which factor still needs the most work in Month 2?</label>
      <input id="w4-needs-work" placeholder="Factor name and why it is still sticky..."
        value="${g('w4_needs_work')}" oninput="portalField('weekReflections.w4_needs_work',this.value)">
    </div>

    ${pillarActionBox(C.gold, 'Complete the full re-assessment. Your score improvement is the concrete evidence that the work is real. Carry your lowest-scoring factors forward as Month 2 priorities.')}
  </div>

  <!-- MUSCLE W4 -->
  <div class="card" style="border-left:4px solid ${C.crit}">
    <div class="card-title" style="color:${C.crit}">M2 — MUSCLE: Month 1 Progress Comparison</div>
    <div style="font-size:12.5px;color:${C.muted};margin-bottom:12px;line-height:1.6">
      Enter your Week 4 numbers. Week 1 baselines pull from your earlier entries.
    </div>
    <div style="overflow-x:auto">
      <table class="compare-table">
        <thead><tr style="background:var(--mc-crit-tint)">
          ${['Metric', 'Week 1', 'Week 4', 'Change', 'Direction'].map(h =>
            `<th style="color:${C.muted}">${h}</th>`).join('')}
        </tr></thead>
        <tbody>
          ${metrics.map(([label, key], i) => {
            const w1 = (W.bodyBaseline as unknown as Record<string, string>)[key] ?? '';
            const w4 = (W.w4 as unknown as Record<string, string>)[key] ?? '';
            const diff = w1 && w4 ? (Number(w4) - Number(w1)).toFixed(1) : '';
            const better = ['waist', 'weight'].includes(key) ? Number(diff) < 0 : Number(diff) > 0;
            return `<tr style="background:${i % 2 === 0 ? C.panel2 : C.panel2}">
              <td style="color:${C.ink}">${label}</td>
              <td style="color:${C.muted}">${w1 || '—'}</td>
              <td><input value="${esc(w4)}" placeholder="Enter..."
                oninput="portalField('w4.${key}',this.value)"></td>
              <td style="color:${diff ? (better ? C.goodBright : C.crit) : C.muted};font-weight:${diff ? '700' : '400'}">
                ${diff || '—'}
              </td>
              <td style="color:${diff ? (better ? C.goodBright : C.crit) : C.muted}">
                ${diff ? (better ? '↑ Better' : '↓ Check') : '—'}
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div style="margin-top:16px">
      ${workoutLog(W, 4)}
    </div>
    <div style="margin-top:16px">
      <!-- fastingDailyTracker removed 2026-07-06: eating window logs on the Mission Control tape -->
    </div>
    ${pillarActionBox(C.crit, 'Record all your Week 4 measurements. Compare honestly. Strength and waist measurement are more meaningful than scale weight at this stage.')}
  </div>

  <!-- MIND W4 -->
  <div class="card" style="border-left:4px solid ${C.info}">
    <div class="card-title" style="color:${C.info}">M3 — MIND: Month 1 Cognitive Wrap-Up</div>
    <div style="margin-bottom:14px">
      <div class="card-title" style="font-size:10px;margin-bottom:8px">FINAL COGNITIVE SCORES — WEEK 4</div>
      <div class="g3">
        ${[['focus', 'Focus'], ['memory', 'Memory'], ['mood', 'Mood']].map(([k, l]) => `
          <div>
            <label for="w4-cog-${k}">W4 ${l} (1–10)</label>
            <input id="w4-cog-${k}" type="number" min="1" max="10" placeholder="1–10"
              value="${esc(W.cogRatings[`w4_${k}`] ?? '')}"
              oninput="portalField('cogRatings.w4_${k}',this.value)">
            <div style="font-size:9px;color:${C.muted};margin-top:3px">W1 baseline: ${esc(W.cogRatings[`w1_${k}`] ?? '—')}</div>
          </div>`).join('')}
      </div>
    </div>

    <div style="margin-bottom:12px">
      <label for="w4-best-supp">Which supplement or practice made the most noticeable cognitive difference?</label>
      <input id="w4-best-supp" placeholder="Be specific — what did you actually notice?"
        value="${g('w4_best_supp')}" oninput="portalField('weekReflections.w4_best_supp',this.value)">
    </div>

    <div style="margin-bottom:12px">
      <label for="w4-supp-plan">My supplement routine for Month 2 — what stays, what changes?</label>
      <textarea id="w4-supp-plan" style="min-height:52px" placeholder="Build on what worked..."
        oninput="portalField('weekReflections.w4_supp_plan',this.value)">${g('w4_supp_plan')}</textarea>
    </div>

    ${pillarActionBox(C.info, 'Score all 4 weeks in the cognitive tracker. The trend line is your Month 1 story. Decide which supplements are locked in for Month 2 and write it down.')}
  </div>

  ${renderWeekCogTraining(W, 4)}

  ${morningTracker(W, 4)}

  <div class="card" style="border:2px solid var(--mc-info-tint)">
    <div class="card-title">Month 1 Final Reflection — All 4 Pillars</div>
    ${[['w4_motivate_ref', W4.w4MotivateQuestion],
       ['w4_mitigate_ref', 'MITIGATE: How many points did your MindSpan Score improve?'],
       ['w4_muscle_ref', 'MUSCLE: What is the most significant physical change you feel or see?'],
       ['w4_mind_ref', 'MIND: What cognitive change are you most proud of from Month 1?']
    ].map(([k, l]) => `
      <div style="margin-bottom:12px">
        <label for="ref-${k}">${l}</label>
        <textarea id="ref-${k}" oninput="portalField('weekReflections.${k}',this.value)">${g(k)}</textarea>
      </div>`).join('')}
  </div>

  ${renderWeekNutritionSection(W, 4)}`;
}

/** Affiliate supplier data for the pantry sourcing grid. */
const affiliateSuppliers = [
  { name: 'ButcherBox',              desc: 'Grass-fed beef & wild salmon delivered to your door.',      url: 'https://butcherbox.com' },
  { name: 'US Wellness Meats',       desc: 'Organ meats, game, and pasture-raised proteins.',           url: 'https://uswellnessmeats.com' },
  { name: 'Vital Choice',            desc: 'Wild-caught seafood — salmon, sardines, oysters.',          url: 'https://vitalchoice.com' },
  { name: 'Force of Nature',         desc: 'Ancestral blend — nose-to-tail regenerative meats.',        url: 'https://forceofnaturemeats.com' },
  { name: 'Ancestral Supplements',   desc: 'Grass-fed organ capsules — liver, heart, kidney.',          url: 'https://ancestralsupplements.com' },
  { name: 'Thrive Market',           desc: 'Pantry staples & keto/paleo essentials — members only pricing.', url: 'https://thrivemarket.com' },
];

/** Per-week cognitive training cue. */
const weekCogTrainData: Record<1 | 2 | 3 | 4, string> = {
  1: "Your cognitive training this month is reading. Read at least 10 pages of Begin with the End in Mind every day and check off each day below — you'll finish the book that anchors your whole protocol by the end of Month 1.",
  2: "Keep the daily 10-page reading habit. The framework compounds as the ideas connect across chapters.",
  3: "Stay with your daily reading — you should be past the halfway mark of the book this week.",
  4: "Finish the book this week. Jot down the ideas you want to carry into Month 2.",
};

// Weekday habit checkboxes (book reading, recipe use, etc.) persisted per program-week-day
// in W.habitLog via portalField. Native checkbox = instant toggle, no full re-render.
function habitWeekRow(W: Workbook, w: 1 | 2 | 3 | 4, key: string, heading: string, days: 'mf' | 'all', accent: string): string {
  const dayDefs: Array<[string, number]> = days === 'mf'
    ? [['M', 1], ['T', 2], ['W', 3], ['T', 4], ['F', 5]]
    : [['M', 1], ['T', 2], ['W', 3], ['T', 4], ['F', 5], ['S', 6], ['S', 7]];
  const boxes = dayDefs.map(([dl, dn]) => {
    const k = `w${w}d${dn}_${key}`;
    const done = (W.habitLog?.[k] ?? '') === '1';
    return `<label style="display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;flex:1;min-width:0">
      <input type="checkbox" ${done ? 'checked' : ''} style="width:30px;height:30px;accent-color:${accent};cursor:pointer"
        onchange="window.portalField&&window.portalField('habitLog.${k}',this.checked?'1':'')">
      <span style="font-size:10px;font-weight:600;color:${C.muted}">${dl}</span>
    </label>`;
  }).join('');
  return `<div style="background:${C.panel2};border:1.5px solid ${C.line};border-radius:9px;padding:12px 13px">
    <div style="font-size:12px;font-weight:700;color:${C.ink};margin-bottom:10px;line-height:1.45">${heading}</div>
    <div style="display:flex;gap:6px;justify-content:space-between">${boxes}</div>
  </div>`;
}

function renderWeekCogTraining(W: Workbook, w: 1 | 2 | 3 | 4): string {
  const cue = weekCogTrainData[w];
  return `
  <div class="card" style="border-top:3px solid ${C.info};margin-top:8px">
    <div style="font-size:14px;font-weight:700;color:${C.info};margin-bottom:4px;letter-spacing:.01em">
      Cognitive Training — Week ${w}
    </div>
    <div style="font-size:11.5px;color:${C.muted};margin-bottom:16px;line-height:1.6;font-style:italic">${esc(cue)}</div>

    ${habitWeekRow(W, w, 'readbook', 'I read at least 10 pages of <em>Begin with the End in Mind</em> today', 'all', C.info)}

    <div style="font-size:10px;color:${C.muted};font-style:italic;margin-top:12px">
      Other cognitive tools (Lumosity, Duolingo, and more) become available in Month 2+.
    </div>
  </div>`;
}

/** Per-week fasting cue and supplement stack tagline. */
const weekNutrData: Record<1 | 2 | 3 | 4, { fastingCue: string; suppTagline: string; suppNames: string[] }> = {
  1: {
    fastingCue: 'Eat for gut repair — bone broth, fermented foods, organ meats, no inflammatory inputs (sugar, seed oils, alcohol). Three meals, no snacks.',
    suppTagline: 'This week, get familiar with your practitioner-grade stack. Start with the foundational formula — Biome NS Ultra — and add SleepRestore at bedtime.',
    suppNames: ['Biome NS Ultra', 'SleepRestore'],
  },
  2: {
    fastingCue: 'Hold your 9–6 window. Break the fast with 30–40g of lean protein after your morning training or walk.',
    suppTagline: 'Continue your stack. This week add ArmorVita with your largest meal — fat-soluble vitamins need dietary fat to absorb.',
    suppNames: ['Biome NS Ultra', 'SleepRestore', 'ArmorVita'],
  },
  3: {
    fastingCue: 'Hold your 9–6 window. Once it is consistent, you can experiment with moving your last bite earlier, around 4 or 5 PM, to further regulate cortisol before sleep.',
    suppTagline: 'Continue your stack. Week 3 completes your Month 1 protocol — add NeuroBridge with breakfast to activate your methylation cycle.',
    suppNames: ['Biome NS Ultra', 'SleepRestore', 'ArmorVita', 'NeuroBridge'],
  },
  4: {
    fastingCue: 'Run your full stack. Fast clean — water and black coffee only inside the fast window. Eat with intent — quality over quantity.',
    suppTagline: 'Your Month 1 stack is complete. Continue all four formulas. Review what you noticed and build your Month 2 commitment.',
    suppNames: ['Biome NS Ultra', 'SleepRestore', 'ArmorVita', 'NeuroBridge'],
  },
};

function renderWeekNutritionSection(W: Workbook, w: 1 | 2 | 3 | 4): string {
  const wc = weekMeta[w];
  const { fastingCue } = weekNutrData[w];

  return `
  <div class="card" style="border-top:3px solid ${wc.ac};margin-top:8px">
    <div style="font-size:14px;font-weight:700;color:${wc.ac};margin-bottom:4px;letter-spacing:.01em">
      Nutrition &amp; Fueling — Week ${w}
    </div>
    <div style="font-size:11.5px;color:${C.muted};margin-bottom:16px;line-height:1.6;font-style:italic">${esc(fastingCue)}</div>

    <!-- MEAL PLAN PREVIEW -->
    <div style="position:relative;background:${C.goldTint};border:1.5px dashed ${C.line};border-radius:10px;padding:14px 16px;margin-bottom:16px">
      <span style="position:absolute;top:-10px;right:14px;background:${C.warn};color:${C.panel2};
        font-size:9px;font-weight:700;letter-spacing:.07em;padding:3px 9px;border-radius:4px">SAMPLE</span>
      <div style="font-size:11px;font-weight:700;color:${C.gold};letter-spacing:.07em;margin-bottom:6px;text-transform:uppercase">
        Week ${w} Recommended Meal Plan
      </div>
      <ul style="margin:0;padding-left:16px;display:flex;flex-direction:column;gap:4px">
        <li style="font-size:11.5px;color:${C.muted}">Breakfast: 3–4 pasture-raised eggs + grass-fed beef or salmon + cooking fat</li>
        <li style="font-size:11.5px;color:${C.muted}">Lunch: Large grass-fed protein portion + leafy greens + avocado</li>
        <li style="font-size:11.5px;color:${C.muted}">Dinner: Ruminant protein or wild fish + cruciferous vegetable + bone broth</li>
      </ul>
    </div>

    <!-- RECOMMENDED RECIPE CHECK -->
    <div style="font-size:11px;color:${C.muted};line-height:1.55;margin-bottom:10px">
      Your recommended recipes, shopping list, and a prep video arrive by email a few days before each week's Zoom.
    </div>
    ${habitWeekRow(W, w, 'recipe', 'Did you use at least one recommended recipe (with the recommended ingredients) today?', 'mf', wc.ac)}

  </div>`;
}

/**
 * "Shop this week's stack" CTA — links out to the my4mlife.com stack page
 * (2026-09-24). Rendered at the top of the supplement panel (Week 3, Regen)
 * and in Week 1's Mitigate section, since Week 1 is where a new member buys.
 */
function shopStackButton(): string {
  return `<div style="margin-bottom:14px">
    <a href="https://my4mlife.com/stack?utm_source=app" target="_blank" rel="noopener"
      class="btn xs primary" style="display:inline-flex;width:100%;justify-content:center"
      onclick="if(window.posthog){posthog.capture('app_shop_stack')}">Shop this week's stack →</a>
    <div style="font-size:11px;color:${C.muted};line-height:1.5;margin-top:6px">
      The Logbook names the protocol; that page names the product, one click each, or the whole Week 1 stack to your cart at once.
    </div>
  </div>`;
}

function renderSupplementsPanel(W: Workbook): string {
  // Month 1 shows Biome NS Ultra only (TJ 2026-07-06). Full stack parked in
  // docs/plan/month1-supplement-stack-parked.md until white-label SKUs ship.
  return shopStackButton() + supplements.filter(sp => /biome/i.test(sp.n)).map((s, i) => {
    const key = `s${i}`;
    const resp = W.supplements[key]?.response ?? '';
    return `<div class="supp-row">
      <div>
        <div class="supp-name">${esc(s.n)}</div>
        <div class="supp-why">${esc(s.w)}</div>
      </div>
      <div style="font-size:11px;color:${C.muted}">${esc(s.d)}</div>
      <div style="font-size:10px;color:${C.muted}">${esc(s.t)}</div>
      <div style="display:flex;gap:5px">
        ${(['Yes', 'No'] as const).map(v => `
          <button class="btn xs"
            style="background:${resp === v ? (v === 'Yes' ? C.goodBright : C.line) : C.panel2};
              color:${resp === v ? C.panel2 : C.muted};
              border-color:${resp === v ? (v === 'Yes' ? C.goodBright : C.muted) : C.line}"
            onclick="portalAction('setSupp','${key}','${v}')">${v}</button>`).join('')}
      </div>
    </div>`;
  }).join('') + stackElectrolyteNote();
}

/**
 * Electrolytes around the fasted lift (TJ 2026-09-23). Named part of the stack.
 * App keeps live product names; print artifacts stay de-branded.
 */
function stackElectrolyteNote(): string {
  return `<div style="margin-top:14px;padding:12px 14px;background:${C.panel2};border:1px solid ${C.line};border-radius:9px">
    <div style="font-size:11px;font-weight:700;letter-spacing:.07em;color:${C.ink};margin-bottom:5px">ELECTROLYTES — DR. BERG ZERO SUGAR HYDRATION (LEMONADE)</div>
    <div style="font-size:11.5px;color:${C.muted};line-height:1.65">
      Training days: half a scoop with 5 g creatine in 16 oz of water before the fasted lift, the other half after.
      It also blunts appetite if you want to push the fast further into the day.
      Non-training days: creatine with breakfast as before.
    </div>
    <div style="font-size:11px;color:${C.muted};line-height:1.6;margin-top:6px">
      Zero sugar, stevia-leaf sweetened.
    </div>
  </div>`;
}

function renderRegen(W: Workbook, sex?: Sex | null): string {
  return `
  <div style="background:linear-gradient(135deg,${C.panel},${C.panel});border-radius:12px;
    padding:20px;margin-bottom:20px;border:1px solid ${C.info}44">
    <div style="font-size:10px;font-weight:700;letter-spacing:.12em;color:${C.info};margin-bottom:6px">WEEK 4 BONUS LESSON</div>
    <div style="font-size:24px;font-weight:700;color:${C.panel2};margin-bottom:6px">Regenerative Medicine & Therapies</div>
    <div style="font-size:12.5px;color:${C.info};line-height:1.7">Everything you have done this month has been activating your body's innate regenerative pathways.</div>
  </div>

  <div class="card">
    <div class="card-title">My Regenerative Medicine Reflection</div>
    <label for="regen-priority">Which conditions are most relevant to me personally?</label>
    <textarea id="regen-priority" style="margin-bottom:12px"
      oninput="portalField('regenPriority',this.value)">${esc(W.regenPriority)}</textarea>
    <label for="regen-next">My commitment to investigate this further</label>
    <textarea id="regen-next" oninput="portalField('regenNext',this.value)">${esc(W.regenNext)}</textarea>
  </div>

  <div class="card">
    <div class="card-title">Month 1 Supplement Stack</div>
    ${renderSupplementsPanel(W)}
    ${stackHormoneNote(sex)}
  </div>`;
}

function renderAuditReview(): string {
  const scores = loadAuditScores();
  const backBtn = `<button class="btn" onclick="portalAction('goTo','dash')" style="margin-bottom:18px">← Back to Dashboard</button>`;
  if (!scores) {
    return `<div class="page-title">Personal Risk Assessment</div>${backBtn}
    <div class="card"><div style="color:${C.muted};font-size:13px">No assessment data found. Complete the intake questionnaire to generate your MindSpan Score.</div></div>`;
  }
  const { total, max } = auditTotals(scores);
  const band = auditBand200(total, max);

  const scoredCats = AUDIT_CATEGORIES.filter(cat => cat.id !== 'already-diagnosed');
  const rows = scoredCats.map(cat => {
    const s = scores[cat.id] ?? 0;
    const c = s <= 1 ? C.goodBright : s <= 3 ? C.warn : C.crit;
    const barW = Math.round((s / 5) * 100);
    return `<div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <span style="font-size:12px;color:${C.ink}">${esc(cat.label)}</span>
        <span style="font-size:12px;font-weight:700;color:${c}">${s} / 5</span>
      </div>
      <div class="pbar-wrap">
        <div class="pbar-fill" style="width:${barW}%;background:${c}"></div>
      </div>
    </div>`;
  }).join('');

  return `<div class="page-title" style="color:${band.color}">Personal Risk Assessment</div>
  <div class="page-sub">Your MindSpan intake assessment</div>
  ${backBtn}
  <div class="card" style="background:${band.bg};border-color:${band.color}55;margin-bottom:20px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:15px;font-weight:700;color:${band.color}">${band.label}</div>
        <div style="font-size:12px;color:${C.muted}">Total score</div>
      </div>
      <div style="font-size:52px;font-weight:800;color:${band.color};line-height:1">${total}</div>
    </div>
    <div style="font-size:11px;color:${C.muted};margin-top:6px">Total score out of ${max} — lower is better. Each category scores 0–5.</div>
  </div>
  <div class="card">
    <div class="card-title">All ${scoredCats.length} Categories</div>
    ${rows}
  </div>`;
}

export function renderPage(ctx: RenderContext): string {
  switch (ctx.curTab) {
    case 'w1': return renderW1(ctx);
    case 'w2': return renderW2(ctx.W);
    case 'w3': return renderW3(ctx.W, ctx.sex);
    case 'w4': return renderW4(ctx.W, ctx.sex);
    case 'regen': return renderRegen(ctx.W, ctx.sex);
    case 'audit-review': return renderAuditReview();
    case 'dash':
    default: return renderDash(ctx.W, ctx.track);
  }
}

export function renderSidebar(ctx: RenderContext): string {
  return tabsFor(ctx.track).map(t =>
    `<div class="nav-item${ctx.curTab === t.id ? ' active' : ''}" onclick="portalAction('goTo','${t.id}')">
      <span class="icon">${t.icon}</span>
      <span>${t.label}</span>
    </div>`
  ).join('');
}

export function sidebarStats(W: Workbook): {
  audit: string; score: string; morn: string; cold: string;
} {
  const m = mornings(W), c = colds(W);
  const auditScores = loadAuditScores();
  const t = auditScores ? auditTotals(auditScores) : null;
  return {
    audit: t !== null ? `Assessment: ${t.total} / ${t.max}` : 'Assessment: not yet completed',
    score: t !== null ? `Score: ${t.total} / ${t.max}` : 'Score: —',
    morn: `Mornings: ${m} days`,
    cold: `Cold showers: ${c} days`
  };
}
