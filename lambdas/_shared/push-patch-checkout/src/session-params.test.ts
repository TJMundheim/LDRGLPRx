import { describe, it, expect } from 'vitest';
import prices from './push-patch-prices.json';
import { buildPushPatchSessionParams, buildLaneSessionParams, buildApprovalSessionParams } from './session-params';
import { buildOrderQuote, toQuoteMetadata } from './order-quote';
import { setGlp1PricesForTest } from './lanes';

const testPrices = (prices as unknown as Record<string, Record<string, string>>).test;
const SKU = 'push-patch-wolverine';
const screenMeta = { screen_v: 'pp-screen-v2', screen_area: 'yes', screen_denied: 'seizures,pacemaker,pregnant', screen_placement: 'woundOrScar:no', screen_at: '2026-10-15T00:00:00.000Z' };
const base = { skuId: SKU, mode: 'test' as const, contactId: 'c_abc', intakeId: 'int_123', screenMeta };

describe('buildPushPatchSessionParams', () => {
  it('returns null for a non-Push-Patch sku or a missing price', () => {
    expect(buildPushPatchSessionParams({ ...base, skuId: 'biome-ns-ultra' })).toBeNull();
    expect(buildPushPatchSessionParams({ ...base, skuId: 'push-patch-nope' })).toBeNull();
  });

  it('uses catalog price, payment mode, shipping, urls', () => {
    const p = buildPushPatchSessionParams(base)!;
    expect(p.mode).toBe('payment');
    expect(p.line_items).toEqual([{ price: testPrices[SKU], quantity: 1 }]);
    expect(p.success_url).toBe(`https://www.my4mlife.com/go/push-patch/thank-you?session_id={CHECKOUT_SESSION_ID}&sku=${SKU}`);
    expect(p.cancel_url).toBe(`https://www.my4mlife.com/go/push-patch?sku=${SKU}`);
    expect(p.shipping_address_collection).toEqual({ allowed_countries: ['US'] });
  });

  it('prefills customer_email and receipt_email when an email is given', () => {
    const p = buildPushPatchSessionParams({ ...base, email: 'a@b.co' })!;
    expect(p.customer_email).toBe('a@b.co');
    expect(p.payment_intent_data).toEqual({ receipt_email: 'a@b.co' });
  });

  it('omits email fields when no email', () => {
    const p = buildPushPatchSessionParams(base)!;
    expect(p.customer_email).toBeUndefined();
    expect(p.payment_intent_data).toBeUndefined();
  });

  it('metadata carries contactId, intakeId, sku, wear, screen_* and isDemo', () => {
    const p = buildPushPatchSessionParams(base)!;
    expect(p.metadata).toMatchObject({ contactId: 'c_abc', intakeId: 'int_123', skuIds: SKU, wear: '12h', ...screenMeta, isDemo: 'true' });
    expect(buildPushPatchSessionParams({ ...base, mode: 'live' })!.metadata.isDemo).toBe('false');
  });

  it('includes firstName and phone in metadata only when given', () => {
    expect(buildPushPatchSessionParams(base)!.metadata).not.toHaveProperty('firstName');
    expect(buildPushPatchSessionParams(base)!.metadata).not.toHaveProperty('phone');
    const p = buildPushPatchSessionParams({ ...base, firstName: 'Sam', phone: '5125550100' })!;
    expect(p.metadata).toMatchObject({ firstName: 'Sam', phone: '5125550100' });
  });

  it('phone collection is on without a phone and off with one', () => {
    expect(buildPushPatchSessionParams(base)!.phone_number_collection).toEqual({ enabled: true });
    expect(buildPushPatchSessionParams({ ...base, phone: '5125550100' })!.phone_number_collection).toBeUndefined();
  });

  it('test price replaces the line item and is flagged in metadata', () => {
    const testPrice = { currency: 'usd' as const, unit_amount: 200 as const, product_data: { name: 'x' } };
    const p = buildPushPatchSessionParams({ ...base, testPrice })!;
    expect(p.line_items).toEqual([{ price_data: testPrice, quantity: 1 }]);
    expect(p.metadata.test_price).toBe('true');
    expect(buildPushPatchSessionParams(base)!.metadata).not.toHaveProperty('test_price');
  });

  it('asks for promotional-email consent only when STRIPE_PROMO_CONSENT=on', () => {
    expect(buildPushPatchSessionParams(base)!).not.toHaveProperty('consent_collection');
    process.env['STRIPE_PROMO_CONSENT'] = 'on';
    try {
      expect(buildPushPatchSessionParams(base)!.consent_collection).toEqual({ promotions: 'auto' });
    } finally {
      delete process.env['STRIPE_PROMO_CONSENT'];
    }
  });

  it('allows promotion codes only when STRIPE_PROMO_CODES=on', () => {
    expect(buildPushPatchSessionParams(base)!).not.toHaveProperty('allow_promotion_codes');
    process.env['STRIPE_PROMO_CODES'] = 'off';
    try {
      expect(buildPushPatchSessionParams(base)!).not.toHaveProperty('allow_promotion_codes');
      process.env['STRIPE_PROMO_CODES'] = 'on';
      expect(buildPushPatchSessionParams(base)!.allow_promotion_codes).toBe(true);
    } finally {
      delete process.env['STRIPE_PROMO_CODES'];
    }
  });

  it('promo codes flag leaves consent_collection unaffected', () => {
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      expect(buildPushPatchSessionParams(base)!).not.toHaveProperty('consent_collection');
      process.env['STRIPE_PROMO_CONSENT'] = 'on';
      expect(buildPushPatchSessionParams(base)!.consent_collection).toEqual({ promotions: 'auto' });
    } finally {
      delete process.env['STRIPE_PROMO_CODES'];
      delete process.env['STRIPE_PROMO_CONSENT'];
    }
  });

  it('a partner promotion code becomes discounts and omits allow_promotion_codes (flag on or off)', () => {
    const input = { ...base, promotionCodeId: 'promo_abc', partnerRef: 'GLOWSPA' };
    const off = buildPushPatchSessionParams(input)!;
    expect(off.discounts).toEqual([{ promotion_code: 'promo_abc' }]);
    expect(off).not.toHaveProperty('allow_promotion_codes');
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      const on = buildPushPatchSessionParams(input)!;
      expect(on.discounts).toEqual([{ promotion_code: 'promo_abc' }]);
      expect(on).not.toHaveProperty('allow_promotion_codes');
    } finally {
      delete process.env['STRIPE_PROMO_CODES'];
    }
  });

  it('a no-discount partner (partnerRef, no promotionCodeId) gets no discounts and no code box, even with STRIPE_PROMO_CODES on', () => {
    const input = { ...base, partnerRef: 'HERITAGE' };
    const off = buildPushPatchSessionParams(input)!;
    expect(off).not.toHaveProperty('discounts');
    expect(off).not.toHaveProperty('allow_promotion_codes');
    expect(off.metadata.partnerRef).toBe('HERITAGE');
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      const on = buildPushPatchSessionParams(input)!;
      expect(on).not.toHaveProperty('discounts');
      expect(on).not.toHaveProperty('allow_promotion_codes');
      expect(on.metadata.partnerRef).toBe('HERITAGE');
    } finally {
      delete process.env['STRIPE_PROMO_CODES'];
    }
  });

  it('partnerRef rides in metadata only when given', () => {
    expect(buildPushPatchSessionParams({ ...base, promotionCodeId: 'promo_abc', partnerRef: 'GLOWSPA' })!.metadata.partnerRef).toBe('GLOWSPA');
    expect(buildPushPatchSessionParams(base)!.metadata).not.toHaveProperty('partnerRef');
  });

  it('without a promotion code id the params carry no discounts and keep the flag behavior', () => {
    expect(buildPushPatchSessionParams(base)!).not.toHaveProperty('discounts');
    process.env['STRIPE_PROMO_CODES'] = 'on';
    try {
      const p = buildPushPatchSessionParams(base)!;
      expect(p.allow_promotion_codes).toBe(true);
      expect(p).not.toHaveProperty('discounts');
    } finally {
      delete process.env['STRIPE_PROMO_CODES'];
    }
  });

  it('keeps the existing top-level params unchanged (consent_collection off by default)', () => {
    const p = buildPushPatchSessionParams({ ...base, email: 'a@b.co' })!;
    expect(Object.keys(p).sort()).toEqual([
      'cancel_url', 'customer_email', 'line_items', 'metadata', 'mode',
      'payment_intent_data', 'phone_number_collection', 'shipping_address_collection', 'success_url',
    ]);
  });
});

