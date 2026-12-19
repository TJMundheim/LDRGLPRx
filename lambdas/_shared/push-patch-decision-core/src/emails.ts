// Patient + fulfillment emails. Copy source: docs/launch/push-patch/async-visit-copy.md (sections 2 and 3).
// Customer copy never names the pharmacy/fulfillment partner and never carries a formula, dose or reason.
import { deliveryLine, dfwStatus } from './dfw-zip';
import { blendFor, esc } from './blends';
import { send } from './mailer';
import { rxProduct, RX_PRODUCTS } from './rx-products';
import { stackKind } from './stacks';
import { glpLabel, patientBox, stackShipText } from './stack-emails';

const TAGLINE = "Don't lose your identity and your dignity while you still have a choice.";
const BRAND_URL = 'https://my4mlife.com/?utm_source=push-patch&utm_medium=email&utm_campaign=welcome';
// Welcome only: tagline stays, with the brand line directly under it. Decline (and refund/reminder emails) carry no tagline.
const BRAND_LINE = `Push Patch is brought to you by My4MLife (${BRAND_URL}), where we help you protect your mind for the long run.`;
const FOOTER_BODY =
  'These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, prevent or alleviate any condition. Results vary by person.\n\n' +
  'You received this email because you placed a Push Patch order at my4mlife.com. Your health information is handled under our Privacy Policy: https://my4mlife.com/privacy';
export const FOOTER = `My4MLife\nMy4MLIFE LLC, operating as My4MLife, 1205 Hall Johnson Rd, Colleyville, TX 76034\n\n${FOOTER_BODY}`;
// Rx refill emails (non-Push-Patch products): same company block and privacy line, order sentence not tied to Push Patch.
const RX_FOOTER = `My4MLife\nMy4MLIFE LLC, operating as My4MLife, 1205 Hall Johnson Rd, Colleyville, TX 76034\n\nYou received this email because you ordered a prescription refill from My4MLife. Your health information is handled under our Privacy Policy: https://my4mlife.com/privacy`;
const WELCOME_FOOTER = `My4MLife\nMy4MLIFE LLC, operating as My4MLife, 1205 Hall Johnson Rd, Colleyville, TX 76034\n${TAGLINE}\n${BRAND_LINE}\n\n${FOOTER_BODY}`;

// Welcome-only card inviting the buyer to the free assessment (copy: async-visit-copy.md, "Welcome email — assessment invitation").
const ASSESS_URL = 'https://my4mlife.com/assessment?src=push-patch-buyer';
const ASSESS_HEAD = 'Your free MindSpan assessment';
const ASSESS_BODY = "As a Push Patch customer, you're invited to take our free 20-question MindSpan assessment. It shows where your brain health stands today, and when you finish you get the book, the Logbook and our app, all free.";
const ASSESS_TEXT = `${ASSESS_HEAD}\n${ASSESS_BODY}\nTake the assessment: ${ASSESS_URL}`;
const ASSESS_HTML = `<p><strong>${esc(ASSESS_HEAD)}</strong><br>${esc(ASSESS_BODY)}</p>` +
  `<p><a href="${esc(ASSESS_URL)}" style="display:inline-block;padding:10px 20px;background:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:4px;">Take the assessment</a></p>`;

const toHtml = (text: string): string => text.split('\n\n').map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const mail = (to: string, subject: string, text: string, html: string = toHtml(text)) => send({ to, subject, text, html, from: 'support' });

