/**
 * Pure text builders for the /work/launch kit generator.
 * Everything here is employee-facing voice: free, private, family welcome.
 * Never cost, ROI or productivity. Nothing here is sent anywhere.
 */
import { addDays, formatLong } from './work-pilot-dates';

export const JOIN_BASE = 'https://www.my4mlife.com/work/join';
export const LINK_PLACEHOLDER = '[your company link]';
export const FAMILY_URL = 'my4mlife.com/work/join?rel=partner';
export const FAMILY_LINE = `This link is for employees. Spouses and partners join free with their own link, from your app or at ${FAMILY_URL}.`;
export const PRIVACY_LINE = 'Your company sees group totals only. Never you.';
export const OPT_OUT_LINE = 'Not for you? Ignore this. Nobody tracks who joins.';

export interface KitInput {
  company: string;
  leader: string;
  title: string;
  code: string;
  launch: string;
}

/** Lowercase, keep a-z 0-9 and hyphen only, trim to 32. */
export function cleanCode(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
}

export function joinLink(code: string): string {
  const c = cleanCode(code);
  return c.length >= 2 ? `${JOIN_BASE}?org=${c}` : LINK_PLACEHOLDER;
}

export interface Version { id: string; label: string; subject: string; body: string }

export interface Kit {
  link: string;
  emails: Version[];
  huddles: { week: number; title: string; count: string; points: string[]; ask: string }[];
  slack: string;
  posterHead: string;
  signoff: string;
}

export function buildKit(input: KitInput): Kit {
  const company = input.company.trim() || '[Company]';
  const leader = input.leader.trim() || '[Your name]';
  const title = input.title.trim();
  const link = joinLink(input.code);
  const sign = title ? `${leader}\n${title}, ${company}` : `${leader}\n${company}`;
  const when = input.launch ? `It opens ${formatLong(input.launch)}.` : '';
  const closes = input.launch ? ` Join any time, and sign up by ${formatLong(addDays(input.launch, 13))} to start with your team.` : ' Join any time.';

  const short: Version = {
    id: 'short', label: 'Short', subject: 'A free door, open to you and your family',
    body: `Hi everyone,\n\n${company} opened a door for you. It is a free, private brain-health program for you and your family. ${when}\n\nJoin here (employees): ${link}\n\n${FAMILY_LINE}\n\n${PRIVACY_LINE}\n\n${OPT_OUT_LINE}\n\n${sign}`.replace(/\n\n\n/g, '\n\n'),
  };
  const warm: Version = {
    id: 'warm', label: 'Warm', subject: `${company} opened a door for you`,
    body: `Hi everyone,\n\nMany of us are carrying a lot: work, family, and sometimes a parent who needs us. I want you to have something that is for you.\n\n${company} opened a door. It is a free program of small daily counts, like how many times you chew, how many hours you go between your last bite and your first, and how far you walk. Two minutes a day. It is private, and your spouse or partner is welcome too, with their own link. ${when}\n\nWhen you are ready, start here (employees): ${link}\n\n${FAMILY_LINE}\n\n${PRIVACY_LINE}${closes}\n\n${OPT_OUT_LINE}\n\n${sign}`.replace(/\n\n\n/g, '\n\n'),
  };
  const direct: Version = {
    id: 'direct', label: 'Direct', subject: 'Free for you and your family: join in two minutes',
    body: `Team,\n\nHere is what is new: a free, private brain-health program, open to every one of us and to our spouses and partners.\n\nWhat it is: a short assessment, then small daily counts.\nWhat it takes: about two minutes a day.\nWhat to do now (employees): ${link}\n\n${FAMILY_LINE}\n\n${PRIVACY_LINE}\n\n${OPT_OUT_LINE}\n\n${sign}`,
  };

  const huddles = [
    { week: 1, title: 'The 32', count: 'Chew each bite 32 times, fork down between bites.',
      points: ['Pick one meal today and count your chews on the first five bites.', 'Put the fork down between bites. That is the whole trick.', 'After the meal, open the app and tap your count. It takes ten seconds.'],
      ask: 'Try the 32 at lunch today.' },
    { week: 2, title: 'The space', count: '12 overnight hours between your last bite and your first.',
      points: ['Choose a last-bite time tonight, then keep the same first-bite time tomorrow.', 'Count the hours in between. Twelve is the goal.', 'Missed it? Note the number and try again tonight.'],
      ask: 'Pick your last-bite time for tonight.' },
    { week: 3, title: 'The walk', count: 'Make the morning walk your anchor.',
      points: ['A short walk before the day starts sets everything else up.', 'Ten minutes counts. Walk with someone if you can.', 'Log it in the app when you get back.'],
      ask: 'Walk tomorrow morning, even for ten minutes.' },
    { week: 4, title: 'Protect the streak', count: 'Never miss twice.',
      points: ['One missed day is normal. Two in a row is a new habit.', 'Look at your count calendar in the app and see your streak.', 'Tell a coworker which count you are keeping.'],
      ask: 'If you missed yesterday, count today.' },
  ];

  const slack = `${company} opened a door for you.\n\nIt is a free, private brain-health program for you and your family. Two minutes a day. ${when}\n\nJoin here (employees): ${link}\n\n${FAMILY_LINE}\n\n${PRIVACY_LINE}`.replace(/\n\n\n/g, '\n\n').replace(/ \n/g, '\n');

  return { link, emails: [short, warm, direct], huddles, slack, posterHead: `${company} opened a door.`, signoff: sign };
}
