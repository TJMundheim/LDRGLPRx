// GLP stacks for /go/glp-1 (add-on) and /go/glp-super. Server source of truth:
// lambdas/_shared/push-patch-checkout/src/stacks.ts. tests/glp-stacks.test.ts fails if the two drift.
// Contract and copy limits: docs/plan/glp-packages-2026-12-18.md.
// "tesa" = a GLP + tesamorelin. "super" = a GLP + tesamorelin + a Metabolic Push Patch set in boxes 1 and 2 of every 3.
// Customer copy: "may help" at most, compounded, not FDA-approved, the combination has not been studied together.
import { GLP1_PRODUCTS, buildGlp1Body, failedKnockouts, type Glp1BodyInput, type Glp1Health } from './glp1';
import { SCREENING } from './screening';

export type StackKind = 'tesa' | 'super';
export interface StackOffer { skuId: string; name: string; listUsd: number; autoUsd: number }

/** Off the one-month price on every auto-ship order. An ambassador's customer gets the same amount off one month, decided by the server. */
export const STACK_OFF_USD: Record<StackKind, number> = { tesa: 75, super: 100 };
const LIST_USD: Record<StackKind, Record<string, number>> = {
  tesa: { 'glp1-sema': 599, 'glp1-tirzep': 649, 'glp1-reta': 695 },
  super: { 'glp1-sema': 1049, 'glp1-tirzep': 1099, 'glp1-reta': 1149 },
};
// The PURE marks let the bundler drop all of this from the live page while SHOW_GLP_STACKS is off.
const offers = (kind: StackKind): Record<string, StackOffer> => Object.fromEntries(GLP1_PRODUCTS.map((p) => [p.skuId, {
  skuId: `${p.skuId}-${kind}`,
  name: kind === 'tesa' ? `${p.name} + Tesamorelin` : `Super Stack with ${p.name}`,
  listUsd: LIST_USD[kind][p.skuId],
  autoUsd: LIST_USD[kind][p.skuId] - STACK_OFF_USD[kind],
}]));
/** By kind, then by the plain GLP sku. */
export const STACK_OFFERS: Record<StackKind, Record<string, StackOffer>> = { tesa: /* @__PURE__ */ offers('tesa'), super: /* @__PURE__ */ offers('super') };

/** Takes the plain GLP sku or the stack sku. */
export const stackOffer = (kind: StackKind, sku: string): StackOffer | null =>
  STACK_OFFERS[kind][sku.replace(/-(tesa|super)$/, '')] ?? null;
export const stackPriceText = (usd: number): string => '$' + usd.toLocaleString('en-US');
/** "$524 every 4 weeks" / "$599 for one month" */
export const stackPlanPrice = (o: StackOffer, plan: string): string =>
  plan === 'auto' ? `${stackPriceText(o.autoUsd)} every 4 weeks` : `${stackPriceText(o.listUsd)} for one month`;

export const STACK_SCREEN_VERSIONS: Record<StackKind, string> = { tesa: 'glp1-tesa-screen-v1', super: 'glp1-super-screen-v1' };
/** Versions of the stackConsent() wording below. The server only accepts these, so change both together. */
export const STACK_CONSENT_VERSIONS: Record<StackKind, string> = { tesa: 'consent-telehealth-glp1-tesa-v1', super: 'consent-telehealth-glp1-super-v1' };

// ---- Safety questions, asked after the GLP ones -------------------------------------------------
export interface StackQuestion {
  id: string;
  question: string;
  /** knockout: Yes stops the stack. area: No stops it. placement: either answer is fine. */
  kind: 'knockout' | 'area' | 'placement';
  ifYes?: string;
}
const TESA_QUESTIONS: StackQuestion[] = [
  { id: 'cancer', kind: 'knockout', question: 'Do you have cancer now, or are you still being treated for cancer?' },
  { id: 'pituitary', kind: 'knockout', question: 'Have you ever had a pituitary problem, a pituitary tumor or surgery, radiation to your head, or a serious head injury?' },
  { id: 'tesa-allergy', kind: 'knockout', question: 'Are you allergic to tesamorelin or mannitol?' },
];
/** The Push Patch questions a super stack needs, in the Push Patch page's own words. Pregnancy is already a GLP question. */
const patchQuestions = (): StackQuestion[] => {
  const pp = SCREENING['push-patch'];
  return [
    ...['seizures', 'pacemaker'].map((id): StackQuestion => ({ id, kind: 'knockout', question: pp.knockouts.find((k) => k.id === id)!.question })),
    { id: 'suitableArea', kind: 'area', question: pp.suitableAreaQuestion! },
    ...pp.placement.map((p): StackQuestion => ({ id: p.id, kind: 'placement', question: p.question, ifYes: p.ifYes })),
  ];
};
export const STACK_QUESTIONS: Record<StackKind, StackQuestion[]> = {
  tesa: TESA_QUESTIONS,
  super: /* @__PURE__ */ TESA_QUESTIONS.concat(/* @__PURE__ */ patchQuestions()),
};

