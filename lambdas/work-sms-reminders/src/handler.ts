import { composeDaily, composeQuarterly } from './compose';
import * as data from './data';

export interface SmsUser { id: string; phone?: string; prefs?: { smsOptIn?: boolean; smsOptInAt?: string; smsReminderHour?: number; timezone?: string } }
export interface Deps {
  sendEnabled: boolean;
  scan: () => Promise<SmsUser[]>;
  claim: (id: string, date: string) => Promise<boolean>;
  optedOut: (phone: string) => Promise<boolean>;
  send: (phone: string, message: string) => Promise<void>;
  log: (line: string) => void;
}

const E164 = /^\+[1-9]\d{7,14}$/;

/** Local hour and YYYY-MM-DD in the member's timezone; null if the zone is invalid. */
export function localParts(now: Date, timeZone: string): { hour: number; date: string } | null {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
    }).formatToParts(now).map((x) => [x.type, x.value]));
    return { hour: Number(p.hour), date: `${p.year}-${p.month}-${p.day}` };
  } catch { return null; }
}

/** Quarterly check-in on the first local day of Jan, Apr, Jul, Oct; the daily nudge otherwise. */
const pick = (date: string): string =>
  /-(01|04|07|10)-01$/.test(date) ? composeQuarterly() : composeDaily();

/** Consent + time-of-day gate. Returns the local date to send for, or null. */
function dueDate(u: SmsUser, now: Date): string | null {
  const p = u.prefs;
  if (!p || p.smsOptIn !== true || !p.smsOptInAt || !u.phone || !E164.test(u.phone)) return null;
  const local = localParts(now, p.timezone ?? '');
  if (!local) return null;
  const hour = Math.min(19, Math.max(8, p.smsReminderHour ?? 9)); // never before 8 am or after 8 pm
  return local.hour === hour ? local.date : null;
}

export async function run(d: Deps, now: Date): Promise<{ eligible: number; sent: number }> {
  const due = (await d.scan()).map((u) => ({ u, date: dueDate(u, now) })).filter((x): x is { u: SmsUser; date: string } => !!x.date);
  if (!d.sendEnabled) {
    d.log(JSON.stringify({ sendEnabled: false, eligible: due.length }));
    return { eligible: due.length, sent: 0 };
  }
  let sent = 0;
  for (const { u, date } of due) {
    try {
      if (await d.optedOut(u.phone!)) continue;
      if (!(await d.claim(u.id, date))) continue;
      await d.send(u.phone!, pick(date));
      sent++;
    } catch { d.log('send error'); } // never log the phone or user id
  }
  d.log(JSON.stringify({ sendEnabled: true, eligible: due.length, sent }));
  return { eligible: due.length, sent };
}

export const handler = async () => run({
  sendEnabled: process.env.SEND_ENABLED === 'true',
  scan: data.scanOptedIn as Deps['scan'], claim: data.claimDay, optedOut: data.optedOut, send: data.sendText,
  log: (l) => console.log(l),
}, new Date());