export function sendWelcome(to: string, firstName: string, sku: string): Promise<void> {
  const text = `Hi ${firstName},\n\nOne of our network's licensed physicians has reviewed your answers and cleared your ${blendFor(sku).name} Push Patch set. Your payment stands and there is nothing more to do today.\n\n` +
    `What happens next\n1. Your kit ships direct. Our pharmacy partner ships your six-patch set straight to the address you confirmed. Your kit is prepared within 1–3 business days and ships by ground; delivery typically takes 3–5 business days after it ships. You will get a shipping confirmation email with tracking.\n` +
    `2. Your set. Six single-use patches, one for each week of the six-week set, with the blend vials and sterile water that go with them.\n` +
    `3. You apply it yourself. No needle at any step. One patch a week, worn for 12 hours.\n\n` +
    `How to apply (from the manufacturer's instructions)\n1. Prepare. On clean, dry skin. Add the sterile water provided to the powder vial, cap it and shake to mix. Press the white pad of the patch against the open vial, turn it over, and wet the whole pad.\n` +
    `2. Apply. Peel the backing and press the patch down flat, like kinesiology tape. Pull the activation tab all the way out.\n` +
    `3. Wear. Wear it for 12 hours, then remove it: wet it with warm soapy water and peel slowly. Wait at least 24 hours before using the same spot again. Use one patch a week for six weeks.\n\n` +
    `Follow the insert in your kit for the exact amount of water. Full step-by-step instructions, with a photo for each step: https://my4mlife.com/go/push-patch#wear\n\n` +
    `Do not use the patch if you have epilepsy or seizures, a pacemaker, or metal implants near the patch site, are pregnant, or have a recent wound, skin graft or scar at the patch site. If any of these apply to you now, or change later, do not apply a patch and write to us first.\n\n` +
    `${ASSESS_TEXT}\n\n` +
    `Questions? Reply to this email or write to support@my4mlife.com. A real person reads it.\n\nWelcome aboard.\n\nThe My4MLife team\n\n${WELCOME_FOOTER}`;
  // HTML shows "My4MLife" as the link; plain text shows the URL.
  const html = toHtml(text.replace(`${ASSESS_TEXT}\n\n`, '')).replace('<p>Questions?', `${ASSESS_HTML}<p>Questions?`).replace(esc(`My4MLife (${BRAND_URL})`), `<a href="${esc(BRAND_URL)}">My4MLife</a>`);
  return mail(to, 'Welcome — your Push Patch is approved', text, html);
}

// Decline no longer refunds inline: the refund is queued for admin approval (refundStatus 'pending'),
// so this email states the outcome and the 10-business-day promise only. No reason, no PHI, no amount.
export function sendDeclined(to: string, firstName: string, sku: string): Promise<void> {
  const text = `Hi ${firstName},\n\nYou weren't cleared for the Push Patch. Your refund will be processed within 10 business days.\n\n` +
    `One of our network's licensed physicians reviewed your ${blendFor(sku).name} Push Patch order. Nothing has shipped. The refund returns to the card or wallet you paid with. Your bank may take a few more days to show it.\n\n` +
    `This is not a judgment about you. The review is a safety check. If your health changes, you are welcome to order again.\n\n` +
    `Questions about the refund? Reply to this email or write to support@my4mlife.com. We cannot discuss health details by email or text; if we need to, we will ask you to call.\n\n` +
    `Thank you for trusting us with the order.\n\nThe My4MLife team\n\n${FOOTER}`;
  return mail(to, "You weren't cleared for the Push Patch. Refund within 10 business days", text);
}

// ---- Refills (Phase 1: change/cancel by replying or writing support) ----
const TJ = 'drtj@my4mlife.com';
const tjMail = (subject: string, text: string) => send({ to: TJ, subject, text, html: toHtml(text) });

export function sendRefillShipped(a: { to: string; firstName: string; blendName: string; refillNumber: number; refillsAuthorized: number; nextChargeDate?: string }): Promise<void> {
  const text = `Hi ${a.firstName},\n\nYour next ${a.blendName} Push Patch box is on its way. This is refill ${a.refillNumber} of ${a.refillsAuthorized} on your plan. Our pharmacy partner ships it straight to the address on your first order, and you will get a shipping confirmation email with tracking.\n\n` +
    `Same routine as before: one patch a week for six weeks, worn for 12 hours. Follow the insert in your box.\n\n` +
    (a.nextChargeDate ? `Your next charge is on ${a.nextChargeDate}.\n\n` : '') +
    `Want to change or cancel? Reply to this email or write to support@my4mlife.com and we will take care of it. A real person reads it.\n\nThe My4MLife team\n\n${FOOTER}`;
  return mail(a.to, 'Your next Push Patch box is on its way', text);
}

