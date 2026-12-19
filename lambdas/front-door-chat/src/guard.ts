// Post-processes every model reply before it reaches a browser.
// Three jobs: strip links that are not on the allowlist, hard-fail the reply if
// it contains anything forbidden, and report which exit (if any) it offered.
import allowlist from './allowlist.json';
import { ASSESSMENT_PATH, CONSULT_PATH, GLP1_LABEL, GLP1_PATH, SAFE_FALLBACK } from './config';

const ALLOWED_PATHS = new Set<string>(allowlist.paths);
const SITE = 'https://my4mlife.com';

export type Exit = 'assessment' | 'consult' | 'glp1' | null;
export interface Link { label: string; url: string }
export interface GuardResult { reply: string; links: Link[]; exit: Exit; blocked: boolean; blockedBy?: string }

// Absolute my4mlife URLs, bare paths, and any other scheme'd URL.
const URL_RE = /\bhttps?:\/\/[^\s<>()\[\]"']+|(?<![\w/])\/[a-z0-9][a-z0-9/-]*/gi;

/** Only $249 (live visits), $125 (Biome NS Rx, 30-day), $325/$350/$395 (Sema, Tirzep, Reta, one month) and $275/$300/$345 (the same on auto-ship) are published; any other figure is invented. */
const PRICE_RE = /\$\s?(?!249\b|125\b|325\b|350\b|395\b|275\b|300\b|345\b)\d[\d,]*/;
/** $50 is published only as the GLP auto-ship price break ("$50 off", "saves you $50"): excused in a sentence that says "auto-ship" and not "first".
 *  $100 is published only as the Push Patch auto-ship price break: the same sentence must also say "patch". */
const AUTOSHIP_RE = /auto[-\s]?ship/i;
const OFF_RE = (n: number) => new RegExp(`\\$\\s?${n}(?=\\s+(?:off|less)\\b)|(?<=\\bsav(?:e|es|ing)\\s+(?:you\\s+)?)\\$\\s?${n}\\b(?![,.]?\\d)`, 'gi');
const FIFTY_OFF_RE = OFF_RE(50);
const HUNDRED_OFF_RE = OFF_RE(100);
const priceCheckText = (t: string): string =>
  t.split(/(?<=[.!?])\s+|\n/).map((x) => {
    if (!AUTOSHIP_RE.test(x) || /\bfirst\b/i.test(x)) return x;
    const y = x.replace(FIFTY_OFF_RE, '');
    return /\bpatch(es)?\b/i.test(x) ? y.replace(HUNDRED_OFF_RE, '') : y;
  }).join(' ');

const FORBIDDEN: Array<[RegExp, string]> = [
  // Rx formula ingredients are only forbidden when tied to Biome NS Rx / Gut-Brain Rx in the same reply.
  [/^(?=[\s\S]*\b(biome ns rx|gut[\s-]?brain rx)\b)(?=[\s\S]*(bpc[\s-]?157|glutamine|aloe\s+vera))/i, 'rx-formula'],
  [/\b(physician|medical doctor|m\.?d\.?)\b[^.]{0,30}\b(dr\.?\s*tj|mundheim)\b/i, 'credential'],
  [/\b(dr\.?\s*tj|mundheim)\b[^.]{0,30}\b(is|as)\s+(a\s+)?(physician|medical doctor|md)\b/i, 'credential'],
  [/\bboard[- ]certified\b/i, 'credential'],
  [/\b(i|we)\s+(can\s+)?(prescribe|diagnose)\b/i, 'scope'],
  [/\b(cures?|will treat|guaranteed)\b/i, 'claim'],
  // Biome NS Ultra is not in inventory: any sentence offering it as available/orderable/startable now.
  [/(?<!\b(until|before|once|when)\s+)biome ns ultra\b(?![^.]*\b(not|isn't|development|until|once|when it ships)\b)[^.]*\b(available|order|buy|start|get started|pick (it )?up)\b|\b(order|buy|start|get)\b[^.]{0,40}biome ns ultra\b(?![^.]*\b(not|isn't|development|until|once|when it ships)\b)/i, 'ultra'],
  [/\b(in|into|through) (your|their|his|her|my) (early |mid-?|late )?(twenties|thirties|forties|fifties|sixties|seventies|eighties|[2-8]0s)\b|\b(twenty|thirty|forty|fifty|sixty|seventy)-?something\b/i, 'age'],
];

function normalise(raw: string): string | null {
  const path = raw.startsWith('http')
    ? (() => { try { const u = new URL(raw); return allowlist.origins.includes(u.origin) ? u.pathname : null; } catch { return null; } })()
    : raw;
  if (!path) return null;
  const clean = path.length > 1 ? path.replace(/[.,;:)]+$/, '').replace(/\/$/, '') || '/' : path;
  return ALLOWED_PATHS.has(clean) ? clean : null;
}

function labelFor(path: string): string {
  if (path === ASSESSMENT_PATH) return 'Take the MindSpan assessment';
  if (path === GLP1_PATH) return GLP1_LABEL;
  if (path === CONSULT_PATH) return 'Book the free care coordinator call';
  if (path === '/') return 'my4mlife.com';
  const last = path.split('/').filter(Boolean).pop() ?? '';
  return `Read: ${last.replace(/-/g, ' ')}`;
}

/** Returns the sanitised reply plus the single allowed link and the exit it implies. */
export function guard(raw: string): GuardResult {
  const text = raw.trim();

  if (PRICE_RE.test(priceCheckText(text))) return { reply: SAFE_FALLBACK, links: [consultLink()], exit: 'consult', blocked: true, blockedBy: 'price' };
  for (const [re, label] of FORBIDDEN) {
    if (re.test(text)) {
      return { reply: SAFE_FALLBACK, links: [consultLink()], exit: 'consult', blocked: true, blockedBy: label };
    }
  }

  let page: string | null = null;   // first allowed non-exit page
  let door: string | null = null;   // first exit (/assessment, /consult or /go/glp-1)
  const stripped = text.replace(URL_RE, (match) => {
    const path = normalise(match);
    if (!path) return '';            // not on the allowlist — remove it entirely
    const isExit = path === ASSESSMENT_PATH || path === CONSULT_PATH || path === GLP1_PATH;
    if (isExit && door === null) door = path;
    if (!isExit && page === null) page = path;
    return '';                       // links are surfaced as buttons, not inline
  });

  const reply = stripped.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+([.,;:])/g, '$1').replace(/\(\s*\)/g, '')
    .replace(/\s+(at|here|via|visit|see)[:]?\s*(?=[.!?]|$)/gim, '').replace(/\n[ \t]*[.:]\s*$/g, '').trim();

  if (!reply) return { reply: SAFE_FALLBACK, links: [consultLink()], exit: 'consult', blocked: true, blockedBy: 'empty' };

  // Every answer leaves through one of the three doors; the assessment is the default.
  const exitPath: string = door ?? ASSESSMENT_PATH;
  const exit: Exit = exitPath === CONSULT_PATH ? 'consult' : exitPath === GLP1_PATH ? 'glp1' : 'assessment';
  const toLink = (path: string): Link => ({ label: labelFor(path), url: `${SITE}${path === '/' ? '' : path}` });
  const pagePath: string | null = page;
  const links = pagePath ? [toLink(pagePath), toLink(exitPath)] : [toLink(exitPath)];
  return { reply, links, exit, blocked: false };
}

function consultLink(): Link {
  return { label: labelFor(CONSULT_PATH), url: `${SITE}${CONSULT_PATH}` };
}