/** 'glp' = a GLP question stops any order. 'stack' = only this combination is out. */
export function stackScreenResult(kind: StackKind, a: Record<string, boolean>): 'pass' | 'glp' | 'stack' {
  if (failedKnockouts(a).length) return 'glp';
  const bad = STACK_QUESTIONS[kind].some((q) => (q.kind === 'knockout' && a[q.id] === true) || (q.kind === 'area' && a[q.id] === false));
  return bad ? 'stack' : 'pass';
}

/** Failed tesamorelin answers, for health.addOnDeclined on a plain GLP order. The patch answers don't matter for a GLP. */
export const declinedAddOn = (a: Record<string, boolean>): string[] => TESA_QUESTIONS.map((q) => q.id).filter((id) => a[id] === true);

// ---- POST body ----------------------------------------------------------------------------------
export interface TesaHealth { sugarOrRetinopathy: boolean; ghUse: boolean; pastCancer: boolean }
export type StackHealth = Glp1Health & { tesa: TesaHealth; patch?: { woundOrScar: boolean } };

/** buildGlp1Body plus the stack fields. The wound or scar answer is health information, not a screening answer, so it goes in health.patch. */
export function buildStackBody({ kind, tesa, ...i }: Omit<Glp1BodyInput, 'consentVersion'> & { kind: StackKind; tesa: TesaHealth }) {
  const ids = [...SCREENING['glp1'].knockouts.map((k) => k.id), ...STACK_QUESTIONS[kind].filter((q) => q.kind !== 'placement').map((q) => q.id)];
  const health: StackHealth = { ...i.health, tesa, ...(kind === 'super' ? { patch: { woundOrScar: i.answers['woundOrScar'] } } : {}) };
  return {
    ...buildGlp1Body({ ...i, consentVersion: STACK_CONSENT_VERSIONS[kind] }),
    screening: { version: STACK_SCREEN_VERSIONS[kind], answers: Object.fromEntries(ids.map((id) => [id, i.answers[id]])) },
    health,
  };
}

// ---- Copy ---------------------------------------------------------------------------------------
// How long auto-ship runs has one wording everywhere: "until you cancel or your prescription’s refills run out". A test holds every copy of it
// together; written out each time because a shared constant would stay in the live script while the flag is off.
const AMBASSADOR_LINE = 'If you came through an ambassador’s link, the lower price shows at checkout.';

/** The box above the submit button. */
export function stackNotCharged(o: StackOffer, plan: string): string {
  const order = `Your order: ${o.name}. `;
  const auto = stackPriceText(o.autoUsd);
  if (plan === 'auto') return `${order}The next screen only saves your card. If you’re approved, which can be the same day, your card is charged ${auto}, then ${auto} every 4 weeks until you cancel or your prescription’s refills run out.`;
  return `${order}The price for one month is ${stackPriceText(o.listUsd)}. ${AMBASSADOR_LINE} The next screen only saves your card and shows your total. If you’re approved, which can be the same day, your card is charged that total.`;
}

/** The stacks' own payment paragraph. Kept apart from the plain GLP one, so an edit there can't change what a stack patient signs. */
const CONSENT_PAYMENT = 'I understand my card is saved at checkout and charged only if the physician approves my order. The first order is charged at the amount shown at checkout, and never more. If I am not cleared, I am not charged. If I chose auto-ship, it begins only after approval, and each refill is then charged at this combination’s auto-ship price, also shown at checkout, every 4 weeks until I cancel or my prescription’s refills run out. Once my medicine has been ordered from the pharmacy, it cannot be returned or refunded.';

