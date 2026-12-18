// Ambassador application confirmation (formId 'ambassador-application'), from Dr. TJ.
// Pure: fields in, {subject, html, text} out. No medicine names, prices or income claims.
import { esc } from './templates';

type Fields = Record<string, unknown>;
const SUBJECT = 'Your My4MLife ambassador application';
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export function composeAmbassadorConfirmation(f: Fields): { subject: string; html: string; text: string } {
  const first = str(f.name).split(/\s+/)[0] ?? '';
  const lines: Array<(e: (s: string) => string) => string> = [
    (e) => `Hi ${e(first)},`.replace('Hi ,', 'Hi,'),
    () => 'Thank you for applying to be a My4MLife ambassador. Dr. TJ reviews every application personally.',
    () => 'Within two business days you will hear from us with next steps. If you are approved, you will get a short agreement to sign, then your personal link and ready-to-use posts.',
    () => "Until then, please don't post anything about My4MLife.",
    () => 'Dr. TJ',
  ];
  const build = (e: (s: string) => string) => lines.map((l) => l(e));
  const p = 'margin:0 0 14px;font-size:15px;line-height:1.6;color:#1A2E1E';
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:28px">${build(esc)
    .map((l) => `<p style="${p}">${l}</p>`).join('')}</div>`;
  return { subject: SUBJECT, html, text: `${build((s) => s).join('\n\n')}\n` };
}
