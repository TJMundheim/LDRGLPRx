import type { FirstTouch } from '../scripts/first-touch';
// GLP-1 direct-buy lane: single source of truth for /go/glp-1.
// Contracts: docs/plan/glp1-direct-buy-2026-11-23.md. Customer copy never names a physician.
import { SCREENING } from './screening';

export const GLP1_LANE = 'glp1';
export const GLP1_SCREENING_VERSION = 'glp1-screen-v1';
/** Price for one month (4 weeks), any dose, by product. */
export const GLP1_PRICES_USD: Record<string, number> = { 'glp1-sema': 325, 'glp1-tirzep': 350, 'glp1-reta': 395 };

/** Auto-ship: $50 off list on EVERY order (first and each refill), no end date. Never stacks with the New Year first-order offer. */
export const GLP1_AUTOSHIP_OFF_USD = 50;
export const GLP1_AUTOSHIP_PRICES_USD: Record<string, number> = Object.fromEntries(
  Object.entries(GLP1_PRICES_USD).map(([k, v]) => [k, v - GLP1_AUTOSHIP_OFF_USD]),
);
/** Consent text version for the wording on /go/glp-1. Bump with the consent text. */
export const GLP1_CONSENT_VERSION = 'consent-telehealth-glp1-v4';

export type Glp1Product = { skuId: string; name: string; short: string; generic: string; priceUsd: number; autoShipUsd: number };

export const GLP1_PRODUCTS: Glp1Product[] = [
  { skuId: 'glp1-sema', name: 'GLP-1 · Sema (semaglutide)', short: 'GLP-1', generic: 'Semaglutide', priceUsd: GLP1_PRICES_USD['glp1-sema'], autoShipUsd: GLP1_AUTOSHIP_PRICES_USD['glp1-sema'] },
  { skuId: 'glp1-tirzep', name: 'GLP-2 · Tirzep (tirzepatide)', short: 'GLP-2', generic: 'Tirzepatide', priceUsd: GLP1_PRICES_USD['glp1-tirzep'], autoShipUsd: GLP1_AUTOSHIP_PRICES_USD['glp1-tirzep'] },
  { skuId: 'glp1-reta', name: 'GLP-3 · Reta', short: 'GLP-3', generic: 'Reta', priceUsd: GLP1_PRICES_USD['glp1-reta'], autoShipUsd: GLP1_AUTOSHIP_PRICES_USD['glp1-reta'] },
];

export type Option = { id: string; label: string };

export const GLP1_CONDITIONS: Option[] = [
  { id: 'high-blood-pressure', label: 'High blood pressure' },
  { id: 'type2-or-prediabetes', label: 'Type 2 diabetes or prediabetes' },
  { id: 'high-cholesterol', label: 'High cholesterol' },
  { id: 'sleep-apnea', label: 'Sleep apnea' },
  { id: 'heart-disease', label: 'Heart disease' },
  { id: 'fatty-liver', label: 'Fatty liver' },
  { id: 'pcos', label: 'PCOS' },
  { id: 'none', label: 'None of these' },
];

export const GLP1_SAFETY_HISTORY: Option[] = [
  { id: 'gallbladder-disease', label: 'Gallbladder disease' },
  { id: 'kidney-disease', label: 'Kidney disease' },
  { id: 'ibd', label: 'Inflammatory bowel disease (IBD)' },
  { id: 'diabetic-retinopathy', label: 'Diabetic retinopathy' },
  { id: 'depression-suicidal', label: 'Depression or suicidal thoughts' },
  { id: 'none', label: 'None of these' },
];

export const GLP1_INTERACTING_MEDS: Option[] = [
  { id: 'insulin', label: 'Insulin' },
  { id: 'sulfonylurea', label: 'A sulfonylurea (for example glipizide or glimepiride)' },
  { id: 'oral-birth-control', label: 'Oral birth control' },
  { id: 'none', label: 'None of these' },
];

export interface Glp1Health {
  dob: string;
  sex: 'female' | 'male';
  heightFt: number;
  heightIn: number;
  weightLb: number;
  goalWeightLb?: number;
  conditions: string[];
  safetyHistory: string[];
  priorGlp1: 'never' | 'current' | 'past';
  priorGlp1Drug?: string;
  priorGlp1Dose?: string;
  interactingMeds: string[];
  otherMeds: string;
  allergies: string;
}

/** Ids of knockout questions answered Yes (Yes = not eligible). */
export function failedKnockouts(answers: Record<string, boolean>): string[] {
  return SCREENING[GLP1_LANE].knockouts.map((k) => k.id).filter((id) => answers[id] === true);
}

export interface Glp1BodyInput {
  skuId: string;
  autoShip: boolean;
  answers: Record<string, boolean>;
  health: Glp1Health;
  typedName: string;
  contact: { firstName: string; lastName: string; email: string; phone: string };
  testToken?: string;
  /** First-touch attribution (privacy-minimal; see scripts/first-touch.ts). */
  src?: FirstTouch;
  /** Ambassador ref code (pp-ref), already validated. */
  ref?: string;
  /** Optional care coordinator call after approval (unchecked by default). */
  followUpCall?: boolean;
  /** Wording version the signer saw on the page (required so a caller cannot forget it). */
  consentVersion: string;
}

/** The exact POST body for /api/push-patch-pre-intake (lane glp1). */
export function buildGlp1Body(i: Glp1BodyInput) {
  return {
    lane: GLP1_LANE,
    skuId: i.skuId,
    autoShip: i.autoShip,
    screening: { version: GLP1_SCREENING_VERSION, answers: i.answers },
    health: i.health,
    signature: { typedName: i.typedName },
    contact: i.contact,
    followUpCall: i.followUpCall === true,
    consentVersion: i.consentVersion,
    ...(i.testToken ? { t: i.testToken } : {}),
    ...(i.src ? { src: i.src } : {}),
    ...(i.ref ? { ref: i.ref } : {}),
  } as {
    lane: string; skuId: string; autoShip: boolean;
    screening: { version: string; answers: Record<string, boolean> };
    health: Glp1Health; signature: { typedName: string };
    contact: Glp1BodyInput['contact']; followUpCall: boolean; consentVersion: string; t?: string; src?: FirstTouch; ref?: string;
  };
}