export function sendRefillNotice(a: { name: string; blendName: string; refillNumber: number; refillsAuthorized: number; ref: string; shipToUpdatedAt?: string }): Promise<void> {
  const upd = a.shipToUpdatedAt ? ` Shipping address updated ${a.shipToUpdatedAt.slice(0, 10)}.` : '';
  return tjMail(`Push Patch refill: ${a.name}`, `Refill sent: ${a.name}, ${a.blendName}, refill ${a.refillNumber} of ${a.refillsAuthorized} (${a.ref}).${upd}`);
}

export function sendRefillPaymentFailed(a: { to: string; firstName: string; hostedInvoiceUrl: string; productName?: string }): Promise<void> {
  if (a.productName) { // manual Rx refill (e.g. Gut-Brain Rx): no Push Patch wording, Rx footer
    const t = `Hi ${a.firstName},\n\nWe could not process the payment for your next ${a.productName} refill, so we have not placed the order yet. You can update your card and pay here: ${a.hostedInvoiceUrl}\n\n` +
      `Once the payment goes through, we place your order right away. Questions? Reply to this email or write to support@my4mlife.com.\n\nThe My4MLife team\n\n${RX_FOOTER}`;
    return mail(a.to, `We couldn't process your ${a.productName} payment`, t);
  }
  const text = `Hi ${a.firstName},\n\nWe could not process the payment for your next Push Patch box, so it has not shipped yet. You can update your card and pay here: ${a.hostedInvoiceUrl}\n\n` +
    `Once the payment goes through, your box ships right away. Questions? Reply to this email or write to support@my4mlife.com.\n\nThe My4MLife team\n\n${FOOTER}`;
  return mail(a.to, "We couldn't process your Push Patch payment", text);
}

// Ids only: no health detail in email. TJ routes this to the provider.
export function sendRefillChangeReported(a: { contactId: string; encounterId: string }): Promise<void> {
  return tjMail('Push Patch refill: patient reported a change',
    `A patient answered "Yes, something changed" on the refill page. No refill was charged or shipped.\n\nContact: ${a.contactId}\nEncounter: ${a.encounterId}\n\nPlease route this to the provider for review.`);
}

// Reorder reminders (n = 1 about 5 weeks after shipping, n = 2 about 6 weeks). Link = signed one-click reorder link.
// No PHI beyond first name + blend name.
export function sendRefillReminder(a: { to: string; firstName: string; blendName: string; link: string; n: 1 | 2; productName?: string; intervalDays?: number }): Promise<void> {
  const rx = a.productName !== undefined;
  const wk = (d: number) => Math.round(d / 7);
  const intro = rx
    ? (a.n === 1
      ? `Your last fill went out about ${wk((a.intervalDays ?? 30) - 7)} weeks ago, so you're about a week from running out of your ${a.productName}.`
      : `Just a reminder: your last fill went out about ${wk(a.intervalDays ?? 30)} weeks ago, so your ${a.productName} supply should be about used up.`)
    : a.n === 1
    ? `Your last box shipped about 5 weeks ago, so you're about a week from running out.`
    : `Just a reminder: your last box shipped about 6 weeks ago, so your ${a.blendName} Push Patch set should be about used up.`;
  const tail = `Just confirm your health and shipping address haven't changed, then check out. Prefer it automatic? Choose auto-ship on the next screen.`;
  const text = `Hi ${a.firstName},\n\n${intro}\n\nReorder here: ${a.link}\n\n${tail}\n\nQuestions? Reply to this email or write to support@my4mlife.com. A real person reads it.\n\nThe My4MLife team\n\n${rx ? RX_FOOTER : FOOTER}`;
  // Plain text link only (visible URL = real URL), no button: keeps mail filters calm.
  const linkP = `<p>Reorder here: <a href="${esc(a.link)}">${esc(a.link)}</a></p>`;
  const html = toHtml(text.replace(`Reorder here: ${a.link}\n\n`, '')).replace(`<p>${esc(tail)}`, `${linkP}<p>${esc(tail)}`);
  const what = rx ? a.productName : 'Push Patch';
  return mail(a.to, a.n === 1 ? `Time to reorder your ${what}` : `Reminder: reorder your ${what}`, text, html);
}