/** Same structure as the GLP consent on the page. {glp} becomes the medicine the customer chose. */
export function stackConsent(kind: StackKind): { before: string[]; risks: string[]; after: string[] } {
  const sup = kind === 'super';
  return {
    before: [
      `By signing below, I consent to an asynchronous telehealth review of my order for ${sup ? '{glp}, tesamorelin and the Metabolic Push Patch' : '{glp} and tesamorelin'}. One of our network’s licensed physicians will review the health information I submit here, without a live video or phone visit, and decide whether this combination is appropriate for me. The physician sets ${sup ? 'the doses of both injections' : 'both doses'} and can say no. I understand this review cannot include a physical exam, depends on my answers being complete and truthful, and that the physician may decide I am not cleared.`,
      `I understand that ${sup ? '{glp}, tesamorelin and the Metabolic Push Patch are' : '{glp} and tesamorelin are'} compounded and are not FDA-approved. This combination has not been studied together, so its risks and benefits together are not fully known. The main risks are:`,
    ],
    risks: [
      'Tesamorelin can raise blood sugar.',
      'Tesamorelin can raise IGF-1, a growth hormone marker.',
      'Redness, itching, pain or swelling where the shot goes in.',
      'Joint pain or swelling.',
      'An allergic reaction, which can be serious.',
      'The GLP can cause nausea, vomiting, diarrhea or constipation.',
      ...(sup ? ['The patch can cause redness or irritation where you wear it.'] : []),
    ],
    after: [
      CONSENT_PAYMENT,
      `I agree to give accurate information about my medications, allergies, conditions and screening answers, and to tell my physician about any change in my health. Telehealth is not for emergencies; in a medical emergency I will call 911. I may withdraw this consent at any time without affecting my right to future care. My health information is handled under the My4MLife Privacy Policy and applicable privacy law. I authorize My4MLife and our network’s licensed physicians to share my name, shipping address and phone number with ${sup ? 'each pharmacy partner that fills' : 'the pharmacy partner that fills'} my order. I am of legal adult age and a resident of the United States.`,
    ],
  };
}

/** /refund-policy, next to the GLP and Push Patch auto-ship paragraphs. */
export const STACK_REFUND = 'If you chose auto-ship for a GLP stack, it starts only after approval. The first order is charged at the amount shown at checkout. Each refill is then charged at that stack’s auto-ship price, also shown at checkout, every 4 weeks until you cancel or your prescription’s refills run out. That price is $75 off the one-month price for a GLP with tesamorelin, and $100 off for the Super Stack. It stays on every order for as long as auto-ship stays on. Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.';

export const STACK_BOXES: { title: string; when: string; patch: boolean; text: string }[] = [
  { title: 'Box 1', when: 'After you’re approved', patch: true, text: 'Your GLP, tesamorelin and your first Metabolic Push Patch set.' },
  { title: 'Box 2', when: '4 weeks later', patch: true, text: 'Your GLP, tesamorelin and your second Metabolic Push Patch set.' },
  { title: 'Box 3', when: '4 weeks after that', patch: false, text: 'Your GLP and tesamorelin. No patch set in this box.' },
];

/** /go/glp-1/thank-you for a stack order. */
export const STACK_SKUS = /* @__PURE__ */ Object.values(STACK_OFFERS).flatMap((k) => Object.values(k).map((o) => o.skuId));
export const STACK_THANKS = { kicker: 'GLP stack', title: 'Order received | GLP stack | My4MLife', dose: ['they choose your dose', 'they choose the doses'] };

