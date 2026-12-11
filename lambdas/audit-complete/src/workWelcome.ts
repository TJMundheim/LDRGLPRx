// My4MLife at Work: employee welcome email (TJ 2026-12-04). Signed by the team, never Dr. TJ.
// Left out on purpose: product stack, Rx card, consumer Logbook, prices.
import { safe, buildTop3Card, buildBreakdownCard, type BreakdownItem } from './emailCards';
import { buildWorkBookCard } from './workBookCard';
import { WORK_BOOK_TITLE } from './workBook';

export const WORK_WELCOME_SUBJECT = 'Welcome to My4MLife at Work: your results and your first step';

type Args = {
  firstName: string; company: string; top3: any[]; breakdown: BreakdownItem[];
  totalScore: number | null; band: string; src: string; nextStep: boolean; bookUrl: string;
  audience?: 'employee' | 'family' | 'partner' | 'reader';
  demo?: boolean; // employer demo (/work/try): one extra line pointing to the sample report
};

export const btn = 'background:#00b894;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block;font-size:14px';

export const INVITER: Record<string, string> = { family: 'Your family member', partner: 'Your partner' };

export function workPrivacyCard(audience?: string): string {
  const fam = !!audience && !!INVITER[audience];
  const privacyText = audience === 'reader'
    ? 'Your results are yours alone. Nobody else sees them. Your account is yours.'
    : fam
    ? 'Your results are yours alone. No company ever sees them. Your account is yours.'
    : 'Your employer never sees your results. They see only group totals, never a name and never your own results. Your account is yours, and it goes with you if you change jobs.';
  return `<div style="margin:20px 0;padding:22px;border:2px solid #1a3656;border-radius:10px;background:#f0f5fb">
<p style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#1a3656;text-transform:uppercase;margin:0 0 8px">Private and yours</p>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 12px">${privacyText}</p>
<p style="margin:0"><a href="https://www.my4mlife.com/work/privacy" style="color:#1a3656;font-weight:600;font-size:14px;text-decoration:underline">Read how your privacy works &rarr;</a></p>
</div>`;
}

export function workAppCard(): string {
  return `<div style="margin:20px 0;padding:22px;border:2px solid #00b894;border-radius:10px;background:#f0fbf6;text-align:center">
<p style="color:#222;font-size:14px;line-height:1.55;margin:0 0 16px">Sign in with this email address. We'll send a 6-digit code when you tap below. No password to remember.</p>
<p style="margin:0"><a href="https://app.my4mlife.com/?from=work" style="${btn}">Open the My4MLife App &rarr;</a></p>
</div>`;
}

export function workNextStep(on: boolean): string {
  return on
    ? `<p style="margin:20px 0;font-size:14px;line-height:1.55;color:#222"><a href="https://www.my4mlife.com/consult" style="color:#1a3656;font-weight:600">Want to talk it through? Book a free call with a care coordinator.</a></p>`
    : '';
}

const DEMO_BLOCK = `<div style="margin:20px 0;padding:18px 22px;border:2px dashed #1a3656;border-radius:10px;background:#f7f9fc"><p style="color:#222;font-size:14px;line-height:1.55;margin:0">You just walked in your employees' shoes. <a href="https://www.my4mlife.com/work/reporting" style="color:#1a3656;font-weight:600">Now see what you'd get as the employer: the sample monthly report &rarr;</a></p></div>
`;

export function buildWorkWelcomeHtml(a: Args): string {
  const intro = a.audience && INVITER[a.audience]
    ? `${INVITER[a.audience]} invited you to My4MLife at Work, free.`
    : a.audience === 'reader'
    ? 'You have the book. The app is free.'
    : `${safe(a.company)} is offering My4MLife at Work to you, free.`;
  const privacyCard = workPrivacyCard(a.audience);

  const firstStepCard = `<div style="margin:20px 0;padding:22px;border:2px solid #d4af5a;border-radius:10px;background:#fbf7ec">
<h2 style="font-family:Georgia,serif;font-size:22px;color:#0a1628;margin:0 0 8px;line-height:1.2">Your first step this week: the 32.</h2>
<p style="color:#222;font-size:14px;line-height:1.55;margin:0">Chew each bite 32 times, and put your fork down between bites. Every day, also take your morning walk and log your steps in the app.</p>
</div>`;

  const appCard = workAppCard();
  const nextStep = workNextStep(a.nextStep);
  const demo = a.demo && !(a.audience && (INVITER[a.audience] || a.audience === 'reader')) ? DEMO_BLOCK : '';

  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
<h1 style="font-size:24px;color:#0a1628;margin:0 0 10px">Welcome, ${safe(a.firstName)}.</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55">${intro}</p>
${privacyCard}
${buildTop3Card(a.top3)}
${buildBreakdownCard(a.breakdown, a.totalScore, a.band, 'in week 18')}
${firstStepCard}
${appCard}
${buildWorkBookCard(a.bookUrl, WORK_BOOK_TITLE)}
<p style="margin:20px 0;font-size:14px;line-height:1.55;color:#222">The weekly group session: optional, always open. We'll email you the day and time.</p>
${nextStep}
${demo}<p style="color:#666;font-size:13px;font-style:italic;margin:24px 0 0;text-align:center">Begin with the end in mind.<br>Don't lose your identity and your dignity while you still have a choice.<br>&mdash; The My4MLife at Work team</p>
</div>`;
}