// Refills used up or expired: a quick re-review through the normal order flow. Sent once.
// Manual Rx products (productName set) have no self-serve order flow: the patient replies and we set up the next step.
export function sendRefillReReview(a: { to: string; firstName: string; productName?: string }): Promise<void> {
  if (a.productName) {
    const t = `Hi ${a.firstName},\n\nYour current ${a.productName} refill plan has run its course, so before your next fill your provider needs to take a fresh look. Reply to this email or write to support@my4mlife.com and we will set it up with you.\n\n` +
      `Questions? A real person reads every reply.\n\nThe My4MLife team\n\n${RX_FOOTER}`;
    return mail(a.to, `Time for a quick check-in on your ${a.productName}`, t);
  }
  const text = `Hi ${a.firstName},\n\nIt's time for a quick re-review. Your current refill plan has run its course, so before your next box one of our network's physicians needs to take a fresh look. It only takes a few minutes: https://my4mlife.com/go/push-patch\n\n` +
    `Questions? Reply to this email or write to support@my4mlife.com. A real person reads it.\n\nThe My4MLife team\n\n${FOOTER}`;
  return mail(a.to, 'Time for a quick re-review of your Push Patch', text);
}

// ---- Manual Rx refills (e.g. Gut-Brain Rx): TJ places the pharmacy order by hand. ----
// Patient copy says "preparing" (never "on its way") and promises no tracking. No health answers anywhere in these emails.
export function sendRefillPreparing(a: { to: string; firstName: string; productName: string; refillNumber: number; refillsAuthorized: number; nextChargeDate?: string; stack?: { sku: string; box: number } }): Promise<void> {
  const text = `Hi ${a.firstName},\n\nWe're preparing your ${a.productName} refill. This is refill ${a.refillNumber} of ${a.refillsAuthorized} on your plan. Our team is placing the order with your pharmacy now, and it goes to the shipping address you gave us.\n\n${a.stack ? patientBox(a.stack.sku, a.stack.box) : ''}` +
    (a.nextChargeDate ? `Your next charge is on ${a.nextChargeDate}.\n\n` : '') +
    `Want to change or cancel, or something doesn't look right? Reply to this email or write to support@my4mlife.com. A real person reads it.\n\nThe My4MLife team\n\n${RX_FOOTER}`;
  return mail(a.to, `We're preparing your ${a.productName} refill`, text);
}

export interface ManualShipTo { name?: string; line1?: string; line2?: string; city?: string; state?: string; postalCode?: string }
// Internal, PHI-minimal: name, phone, address and product only. Pure builder: the order handler sends it through its email-sender lambda.
export function buildManualRefillOrderEmail(a: { productName: string; firstName: string; lastName: string; phone: string; refillNumber: number; refillsAuthorized: number; ref: string; shipTo?: ManualShipTo; dose?: string; contents?: string }): { subject: string; text: string; html: string } {
  const full = `${a.firstName} ${a.lastName}`.trim();
  const initial = a.lastName ? ` ${a.lastName.trim().charAt(0).toUpperCase()}.` : '';
  const s = a.shipTo;
  const addr = s?.line1
    ? [s.name || full, s.line1, s.line2, `${s.city ?? ''}, ${s.state ?? ''} ${s.postalCode ?? ''}`.trim()].filter(Boolean).join('\n')
    : 'NO ADDRESS ON FILE: get the shipping address from the patient before ordering.';
  const text = `Place the pharmacy order for this paid refill.\n\nProduct: ${a.productName}\n${GLP_NAMES.has(a.productName) ? `Delivery: ${deliveryFor(s?.postalCode, a.contents)}\n` : ''}${a.dose ? `Dose: ${a.dose} (as approved)\n` : ''}Refill: ${a.refillNumber} of ${a.refillsAuthorized}\nPatient: ${full}\nPhone: ${a.phone || '(none on file)'}\n\n${a.contents ? `${a.contents}\n\n` : ''}Ship to:\n${addr}\n\nRef: ${a.ref}\n\nThe patient has been told we are preparing the refill. No tracking is promised.`;
  return { subject: `[ACTION NEEDED] Place pharmacy order: ${a.firstName.trim()}${initial}, ${a.productName} refill ${a.refillNumber} of ${a.refillsAuthorized}`, text, html: toHtml(text) };
}

