// Self-serve At Work signup client. POSTs to the work-org-signup Lambda and renders the result.
// The endpoint comes from PUBLIC_WORK_SIGNUP_API_URL; the default is the shared HTTP API (live after the Lambda deploy).
import { attachHoneypot, botFields } from './lead-capture';
import { qrSvg } from './qr/qr';

const API: string = (import.meta as any).env?.PUBLIC_WORK_SIGNUP_API_URL ?? 'https://v9svm8ds74.execute-api.us-east-2.amazonaws.com';
export const SIGNUP_ENDPOINT = `${API}/api/work/org-signup`;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export function initSignup(kind: 'employer' | 'peo'): void {
  const root = document.querySelector<HTMLElement>('[data-wk-signup]');
  const form = document.getElementById('su-form') as HTMLFormElement | null;
  if (!root || !form) return;
  attachHoneypot(form);
  const $ = (id: string) => document.getElementById(`su-${id}`) as HTMLInputElement;
  const peoId = new URLSearchParams(location.search).get('peo')?.trim().toLowerCase() ?? '';
  const peoOk = /^[a-z0-9-]{2,32}$/.test(peoId) ? peoId : '';
  if (peoOk) document.getElementById('su-peo-note')?.removeAttribute('hidden');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('error'); const miss = $('missing');
    err.hidden = true; miss.textContent = '';
    const v = (s: string) => $(s).value.trim();
    if (!v('company') || !v('name') || !EMAIL_RE.test(v('email')) || !$('consent').checked) {
      miss.textContent = 'A few answers are still missing: company, your name, a valid work email, and the consent box.';
      return;
    }
    const btn = $('submit') as unknown as HTMLButtonElement; btn.disabled = true;
    let data: any = null;
    try {
      const res = await fetch(SIGNUP_ENDPOINT, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, company: v('company'), name: v('name'), email: v('email'), headcount: v('headcount'),
          logoUrl: v('logo'), ...(kind === 'employer' && peoOk ? { peoId: peoOk } : {}), consent: true, ...botFields(form) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.orgCode) data = j; else if (!res.ok && j.error) err.textContent = j.error;
    } catch (_) { /* shown below */ }
    btn.disabled = false;
    if (!data) { err.textContent = err.textContent || "That didn't go through. Please try again, or use the talk-to-us form. Your answers are still here."; err.hidden = false; return; }
    form.hidden = true;
    const out = document.getElementById('su-result')!;
    const link = kind === 'peo' ? data.peoLink : data.joinLink;
    const qr = qrSvg(link, { label: 'QR code for ' + v('company') });
    out.innerHTML = kind === 'peo'
      ? `<h2 class="wk-h2">Your PEO link is ready</h2><p class="wk-intro">Send this one link to every client company. Each client signs up in about a minute and gets its own free pilot, link and kit with your name beside ours.</p>
         <p class="su-link"><code>${esc(link)}</code></p><div class="su-qr">${qr}</div>
         <div class="su-actions"><button type="button" class="wk-btn" id="su-copy" data-link="${esc(link)}">Copy the PEO link</button></div>
         <p class="wk-note">${v('logo') ? 'Your co-brand logo is saved. ' : ''}We emailed you this link and the next steps.</p>`
      : `<h2 class="wk-h2">Your free pilot is ready</h2><p class="wk-intro">Share this link with your people. Spouses and partners join free.</p>
         <p class="su-link"><code>${esc(link)}</code></p><div class="su-qr">${qr}</div>
         <div class="su-actions"><button type="button" class="wk-btn" id="su-copy" data-link="${esc(link)}">Copy the join link</button>
         <a class="wk-btn su-ghost" href="${esc(data.kitLink)}">Build your launch kit</a></div>
         <p class="wk-note">We emailed you the link and the next steps. Your kit opens with your company already filled in.</p>`;
    out.hidden = false; out.focus({ preventScroll: true });
    document.getElementById('su-copy')?.addEventListener('click', async (ev) => {
      const b = ev.currentTarget as HTMLElement;
      try { await navigator.clipboard.writeText(b.dataset.link ?? ''); b.textContent = 'Copied'; } catch (_) { b.textContent = 'Select the link above to copy'; }
    });
    (window as any).posthog?.capture?.('work_signup_done', { kind, via_peo: !!peoOk });
  });
}
