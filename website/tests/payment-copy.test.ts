import { describe, it, expect } from 'vitest';
import { paymentCopy } from '../src/data/paymentCopy';

// Charge-on-approval wording (brief: docs/plan/charge-on-approval-brief-2026-12-03.md).
// OFF must be today's pay-first wording, word for word. ON is the new rule.
const off = paymentCopy(false);
const on = paymentCopy(true);

describe('payment copy, switch OFF (today: pay first, refund if not cleared)', () => {
  it('keeps the live GLP-1 wording unchanged', () => {
    expect(off.glp1HeroSub).toContain('If not, you are refunded.');
    expect(off.glp1Fine).toContain('your payment is refunded in full.');
    expect(off.glp1HealthIntro).toContain('After you pay,');
    expect(off.glp1ConsentPayment).toBe('If I am not cleared before anything is ordered for me, my payment is refunded.');
    expect(off.glp1AutoShip).toBe('Auto-ship every 4 weeks. Skip or cancel any time.');
    expect(off.payButton).toBe('Continue to payment');
    expect(off.thankYouH1).toBe('Payment received.');
  });
  it('keeps the live Push Patch wording unchanged', () => {
    expect(off.ppFineCheckout).toBe('Secure checkout by Stripe. Apple Pay, Google Pay and cards accepted. Not cleared? Full refund. Final once shipped.');
    expect(off.ppRefundAnswer).toBe('Not cleared? Full refund. Final once shipped.');
    expect(off.ppConsentPayment).toBe('If I am not cleared before anything ships, my payment is refunded in full within 10 business days.');
    expect(off.ppThanksNotCleared).toBe('If you are not cleared, your payment is refunded in full within 10 business days.');
  });
  it('adds no new refund-policy or terms text', () => {
    expect(off.refundPolicySection).toBeNull();
    expect(off.termsNotCandidate).toContain('you may be eligible for a refund of medication costs');
  });
});

describe('payment copy, switch ON (card saved, charged only if approved)', () => {
  const all = Object.values(on).filter((v): v is string => typeof v === 'string').join('\n');
  it('says the card is charged only if approved, everywhere it talks about payment', () => {
    for (const k of ['glp1HeroSub', 'glp1Fine', 'glp1HealthIntro', 'glp1ConsentPayment', 'ppFineCheckout', 'ppFineSteps', 'ppRefundAnswer', 'ppHealthIntro', 'ppConsentPayment'] as const) {
      expect(on[k], k).toMatch(/charged only if/);
    }
  });
  it('never promises a refund for a decline, never says pay first, never says $0', () => {
    expect(all).not.toMatch(/refunded in full within 10 business days/);
    expect(all).not.toMatch(/After you pay/);
    expect(all).not.toMatch(/Payment received/);
    expect(all).not.toContain('$0');
  });
  it('auto-ship starts only after approval and says how to cancel', () => {
    expect(on.glp1AutoShip).toMatch(/Starts only if you are approved/);
    expect(on.glp1AutoShip).toMatch(/every 4 weeks/);
    expect(on.glp1AutoShip).toMatch(/cancel/i);
    expect(on.glp1ConsentPayment).toMatch(/auto-ship.*begins only after approval/i);
  });
  it('consent, auto-ship line and refund policy all say refills bill at the auto-ship price', () => {
    const refund = on.refundPolicySection!.paragraphs.find((p) => /GLP-1 medicine/.test(p) && /auto-ship/.test(p))!;
    for (const [k, t] of Object.entries({ consent: on.glp1ConsentPayment, autoShip: on.glp1AutoShip, refund })) {
      expect(t, k).toMatch(/first order is charged at the amount shown at checkout/i);
      expect(t, k).toMatch(/each refill is (then )?charged at that medicine['’]s auto-ship price, .*every 4 weeks until (I|you) cancel/i);
      expect(t, k).not.toMatch(/full monthly price/i);
      expect(t, k).not.toMatch(/bills the amount shown|renews at the price shown until/);
    }
    expect(on.ppConsentPaymentLegacy).toBe('I understand my card is saved at checkout and charged only if the physician approves my order, for no more than the amount shown at checkout. If I am not cleared, I am not charged.');
  });
  it('refund policy and terms cover async reviews, failed cards and $249 live visits', () => {
    const rp = on.refundPolicySection!;
    expect(rp.heading).toBeTruthy();
    const body = rp.paragraphs.join(' ');
    expect(body).toMatch(/nothing is charged/i);
    expect(body).toMatch(/update/i); // failed card -> update-card link
    expect(body).toMatch(/\$249/);
    expect(body).toMatch(/paid when you book/);
    expect(on.termsNotCandidate).toMatch(/charged only if/);
    expect(on.termsNotCandidate).toMatch(/paid when you book/);
  });
  it('follows the brand copy rules', () => {
    expect(all.toLowerCase()).not.toContain('retatrutide');
    expect(all.toLowerCase()).not.toContain('coming soon');
    expect(all).not.toMatch(/Dr\. TJ, DC/);
  });
});