// ---- GLP-1 lane (Sema / Tirzep / Reta): approved by the physician network, TJ places the pharmacy order by hand. ----
const GLP1_FOOTER = `My4MLife\nMy4MLIFE LLC, operating as My4MLife, 1205 Hall Johnson Rd, Colleyville, TX 76034\n\nYou received this email because you placed a GLP-1 order at my4mlife.com. Your health information is handled under our Privacy Policy: https://my4mlife.com/privacy`;
const glp1Name = (sku: string) => rxProduct(sku)?.name ?? 'GLP-1';
const glpFooter = (sku: string) => (stackKind(sku) ? GLP1_FOOTER.replace('a GLP-1 order', 'a GLP stack order') : GLP1_FOOTER);
// Pharmacy-filled syringes are only agreed for the GLP, so a stack's line (contents set) says to ask about the tesamorelin.
const deliveryFor = (zip: unknown, contents?: string) => deliveryLine(zip) + (contents && dfwStatus(zip) === 'dfw' ? ' (GLP only; ask the pharmacy how the tesamorelin comes)' : '');
const GLP_NAMES = new Set(Object.entries(RX_PRODUCTS).filter(([k]) => k.startsWith('glp1')).map(([, v]) => v.name));

const glpShip = (sku: string) => (stackKind(sku) ? stackShipText(sku)
  : "Your medication ships after the pharmacy fills it. We are placing the order for you now, and it goes to the shipping address you confirmed. We'll email you tracking as soon as it ships.");

// followUpCall: the patient checked the optional care coordinator box on the order form. First approval only, never on refills.
export function sendGlp1Welcome(to: string, firstName: string, sku: string, followUpCall = false): Promise<void> {
  const call = followUpCall ? 'You asked for a call. A care coordinator will call you within one business day, between 10 a.m. and 4 p.m. Central.\n\n' : '';
  const text = `Hi ${firstName},\n\nOne of our network's licensed physicians has reviewed your answers and approved your ${glp1Name(sku)}. Your payment stands and there is nothing more to do today.\n\n` +
    `What happens next\n${glpShip(sku)}\n\n${patientBox(sku, 1)}${call}` +
    `Questions? Reply to this email or write to support@my4mlife.com. A real person reads it.\n\nWelcome aboard.\n\nThe My4MLife team\n\n${glpFooter(sku)}`;
  return mail(to, `Welcome: your ${glpLabel(sku)} is approved`, text);
}

export function sendGlp1Declined(to: string, firstName: string, sku: string): Promise<void> {
  const text = `Hi ${firstName},\n\nYou weren't cleared for the ${glpLabel(sku)}. Your refund will be processed within 10 business days.\n\n` +
    `One of our network's licensed physicians reviewed your ${glp1Name(sku)} order. Nothing has shipped. The refund returns to the card or wallet you paid with. Your bank may take a few more days to show it.\n\n` +
    `This is not a judgment about you. The review is a safety check. If your health changes, you are welcome to order again.\n\n` +
    `Questions about the refund? Reply to this email or write to support@my4mlife.com. We cannot discuss health details by email or text; if we need to, we will ask you to call.\n\nThe My4MLife team\n\n${glpFooter(sku)}`;
  return mail(to, `You weren't cleared for the ${glpLabel(sku)}. Refund within 10 business days`, text);
}

