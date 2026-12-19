// Pre-payment safety screening. Mirrors website/src/data/screening.ts.
// Add another lane by adding an entry to LANES.
import { STACK_SCREEN_VERSIONS, stackKind } from './stacks';

type Lane = {
  version: string;
  knockouts: string[]; // must be false
  required: string[]; // must be true
  placement: string[]; // informational, either answer allowed
  area?: string; // the "suitable area" id (also in `required`); absent for lanes without one
};

const GLP1_VERSION = 'glp1-screen-v1';
const GLP1_KNOCKOUTS = ['pancreatitis', 'mtc-men2', 'pregnancy', 'type1-diabetes', 'under-18', 'gastroparesis', 'eating-disorder'];
const TESA_KNOCKOUTS = [...GLP1_KNOCKOUTS, 'cancer', 'pituitary', 'tesa-allergy'];

// Each lane lists every accepted screening version (newest first). v1 stays accepted so in-flight pages
// and already-placed orders keep working; v2 merged the metal-implant question into suitableArea.
const LANES: Record<string, Lane[]> = {
  'push-patch': [
    {
      version: 'pp-screen-v2',
      knockouts: ['seizures', 'pacemaker', 'pregnant'],
      required: ['suitableArea'],
      placement: ['woundOrScar'],
      area: 'suitableArea',
    },
    {
      version: 'pp-screen-v1',
      knockouts: ['seizures', 'pacemaker', 'pregnant'],
      required: ['suitableArea'],
      placement: ['metalImplant', 'woundOrScar'],
      area: 'suitableArea',
    },
  ],
  glp1: [
    { version: GLP1_VERSION, knockouts: GLP1_KNOCKOUTS, required: [], placement: [] },
    // GLP stacks. evaluateScreening accepts any of these for the lane; the caller checks glp1ScreenVersion(skuId) first.
    { version: STACK_SCREEN_VERSIONS.tesa, knockouts: TESA_KNOCKOUTS, required: [], placement: [] },
    { version: STACK_SCREEN_VERSIONS.super, knockouts: [...TESA_KNOCKOUTS, 'seizures', 'pacemaker'], required: ['suitableArea'], placement: [], area: 'suitableArea' },
  ],
};

/** The one screening version a GLP sku accepts: a plain GLP and the two stacks ask different questions. */
export const glp1ScreenVersion = (skuId: string): string => {
  const kind = stackKind(skuId);
  return kind ? STACK_SCREEN_VERSIONS[kind] : GLP1_VERSION;
};

export type ScreenResult =
  | { ok: true; metadata: Record<string, string> }
  | { ok: false; reason: 'screening required' | 'not eligible' };

const yn = (b: boolean) => (b ? 'yes' : 'no');

export function evaluateScreening(input: unknown, lane = 'push-patch', now = new Date()): ScreenResult {
  const s = input as { version?: unknown; answers?: Record<string, unknown> } | null | undefined;
  const cfg = LANES[lane]?.find((l) => l.version === s?.version);
  const a = s?.answers;
  if (!s || !cfg || !a || typeof a !== 'object') return { ok: false, reason: 'screening required' };
  const ids = [...cfg.knockouts, ...cfg.required, ...cfg.placement];
  if (ids.some((k) => typeof a[k] !== 'boolean')) {
    return { ok: false, reason: 'screening required' };
  }
  if (cfg.knockouts.some((k) => a[k] === true) || cfg.required.some((k) => a[k] !== true)) return { ok: false, reason: 'not eligible' };
  return {
    ok: true,
    metadata: {
      screen_v: cfg.version,
      screen_at: now.toISOString(),
      screen_denied: cfg.knockouts.join(','), // patient denied each (all answered false)
      screen_placement: cfg.placement.map((k) => `${k}:${yn(a[k] as boolean)}`).join(','),
      ...(cfg.area ? { screen_area: yn(a[cfg.area] as boolean) } : {}),
    },
  };
}
