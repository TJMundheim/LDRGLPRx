// Payment, consent and refund wording for physician-approved direct-buy products (/go/glp-1, /go/push-patch,
// their thank-you pages, /refund-policy, /terms 6.3). One switch: CHARGE_ON_APPROVAL in src/lib/siteMode.ts.
//   false (live today): pay at checkout, full refund if the physician does not clear you. Word for word as before.
//   true: card saved at checkout, charged only if the physician approves. Wording approved for drafting by TJ
//         2026-12-03; attorney (TJ's sister-in-law) reviews by walking the test-mode flow as a patient.
// Turn it on ONLY in the same deploy as the new payment flow. Brief: docs/plan/charge-on-approval-brief-2026-12-03.md
import { CHARGE_ON_APPROVAL } from '../lib/siteMode';

/** Date printed on /refund-policy once the switch is on. Set it to the go-live date when the switch flips. */
export const CHARGE_ON_APPROVAL_EFFECTIVE = '2026-12-18';

export interface RefundPolicySection { heading: string; paragraphs: string[] }

export function paymentCopy(on: boolean) {
  if (!on) {
    return {
      glp1HeroSub: 'Choose your medicine, answer a short health form, and one of our network’s licensed physicians reviews it. If you are approved, your medicine is prepared for you. If not, you are refunded.',
      glp1AutoShip: 'Auto-ship every 4 weeks. Skip or cancel any time.',
      glp1AutoShipTerms: 'Auto-ship every 4 weeks. Skip or cancel any time.',
      glp1NotChargedAuto: '',
      glp1PlanPick: '',
      glp1Fine: 'Prescription medicine is provided only if one of our network’s licensed physicians decides it is right for you. If you are not cleared before anything ships, your payment is refunded in full.',
      glp1HealthIntro: 'About 3 minutes. After you pay, one of our network’s licensed physicians reviews your answers during business hours, 9 a.m. to 5 p.m. Central. If you are not cleared, your payment is refunded.',
      glp1ConsentPayment: 'If I am not cleared before anything is ordered for me, my payment is refunded.',
      glp1ThanksNotCleared: 'If the physician approves it, they choose your dose, and we email you when your medicine is on its way. If you are not cleared, your payment is refunded in full within 10 business days.',
      payButton: 'Continue to payment',
      cardSavedH1: '',
      cardSavedLine: '',
      marketingConsentLabel: '',
      promoCodeLabel: '',
      promoApplyButton: '',
      promoApplied: '',
      promoCheckFailed: '',
      promoRefCheckFailed: '',
      notChargedBold: '',
      notChargedBody: '',
      notChargedBodyUnknown: '',
      thankYouH1: 'Payment received.',
      thankYouHelp: 'We could not load your order status just now. Your payment is safe. Check your receipt email, or write to',
      ppFineCheckout: 'Secure checkout by Stripe. Apple Pay, Google Pay and cards accepted. Not cleared? Full refund. Final once shipped.',
      ppFineSteps: 'Before checkout: a 30-second safety check and a 2-minute health form. After you pay, one of our network\'s licensed physicians reviews your order within an hour during business hours, then your kit ships direct. Prepared within 1–3 business days, then ground delivery in 3–5 business days.',
      ppRefundQuestion: 'What is your refund policy?',
      ppRefundAnswer: 'Not cleared? Full refund. Final once shipped.',
      ppHealthIntro: 'About 2 minutes. After you pay, one of our network\'s licensed physicians reviews your answers within an hour during business hours, 9 a.m. to 5 p.m. Central. If you are not cleared, your payment is refunded within 10 business days.',
      ppConsentPayment: 'If I am not cleared before anything ships, my payment is refunded in full within 10 business days.',
      ppConsentPaymentLegacy: 'If I am not cleared before anything ships, my payment is refunded in full within 10 business days.',
      ppNotChargedAuto: '',
      ppAutoShipNoCodes: '',
      ppAutoShipQuoteFailed: '',
      ppPlanPick: '',
      ppAutoShipTerms: '',
      ppThanksAutoShip: '',
      ppOneTimeFine: 'All six-patch sets are one-time purchases, not subscriptions.',
      ppThanksNotCleared: 'If you are not cleared, your payment is refunded in full within 10 business days.',
      ppThanksCleared: 'If cleared, your patches are prepared within 1–3 business days, then ground delivery in 3–5 business days.',
      termsNotCandidate: 'If a provider determines that you are not a candidate for treatment during your initial consultation, you may be eligible for a refund of medication costs (excluding consultation fees).',
      refundPolicySection: null as RefundPolicySection | null,
    };
  }
  return {
    glp1HeroSub: 'Choose your medicine, answer a short health form, and save a card. One of our network’s licensed physicians reviews your answers. Your card is charged only if you are approved. If you are not, you pay nothing.',
    glp1AutoShip: 'Auto-ship every 4 weeks. Starts only if you are approved. Your first order is charged at the amount shown at checkout. Each refill is charged at that medicine\u2019s auto-ship price, shown on this page and at checkout, every 4 weeks until you cancel. Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.',
    glp1AutoShipTerms: 'Auto-ship starts only if a physician approves your order. You are charged every 4 weeks until you cancel. The $50 off stays on every order for as long as auto-ship stays on. Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.',
    glp1NotChargedAuto: 'The next screen only saves your card. If you\u2019re approved, which can be the same day, your card is charged {price}, then {price} every 4 weeks until you cancel.',
    glp1PlanPick: 'Please choose auto-ship or one month only before you buy.',
    glp1Fine: `Prescription medicine is provided only if one of our network’s licensed physicians decides it is right for you. Your card is saved at checkout and charged only if you are approved, for the amount shown at checkout and never more. If you are not cleared, nothing is charged.`,
    glp1HealthIntro: 'About 3 minutes. Next you save a card at secure checkout. Nothing is charged then. One of our network’s licensed physicians reviews your answers during business hours, 9 a.m. to 5 p.m. Central, and your card is charged only if you are approved.',
    glp1ConsentPayment: "I understand my card is saved at checkout and charged only if the physician approves my order. The first order is charged at the amount shown at checkout, and never more. If I am not cleared, I am not charged. If I chose auto-ship, it begins only after approval, and each refill is then charged at that medicine's auto-ship price, also shown at checkout, every 4 weeks until I cancel. Once my medicine has been ordered from the pharmacy, it cannot be returned or refunded.",
    glp1ThanksNotCleared: `If the physician approves it, they choose your dose, your card is charged the amount shown at checkout, and we email you a receipt and let you know when your medicine is on its way. If you are not cleared, nothing is charged.`,
    payButton: 'Continue to secure checkout',
    cardSavedH1: 'Card saved.',
    cardSavedLine: 'Card saved. You\u2019re charged only if the physician approves.',
    marketingConsentLabel: 'Send me occasional emails from My4MLife. Unsubscribe anytime.',
    promoCodeLabel: 'Have a discount code?',
    promoApplyButton: 'Apply',
    promoApplied: 'Code {code} applied',
    promoCheckFailed: 'We couldn\u2019t check that code just now. You can still continue: the total is shown on the next screen before you save your card.',
    promoRefCheckFailed: 'Any link discount is shown on the next screen before you save your card.',
    notChargedBold: 'You won\u2019t be charged unless a physician approves your order.',
    notChargedBodyUnknown: 'The next screen only saves your card and shows your total. If you\u2019re approved, which can be the same day, your card is charged that total.',
    notChargedBody: 'The next screen only saves your card. If you\u2019re approved, which can be the same day, your card is charged {total}.',
    thankYouH1: 'Order received.',
    thankYouHelp: 'We could not load your order status just now. Nothing has been charged. Check your email, or write to',
    ppFineCheckout: 'Secure checkout by Stripe. Your card is saved, not charged, and charged only if a physician approves your order. Final once shipped.',
    ppFineSteps: 'Before checkout: a 30-second safety check and a 2-minute health form. At checkout you save a card. One of our network\'s licensed physicians reviews your order within an hour during business hours, and your card is charged only if you are approved. Then your kit ships direct. Prepared within 1–3 business days, then ground delivery in 3–5 business days.',
    ppRefundQuestion: 'When is my card charged?',
    ppRefundAnswer: 'Your card is charged only if a physician approves your order. Not cleared? Nothing is charged. Final once shipped.',
    ppHealthIntro: 'About 2 minutes. Next you save a card at secure checkout. Nothing is charged then. One of our network\'s licensed physicians reviews your answers within an hour during business hours, 9 a.m. to 5 p.m. Central, and your card is charged only if you are approved.',
    ppConsentPayment: "I understand my card is saved at checkout and charged only if the physician approves my order, for no more than the amount shown at checkout. If I am not cleared, I am not charged. If I chose auto-ship, it begins only after approval, and a new set is then charged at the auto-ship price shown at checkout and shipped every 6 weeks until I cancel or my prescription's refills run out.",
    ppConsentPaymentLegacy: 'I understand my card is saved at checkout and charged only if the physician approves my order, for no more than the amount shown at checkout. If I am not cleared, I am not charged.',
    ppNotChargedAuto: 'The next screen only saves your card. If you\u2019re approved, which can be the same day, your card is charged {total}, then {total} every 6 weeks until you cancel.',
    ppAutoShipNoCodes: 'Auto-ship is already $100 off every order. Codes can\u2019t be combined with it.',
    ppAutoShipQuoteFailed: 'We couldn\u2019t load your auto-ship price just now. You can still continue: the total is shown on the next screen before you save your card.',
    ppPlanPick: 'Please choose auto-ship or one set only before you buy.',
    ppAutoShipTerms: 'Auto-ship starts only if a physician approves your order. A new set is charged and shipped every 6 weeks until you cancel or your prescription\u2019s refills run out. The $100 off stays on every order for as long as auto-ship stays on. Cancel any time, at least 48 hours before the next billing date: support@my4mlife.com.',
    ppThanksAutoShip: 'If you chose auto-ship, a new set is charged and shipped every 6 weeks until you cancel or your prescription\u2019s refills run out. Cancel at least 48 hours before the next billing date: support@my4mlife.com.',
    ppOneTimeFine: 'A one-set order is a one-time purchase. Auto-ship is optional: choose it above and a new set comes every 6 weeks.',
    ppThanksNotCleared: 'If you are not cleared, nothing is charged.',
    ppThanksCleared: 'If cleared, your card is charged and we email you a receipt. Your patches are prepared within 1–3 business days, then ground delivery in 3–5 business days.',
    termsNotCandidate: 'For orders that need a physician’s approval, your card is saved at checkout and charged only if the physician approves, for no more than the amount shown at checkout. If you are not approved, you are not charged. Live video visits are paid when you book and are non-refundable once completed.',
    refundPolicySection: {
      heading: 'Orders that need a physician’s approval',
      paragraphs: [
        'For prescription orders reviewed by one of our network’s licensed physicians without a live visit (such as GLP-1 and the Push Patch), you save a card at checkout. Nothing is charged at checkout. Your card is charged only if the physician approves your order, and never more than the amount shown at checkout. The review itself is free.',
        'If the physician says no, nothing is charged.',
        'If your card cannot be charged after approval, we email you a secure link to update it. Nothing is ordered or shipped until the charge goes through.',
        'If you chose auto-ship for a GLP-1 medicine, it starts only after approval. The first order is charged at the amount shown at checkout. Each refill is then charged at that medicine’s auto-ship price, also shown at checkout, every 4 weeks until you cancel. The $50 off stays on every order for as long as auto-ship stays on. Any other auto-ship renews at the price shown when you chose it, until you cancel. Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.',
        'If you chose auto-ship for the Push Patch, it starts only after approval. The first set is charged at the amount shown at checkout. A new set is then charged at the auto-ship price shown at checkout, which is $100 off the one-set price, and shipped every 6 weeks until you cancel or your prescription’s refills run out. The $100 off stays on every order for as long as auto-ship stays on. Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.',
        'Once your medicine or kit has been ordered from the pharmacy or has shipped, the charge is final.',
        'Live video visits ($249, such as testosterone and menopause care) are paid when you book. The consult rules below apply to them.',
      ],
    } as RefundPolicySection | null,
  };
}

export type PaymentCopy = ReturnType<typeof paymentCopy>;
export const PAY: PaymentCopy = paymentCopy(CHARGE_ON_APPROVAL);