// TJ only: everything needed to place the pharmacy order by hand. Pure builder.
export function buildGlp1OrderEmail(a: { firstName: string; lastName: string; dob?: string; productName: string; dose: string; phone: string; ship?: { name?: string | null; address?: Record<string, string | null> | null } | null; autoShip: boolean; encounterId: string; testMode?: boolean; followUpCall?: boolean; contents?: string }): { subject: string; text: string; html: string } {
  const full = `${a.firstName} ${a.lastName}`.trim();
  const initial = a.lastName ? ` ${a.lastName.trim().charAt(0).toUpperCase()}.` : '';
  const ad = a.ship?.address ?? {};
  const addr = ad['line1']
    ? [a.ship?.name || full, ad['line1'], ad['line2'], `${ad['city'] ?? ''}, ${ad['state'] ?? ''} ${ad['postal_code'] ?? ''}`.trim()].filter(Boolean).join('\n')
    : 'NO ADDRESS ON FILE: get the shipping address from the patient before ordering.';
  const todo = a.contents ? 'Place the pharmacy order for this approved GLP stack patient: the GLP and the tesamorelin. Neither has been sent to any pharmacy.' : 'Place the pharmacy order for this approved GLP-1 patient. Nothing has been sent to any pharmacy.';
  const text = `${todo}\n\n${a.followUpCall ? `CALL REQUESTED: care coordinator call within one business day, ${a.phone || '(none on file)'}\n\n` : ''}Patient: ${full}\nDOB: ${a.dob || '(none on file)'}\nProduct: ${a.productName}\nDose: ${a.dose}\nDelivery: ${deliveryFor(ad['postal_code'], a.contents)}\nPhone: ${a.phone || '(none on file)'}\nAuto-ship: ${a.autoShip ? 'yes (every 4 weeks)' : 'no'}\n\n${a.contents ? `${a.contents}\n\n` : ''}Ship to:\n${addr}\n\nEncounter: ${a.encounterId}`;
  return { subject: `${a.testMode ? '[TEST] ' : ''}[ACTION NEEDED] Place pharmacy order: ${a.firstName.trim()}${initial} · ${a.productName} · ${a.contents ? 'box 1' : a.dose}`, text, html: toHtml(text) };
}
export const sendGlp1OrderEmail = (a: Parameters<typeof buildGlp1OrderEmail>[0]): Promise<void> => {
  const m = buildGlp1OrderEmail(a);
  return send({ to: TJ, subject: m.subject, text: m.text, html: m.html });
};

// ---- Charge on approval: the card is saved at checkout and charged only after the physician approves. ----
// Lane-aware: GLP-1 uses its footer and product name, no tagline; Push Patch matches today's emails.
const isGlp1 = (sku: string) => sku.startsWith('glp1');
const laneFooter = (sku: string) => (isGlp1(sku) ? glpFooter(sku) : FOOTER);
const laneLabel = (sku: string) => (isGlp1(sku) ? glpLabel(sku) : 'Push Patch');
const laneProduct = (sku: string) => (isGlp1(sku) ? glp1Name(sku) : `${blendFor(sku).name} Push Patch`);
const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const HELP = 'Questions? Reply to this email or write to support@my4mlife.com. A real person reads it.';
const SIGN = 'The My4MLife team';
const linkButton = (url: string, label: string) => `<p><a href="${esc(url)}" style="display:inline-block;padding:10px 20px;background:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:4px;">${esc(label)}</a></p>`;
// Text carries the visible URL; html swaps the "Update your card: URL" paragraph for a button.
const withUpdateLink = (to: string, subject: string, text: string, url: string) =>
  mail(to, subject, text, toHtml(text.replace(`Update your card: ${url}\n\n`, '')).replace(/<p>Once|<p>This link/, (m) => `${linkButton(url, 'Update your card')}${m}`));

// amountCents = what was charged today; renewalCents = what each auto-ship refill bills (the quote's renewal price, else list; an old first-order offer lowers only the first charge).
// autoShipPrice = the quote carries the $50 auto-ship price, so the refill line says so instead of "the full monthly price".
export function sendApprovedCharged(to: string, firstName: string, sku: string, amountCents: number, opts: { autoShip: boolean; intervalDays: number; renewalCents: number; autoShipPrice?: boolean; singleOrder?: boolean }): Promise<void> {
  const amt = usd(amountCents);
  const ship = isGlp1(sku)
    ? glpShip(sku)
    : `Your kit ships direct. Our pharmacy partner ships your six-patch set straight to the address you confirmed. Your kit is prepared within 1–3 business days and ships by ground; delivery typically takes 3–5 business days after it ships. You will get a shipping confirmation email with tracking.`;
  const renew = opts.singleOrder
    ? `This is a single order. Nothing more will be charged.\n\n`
    : opts.autoShip
    ? `Your next order ships every ${opts.intervalDays} days at ${usd(opts.renewalCents)}${opts.autoShipPrice ? ', your auto-ship price,' : opts.renewalCents === amountCents ? '' : ', the full monthly price,'} until you cancel${isGlp1(sku) && !stackKind(sku) ? '' : " or your prescription's refills run out"}. To skip or cancel, write to support@my4mlife.com at least 48 hours before the next billing date.\n\n`
    : '';
  const text = `Hi ${firstName},\n\nOne of our network's licensed physicians has reviewed your answers and approved your ${laneProduct(sku)}. Your card was charged ${amt} today.\n\n` +
    `What happens next\n${ship}\n\n${renew}${HELP}\n\n${SIGN}\n\n${laneFooter(sku)}`;
  return mail(to, `Your ${laneLabel(sku)} is approved and your card was charged`, text);
}

