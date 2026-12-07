// My4MLife at Work: retest email for a member already on the program. Signed by the team, never Dr. TJ.
import { safe, buildTop3Card, buildBreakdownCard, type BreakdownItem } from './emailCards';
import { workPrivacyCard, workAppCard, workNextStep } from './workWelcome';

export const WORK_RETAKE_SUBJECT = 'Your MindSpan retest: your new results';
const DAY_MS = 24 * 3600e3;

/** Retake = already on the work track before this submission (workStartedAt more than 24h ago). */
export function isWorkRetake(seeded: { programTrack?: string; workStartedAt?: string } | null | undefined, nowIso: string): boolean {
  if (seeded?.programTrack !== 'work' || !seeded.workStartedAt) return false;
  const started = Date.parse(seeded.workStartedAt);
  const now = Date.parse(nowIso);
  return Number.isFinite(started) && Number.isFinite(now) && now - started > DAY_MS;
}

type Args = {
  firstName: string; company?: string; top3: any[]; breakdown: BreakdownItem[];
  totalScore: number | null; band: string; nextStep: boolean; audience?: string;
};

export function buildWorkRetakeHtml(a: Args): string {
  const lead = 'These are your new results. The app shows them next to your first ones.';
  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
<h1 style="font-size:24px;color:#0a1628;margin:0 0 10px">Your new results, ${safe(a.firstName)}.</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55">Here is your MindSpan retest. Open the app to see how it compares with where you started.</p>
${workPrivacyCard(a.audience)}
${buildTop3Card(a.top3)}
${buildBreakdownCard(a.breakdown, a.totalScore, a.band, '', lead)}
${workAppCard()}
${workNextStep(a.nextStep)}
<p style="color:#666;font-size:13px;font-style:italic;margin:24px 0 0;text-align:center">Begin with the end in mind.<br>Don't lose your identity and your dignity while you still have a choice.<br>&mdash; The My4MLife at Work team</p>
</div>`;
}