export const STACK_COPY = {
  // The add-on at the start of the order window
  orderLabel: 'Your order:',
  addLabel: 'Add tesamorelin',
  addOptional: '(optional)',
  addText: 'Tesamorelin signals your body to release more of its own growth hormone. It has been studied for belly fat in other groups of people, but not together with a GLP.',
  addTotal: 'Total with tesamorelin:',
  addTotalOn: 'Added. Your total is now',
  addMoreQuestions: 'Please answer the 3 extra safety questions at the end of the list below.',
  addMore: 'The physician sets both doses and can say no. Both medicines are compounded and are not FDA-approved. In greater Dallas–Fort Worth, the pharmacy-filled syringes are for the GLP only.',
  addAuto: 'You are charged every 4 weeks until you cancel or your prescription’s refills run out. That price stays while auto-ship stays on.',
  addOnce: AMBASSADOR_LINE,
  already: 'Already getting a GLP from us? Write to support@my4mlife.com before you order, so you don’t get two.',
  addNoNewYear: 'The New Year offer is for a GLP by itself. It does not apply to this order.',
  groupTesa: 'Tesamorelin questions',
  groupPatch: 'Push Patch questions',

  // The three health questions
  healthLegend: 'Questions about tesamorelin',
  healthHelp: 'Yes or no is fine. The physician needs to know before choosing a dose.',
  sugarQ: 'Do you have diabetes, prediabetes, high blood sugar or diabetic eye disease (retinopathy)?',
  ghQ: 'Do you use growth hormone, or a peptide that raises it, such as sermorelin or ipamorelin?',
  pastQ: 'Have you had cancer in the past?',

  // When only the combination is out
  fitTitle: 'This combination isn’t right for you.',
  fitText: 'Based on your answers, we can’t add tesamorelin to your order. You can still order {glp} by itself.',
  fitSeen: 'The physician will see that answer when they review your order.',
  declinedNote: 'You answered Yes to a tesamorelin question. The physician will see that answer when they review your order.',
  fitGo: 'Continue with {glp} by itself',
  fitSuperTitle: 'The Super Stack isn’t right for you.',
  fitSuperText: 'Based on your answers, we can’t offer this combination. You can still ask for a GLP by itself. A physician reviews that order too.',
  fitSuperGo: 'See the GLP by itself',
  fitBack: 'Change my answers',

  // /go/glp-super
  superTitle: 'The Super Stack | My4MLife',
  superDescription: 'A GLP, tesamorelin and the Metabolic Push Patch in one order, reviewed by our network’s licensed physicians.',
  superH1: 'The Super Stack',
  superH1Sub: 'A GLP, tesamorelin and the Metabolic Push Patch in one order.',
  superChips: ['From $949 every 4 weeks on auto-ship', 'Physician-reviewed', 'No visit to a clinic'],
  whatH: 'What’s in it',
  what: [
    { name: 'A GLP', text: 'A weekly injection that may help quiet your appetite. You choose which one below.' },
    { name: 'Tesamorelin', text: 'An injection that signals your body to release more of its own growth hormone. It has been studied for belly fat in other groups of people, but not together with a GLP.' },
    { name: 'Metabolic Push Patch', text: 'A patch set with NAD+, MOTS-c and GHK-Cu that may support energy and metabolic health. One set lasts six weeks.' },
  ],
  honest: 'These are compounded and are not FDA-approved, and this combination has not been studied together. The physician sets the doses of both injections and can say no.',
  whenH: 'What comes when',
  whenLead: 'On auto-ship, a box comes every 4 weeks. The patch set ships separately and may arrive on a different day.',
  whenAfter: 'One patch set lasts six weeks, so two sets cover 12 weeks. After box 3, the pattern starts again. Every payment is the same, even for the box with no patch set.',
  whenOnce: 'If you order one month only, you get box 1 and no repeat charges.',
  chooseH: 'Choose your GLP',
  chooseLead: 'First pick how you want to order, then pick your GLP. The price covers the whole stack.',
  superAlready: 'Already getting a GLP from us, or Push Patches on auto-ship? Write to support@my4mlife.com before you order, so you don’t get two.',
  superTerms: 'Auto-ship starts only if a physician approves your order. You are charged every 4 weeks until you cancel or your prescription’s refills run out. The $100 off stays on every order for as long as auto-ship stays on. Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.',
  superDfw: 'In greater Dallas–Fort Worth, the pharmacy fills each GLP syringe to the dose your physician prescribes, and one of our own care coordinators, not a delivery company, brings it to your door and answers your questions in person. This is for the GLP only, not for tesamorelin or the patches, and for greater DFW only. Everything else ships by standard shipping. The physician review is free.',
  planAuto: 'Auto-ship every 4 weeks: $100 off every order',
  planAutoSmall: 'Best price. Stays $100 off while auto-ship stays on.',
  planOnce: 'One month only',
  planOnceSmall: `One order, no repeat charges. ${AMBASSADOR_LINE}`,
  superTerm: 'GLP + tesamorelin + patch sets',
  superBuy: 'Buy the stack with',
};

/** Answers from the server. Nothing has been charged in any of these cases. */
export const STACK_MESSAGES = {
  400: 'Something is missing. Please check that every question has an answer and try again. If you still see this, refresh the page and start over.',
  410: 'This link has expired. Nothing was charged. Please write to support@my4mlife.com for a new one.',
  503: 'We can’t take an order for this combination right now. Nothing was charged. Please try again in a few minutes, or write to support@my4mlife.com.',
  other: 'We could not open checkout. Nothing was charged. Please try again in a moment.',
  offline: 'We could not open checkout. Please check your connection and try again.',
};

/** Older pages that mention tesamorelin. Same flag, so they change in the same release as the stacks. */
export const TESA_COPY = {
  rxCard: 'Signals your body to release more of its own growth hormone. It has been studied for belly fat in other groups of people. Compounded and not FDA-approved.',
  listItem: ': signals your body to release more of its own growth hormone; compounded and not FDA-approved',
  home: 'Growth-hormone and repair peptides, matched to your goals. One is tesamorelin, which signals your body to release more of its own growth hormone.',
  doors: 'Growth-hormone and repair peptides matched to your goals. One is tesamorelin, which signals your body to release more of its own growth hormone.',
  rxTitle: 'Tesamorelin Rx | My4MLife',
  rxDescription: 'Tesamorelin signals your body to release more of its own growth hormone. It is compounded and not FDA-approved. Free telemedicine consult. A physician decides if it is right for you.',
  consultLabel: 'Tesamorelin',
};