export function sendDeclinedNothingCharged(to: string, firstName: string, sku: string): Promise<void> {
  const text = `Hi ${firstName},\n\nYou weren't cleared for the ${laneLabel(sku)}. Nothing was charged, so there is no refund to wait for.\n\n` +
    `One of our network's licensed physicians reviewed your ${laneProduct(sku)} order. Nothing has shipped.\n\n` +
    `This is not a judgment about you. The review is a safety check. If your health changes, you are welcome to order again.\n\n` +
    `Questions? Reply to this email or write to support@my4mlife.com. We cannot discuss health details by email or text; if we need to, we will ask you to call.\n\n${SIGN}\n\n${laneFooter(sku)}`;
  return mail(to, `You weren't cleared for the ${laneLabel(sku)}. Nothing was charged`, text);
}

export function sendCardFailed(to: string, firstName: string, sku: string, amountCents: number, updateUrl: string): Promise<void> {
  const text = `Hi ${firstName},\n\nThe physician approved your ${laneProduct(sku)}, but your card didn't go through for ${usd(amountCents)}. Sometimes the bank just wants you to confirm it's you. Nothing has been charged and nothing has shipped.\n\n` +
    `Update your card: ${updateUrl}\n\nOnce the payment goes through, we place your order right away. This link works for 7 days.\n\n${HELP}\n\n${SIGN}\n\n${laneFooter(sku)}`;
  return withUpdateLink(to, `Your ${laneLabel(sku)} is approved. We need a new card to finish your order`, text, updateUrl);
}

export function sendCardFailReminder(to: string, firstName: string, sku: string, amountCents: number, updateUrl: string, day: 1 | 3): Promise<void> {
  const lead = day === 1
    ? `A quick reminder: your ${laneProduct(sku)} is approved, but your card didn't go through for ${usd(amountCents)}. Nothing has been charged and nothing has shipped.`
    : `Your ${laneProduct(sku)} is approved, but your card still hasn't gone through for ${usd(amountCents)}. Your order closes in 4 days. Nothing has been charged and nothing has shipped.`;
  const text = `Hi ${firstName},\n\n${lead}\n\nUpdate your card: ${updateUrl}\n\nOnce the payment goes through, we place your order right away.\n\n${HELP}\n\n${SIGN}\n\n${laneFooter(sku)}`;
  const subject = day === 1 ? `Reminder: update your card to finish your ${laneLabel(sku)} order` : `Last reminder: your ${laneLabel(sku)} order closes in 4 days`;
  return withUpdateLink(to, subject, text, updateUrl);
}

export function sendChargeClosed(to: string, firstName: string, sku: string): Promise<void> {
  const text = `Hi ${firstName},\n\nWe could not complete your ${laneProduct(sku)} order because your card didn't go through, so we have closed it. Nothing was charged and nothing shipped.\n\n` +
    `Want to start again? Reply to this email or write to support@my4mlife.com and we will help you restart it.\n\n${SIGN}\n\n${laneFooter(sku)}`;
  return mail(to, `Your ${laneLabel(sku)} order has closed. Nothing was charged`, text);
}

// TJ-only operational alert (no patient copy, no health info). testMode adds the "[TEST] " subject prefix.
export const alertTj = (subject: string, text: string, testMode = false): Promise<void> =>
  send({ to: TJ, subject: `${testMode ? '[TEST] ' : ''}${subject}`, text, html: toHtml(text) });