describe('buildApprovalSessionParams', () => {
  const ppQuote = buildOrderQuote({ lane: 'push-patch', skuId: SKU, mode: 'test', partnerRef: 'HERITAGE' })!;
  const input = { contactId: 'c_abc', intakeId: 'int_123', screenMeta, email: 'a@b.co', firstName: 'Sam', phone: '5125550100', partnerRef: 'HERITAGE', marketingConsent: true, walkthrough: false };
  const FORBIDDEN = ['line_items', 'discounts', 'allow_promotion_codes', 'payment_intent_data', 'phone_number_collection', 'consent_collection'];
  const HOST = 'https://www.my4mlife.com';

  it('push-patch: setup-mode shape with no payment-only keys', () => {
    const p = buildApprovalSessionParams(ppQuote, input)!;
    expect(p.mode).toBe('setup');
    expect(p.currency).toBe('usd');
    expect(p.payment_method_types).toEqual(['card']);
    expect(p.customer_creation).toBe('always');
    expect(p.customer_email).toBe('a@b.co');
    expect(p.shipping_address_collection).toEqual({ allowed_countries: ['US'] });
    for (const k of FORBIDDEN) expect(p).not.toHaveProperty(k);
    expect(Object.keys(buildApprovalSessionParams(ppQuote, { ...input, email: undefined })!)).not.toContain('customer_email');
  });

  it('custom_text states the exact dollars and approval-only charge', () => {
    const q = { ...ppQuote, amountCents: 45000 };
    const m = buildApprovalSessionParams(q, input)!.custom_text.submit.message;
    expect(m).toContain('$450.00');
    expect(m).toContain('only if the physician approves');
  });

  it('push-patch metadata matches the lane builder plus approval keys and quote', () => {
    const lane = buildLaneSessionParams({ ...base, email: 'a@b.co', firstName: 'Sam', phone: '5125550100', partnerRef: 'HERITAGE' })!;
    const p = buildApprovalSessionParams(ppQuote, input)!;
    expect(p.metadata).toMatchObject(lane.metadata);
    expect(p.metadata).toMatchObject({ kind: 'approval-order', paymentFlow: 'charge-on-approval', marketingConsent: 'true', wear: '12h', isDemo: 'true' });
    expect(p.metadata).not.toHaveProperty('walkthrough');
    expect(p.metadata).toMatchObject(toQuoteMetadata(ppQuote));
    expect(Object.keys(p.metadata).length).toBeLessThanOrEqual(50);
    expect(buildApprovalSessionParams(ppQuote, { ...input, marketingConsent: false })!.metadata.marketingConsent).toBe('false');
  });

  it('urls equal the lane urls; walkthrough inserts /walkthrough after the host', () => {
    const lane = buildLaneSessionParams(base)!;
    const p = buildApprovalSessionParams(ppQuote, input)!;
    expect(p.success_url).toBe(lane.success_url);
    expect(p.cancel_url).toBe(lane.cancel_url);
    const w = buildApprovalSessionParams(ppQuote, { ...input, walkthrough: true })!;
    expect(w.success_url).toBe(lane.success_url.replace(HOST, `${HOST}/walkthrough`));
    expect(w.cancel_url).toBe(lane.cancel_url.replace(HOST, `${HOST}/walkthrough`));
    expect(w.metadata.walkthrough).toBe('true');
  });

  it('walkthrough cancel_url keeps the token (encoded); token never in metadata or success_url; ignored when not walkthrough', () => {
    const w = buildApprovalSessionParams(ppQuote, { ...input, walkthrough: true, walkthroughToken: 'a b&c' })!;
    expect(w.cancel_url.endsWith('&w=a%20b%26c')).toBe(true);
    expect(w.cancel_url).toContain('/walkthrough/');
    expect(JSON.stringify(w.metadata)).not.toContain('a b');
    expect(w.success_url).not.toContain('w=');
    const n = buildApprovalSessionParams(ppQuote, { ...input, walkthroughToken: 'tok' })!;
    expect(n.cancel_url).not.toContain('tok');
  });

  it('glp1: lane and autoShip metadata match the lane builder, no partnerRef', () => {
    setGlp1PricesForTest({ test: { 'glp1-sema': 'price_once' }, refill: { test: { 'glp1-sema': 'price_28' } } });
    try {
      const q = buildOrderQuote({ lane: 'glp1', skuId: 'glp1-sema', mode: 'test', autoShip: true })!;
      const lane = buildLaneSessionParams({ ...base, skuId: 'glp1-sema', lane: 'glp1', autoShip: true, email: 'a@b.co', firstName: 'Sam', phone: '5125550100' })!;
      const p = buildApprovalSessionParams(q, { ...input, partnerRef: undefined })!;
      expect(p.metadata).toMatchObject(lane.metadata);
      expect(p.metadata).toMatchObject({ lane: 'glp1', autoShip: 'true', kind: 'approval-order' });
      expect(p.metadata).not.toHaveProperty('wear');
      expect(p.success_url).toBe(lane.success_url);
      for (const k of FORBIDDEN) expect(p).not.toHaveProperty(k);
    } finally {
      setGlp1PricesForTest(undefined);
    }
  });

  it('pay-first glp1 auto-ship carries the forever $50 coupon; one-time and $2 test price do not', () => {
    setGlp1PricesForTest({ test: { 'glp1-sema': 'price_once' }, refill: { test: { 'glp1-sema': 'price_28' } } });
    try {
      const mk = (o: object) => buildLaneSessionParams({ ...base, skuId: 'glp1-sema', lane: 'glp1', email: 'a@b.co', ...o })!;
      expect(mk({ autoShip: true }).discounts).toEqual([{ coupon: 'glp-autoship-50' }]);
      expect(mk({ autoShip: false }).discounts).toBeUndefined();
    } finally { setGlp1PricesForTest(undefined); }
  });

  it('glp1 with an offer: partnerRef kept, first price and full refill price both stated', () => {
    const q = { ...ppQuote, lane: 'glp1' as const, skuId: 'glp1-sema', listCents: 32500, amountCents: 27500, autoShip: true, offerId: 'ny27-glp-50', couponId: 'ny27-glp-50' };
    const p = buildApprovalSessionParams(q, { ...input, partnerRef: 'ANN' })!;
    expect(p.metadata).toMatchObject({ partnerRef: 'ANN', q_offerId: 'ny27-glp-50', q_amountCents: '27500' });
    expect(Object.keys(p.metadata).length).toBeLessThanOrEqual(40); // Stripe allows 50; src_* and heard add up to 8
    expect(p.custom_text.submit.message).toContain('$275.00');
    expect(p.custom_text.submit.message).toContain('$325.00 every 4 weeks');
    expect(buildApprovalSessionParams({ ...q, autoShip: false }, input)!.custom_text.submit.message).not.toContain('$325.00');
  });

  it('glp1 auto-ship with no offer still states the refill price (the signed consent says checkout shows it)', () => {
    const q = { ...ppQuote, lane: 'glp1' as const, skuId: 'glp1-sema', listCents: 32500, amountCents: 32500, autoShip: true };
    expect(buildApprovalSessionParams(q, input)!.custom_text.submit.message).toContain('Auto-ship refills are $325.00 every 4 weeks.');
    expect(buildApprovalSessionParams({ ...q, autoShip: false }, input)!.custom_text.submit.message).not.toContain('refills');
  });

  it('glp1 auto-ship with a renewal price states that price, not list', () => {
    const q = { ...ppQuote, lane: 'glp1' as const, skuId: 'glp1-sema', listCents: 32500, amountCents: 27500, renewalCents: 27500, autoShip: true, offerId: 'glp-autoship-50', couponId: 'glp-autoship-50' };
    const m = buildApprovalSessionParams(q, input)!.custom_text.submit.message;
    expect(m).toContain('Auto-ship refills are $275.00 every 4 weeks.');
    expect(m).not.toContain('$325.00');
  });

  it('patch auto-ship states the renewal price every 6 weeks; GLP still says 4 weeks', () => {
    const q = { ...ppQuote, listCents: 65000, amountCents: 55000, renewalCents: 55000, intervalDays: 42, autoShip: true };
    expect(buildApprovalSessionParams(q, input)!.custom_text.submit.message).toContain('Auto-ship refills are $550.00 every 6 weeks.');
    expect(buildApprovalSessionParams({ ...q, autoShip: false }, input)!.custom_text.submit.message).not.toContain('refills');
  });

  it('returns null when the lane has no entry', () => {
    expect(buildApprovalSessionParams({ ...ppQuote, skuId: 'push-patch-nope' }, input)).toBeNull();
  });
});
