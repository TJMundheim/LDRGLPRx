// HTML pages returned to the physician after one tap. Titles/bodies are fixed strings (never user data).
export const page = (title: string, body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">` +
  `<title>${title}</title><style>` +
  `body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f6f8;` +
  `font:16px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#1b2733}` +
  `main{max-width:420px;margin:16px;padding:32px 24px;background:#fff;border-radius:12px;` +
  `box-shadow:0 2px 12px rgba(0,0,0,.08);text-align:center}h1{font-size:22px;margin:0 0 8px}p{margin:0;color:#4a5a68}` +
  `button{margin-top:20px;width:100%;padding:18px 16px;border:0;border-radius:10px;color:#fff;font:700 19px Arial,sans-serif;cursor:pointer}` +
  `</style></head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;

type Prov = { id: string; name: string; credentials: string; default?: boolean };
const ENT: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENT[c]!);
const label = (p: Prov): string => esc(p.credentials ? `${p.name}, ${p.credentials}` : p.name);
// "Signing as" picker: select for 2+ providers, read-only line + hidden input for one, nothing for none.
const picker = (roster: Prov[]): string => {
  if (roster.length === 0) return '';
  if (roster.length === 1) {
    return `<p>Signing as: ${label(roster[0]!)}</p><input type="hidden" name="provider" value="${esc(roster[0]!.id)}">`;
  }
  const def = roster.find((p) => p.default) ?? roster[0]!;
  const opts = roster.map((p) => `<option value="${esc(p.id)}"${p === def ? ' selected' : ''}>${label(p)}</option>`).join('');
  return `<p><label>Signing as <select name="provider">${opts}</select></label></p>`;
};

// Refills select (approve only): 0-8 six-week boxes, default 8 (one year).
// intervalDays set → monthly Rx lane (GLP-1) wording; otherwise Push Patch six-week boxes.
const refillsPicker = (intervalDays?: number): string =>
  `<p><label>Refills authorized (${intervalDays ? `one month each, every ${Math.round(intervalDays / 7)} weeks` : '6-week boxes'}) <select name="refills">${Array.from({ length: 9 }, (_, i) => 8 - i)
    .map((n) => `<option value="${n}"${n === 8 ? ' selected' : ''}>${n}</option>`).join('')}</select></label></p>` +
  `<p style="font-size:14px">8 = ${intervalDays ? 'eight months' : 'one year'}. 0 = no refills; the patient comes back for review.</p>`;

// Step 1 of 2: GET renders this; only the form POST acts. The token is base64url but is escaped anyway.
const confirm = (action: 'approve' | 'decline', token: string, roster: Prov[] = [], dose = '', intervalDays?: number): string => {
  const t = token.replace(/[^A-Za-z0-9_-]/g, '');
  const [label, bg, note] = action === 'approve'
    ? ['Confirm approve', '#1b7f3b', 'Approving sends the patient the welcome email and forwards the order.']
    : ['Confirm decline', '#b00020', 'Declining queues a refund for admin approval and sends the patient the not-cleared email. Nothing is sent to the pharmacy.'];
  return page(action === 'approve' ? 'Approve this order?' : 'Decline this order?',
    `${note}</p><form method="post" action=""><input type="hidden" name="t" value="${t}">` +
    `${action === 'approve' ? picker(roster) + dose + refillsPicker(intervalDays) : ''}` +
    `<button type="submit" style="background:${bg}">${label}</button></form><p>`);
};

// Approve outcome -> page. charge is set only under charge-on-approval.
export const approvedPage = (charge: string | undefined, mailOk: boolean): string =>
  charge === 'failed' ? (mailOk ? pages.approvedCardFailed() : pages.approvedCardFailedMailFailed())
  : charge === 'overquote' ? pages.approvedOverquote()
  : charge === 'pending' ? pages.approvedPending()
  : charge === 'needs-review' ? pages.approvedNeedsReview()
  : mailOk ? pages.approved() : pages.approvedMailFailed();
export const declinedPage = (mailOk: boolean, newFlow?: boolean): string =>
  newFlow ? (mailOk ? pages.declinedNewFlow() : pages.declinedNewFlowMailFailed()) : mailOk ? pages.declined() : pages.declinedMailFailed();

export const pages = {
  confirm,
  approved: () => page('Approved', 'Welcome email sent and order forwarded.'),
  approvedMailFailed: () => page('Approved', 'The decision is recorded, but an email failed to send. Notify the coordinator.'),
  approvedCardFailed: () => page('Approved', 'Approved. The card did not go through; the patient has been emailed a link to update it.'),
  approvedCardFailedMailFailed: () => page('Approved', 'Approved. The card did not go through, and the email with the update link failed to send. Notify the coordinator.'),
  approvedOverquote: () => page('Approved, not charged', 'Approved, but the card was NOT charged: the invoice total exceeded the quoted price. Notify TJ.'),
  approvedPending: () => page('Approved', "Approved. The payment is still processing; you'll get no further action from this page."),
  approvedNeedsReview: () => page('Approved, not charged', 'Approved, but the card was NOT charged: the order needs review. TJ has been alerted.'),
  declinedNewFlow: () => page('Declined', 'Declined. Nothing was charged; the patient has been emailed.'),
  declinedNewFlowMailFailed: () => page('Declined', 'Declined. Nothing was charged, but the patient email failed to send. Notify the coordinator.'),
  declined: () => page('Declined', 'A refund is queued for admin approval.'),
  declinedMailFailed: () => page('Declined', 'A refund is queued for admin approval, but the patient email failed to send. Notify the coordinator.'),
  decided: (state: string) => page('Already decided', `Current state: ${state.replace(/[^a-z-]/gi, '')}`),
  badProvider: () => page('Provider not recognized', 'Nothing was changed. Reload the link and choose a provider from the list.'),
  doseRequired: (stack = false) => page('Dose required', stack ? 'Nothing was changed. This stack needs both doses: reload the link, choose the weekly GLP dose and type the tesamorelin dose and schedule.'
    : 'Nothing was changed. Reload the link and choose a dose to approve this GLP-1 order.'),
  badRefills: () => page('Refills not recognized', 'Nothing was changed. Reload the link and choose 0 to 8 refills.'),
  invalid: () => page('Link invalid', 'This link is not valid. Use the buttons in the original review email.'),
  error: () => page('Something went wrong', 'Nothing was changed. Try again, or contact the coordinator.'),
};
