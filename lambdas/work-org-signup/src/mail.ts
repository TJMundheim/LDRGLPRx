import type { Signup } from './validate';

const TAG = "Don't lose your identity and your dignity while you still have a choice.";
export const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string));
const SITE = 'https://www.my4mlife.com';
const html = (paras: string[]) => paras.map((p) => `<p>${esc(p).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>')}</p>`).join('\n');

/** Welcome to the signer: join link, launch kit, next steps. No prices. Runs without Dr. TJ. */
export function welcomeMail(s: Signup, l: { joinLink: string; kitLink: string; peoLink?: string }) {
  const first = /^[\p{L}\p{M}][\p{L}\p{M}'’-]{0,39}$/u.test(s.name.split(/\s+/)[0]) ? s.name.split(/\s+/)[0] : 'there';
  const paras = s.kind === 'peo'
    ? [`Hi ${first},`, `${s.company} is set up on My4MLife at Work. Every client company you bring gets a free 90-day pilot, every employee can join, and spouses and partners join free.`,
      `Your PEO link (send this to every client company, they sign up in about a minute): ${l.peoLink}`,
      `Next steps:\n1. Send the link in your next client email.\n2. Each client gets its own company link, card and launch kit with your name beside ours.\n3. You can build your own kit now: ${l.kitLink}`,
      `The program runs on its own. Employers see group totals only, and nothing is reported for any group under 10 people.`]
    : [`Hi ${first},`, `${s.company} is set up on My4MLife at Work. Your free 90-day pilot starts now, every employee can join, and spouses and partners join free.`,
      `Your company link (share it with your people): ${l.joinLink}`,
      `Your launch kit (emails, posters, huddle cards, a QR code): ${l.kitLink}`,
      `Next steps:\n1. Send the leader email from your kit.\n2. Post the poster or the Slack or Teams message.\n3. Watch the group totals arrive once 10 or more people have joined.`,
      `You see group totals only. Nothing is reported for any group under 10 people, and you never see a person.`];
  paras.push(`Questions? Reply to this email.\n\nThe My4MLife at Work team\n${TAG}`);
  return { subject: `Your free pilot is ready: ${s.company}`, text: paras.join('\n\n'), html: html(paras) };
}

/** Internal heads-up. The address lives only in this Lambda, never on a website surface. */
export function internalMail(s: Signup, code: string) {
  const text = [`New At Work self-serve signup`, `Kind: ${s.kind}`, `Company: ${s.company}`, `Code: ${code}`, `Contact: ${s.name} <${s.email}>`,
    `Headcount: ${s.headcount ?? 'not given'}`, `PEO: ${s.peoId ?? 'none'}`, `Join: ${SITE}/work/join?org=${code}`].join('\n');
  return { to: 'drtj@my4mlife.com', subject: `At Work signup: ${s.company} (${s.kind})`, text, html: html([text]) };
}
