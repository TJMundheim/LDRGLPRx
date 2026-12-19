export interface AgentRun {
  runId: string;
  agent?: string;
  /** What ops-agent actually writes. */
  agentName?: string;
  startedAt: string;
  summary?: string;
  autonomousDecisions?: number;
  toolCalls?: number | unknown[];
  needsAttention?: boolean;
  escalationNote?: string;
}

export interface ApprovalRequest {
  requestId: string;
  summary: string;
  createdAt: string;
  status: string;
}

export interface Contact {
  contactId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  protegeSince?: string;
  createdAt?: string;
  /** At Work: set when the person signed up on the work track; orgCode alone marks older rows. */
  workSince?: string;
  workGroup?: string;
  orgCode?: string;
}

export const isAtWork = (c: Contact): boolean => !!(c.workSince || c.orgCode);

function workLabel(c: Contact): string {
  return c.workGroup || (c.orgCode === 'demo' ? 'Demo company' : c.orgCode) || 'At Work';
}

/** At Work sign-ups are counted per group only: never names or emails (privacy to the employer relationship). */
function atWorkLines(people: Contact[], now: Date): string[] {
  const since = now.getTime() - 86_400_000;
  const counts = new Map<string, number>();
  let total = 0;
  for (const c of people) {
    const at = c.workSince ?? c.protegeSince ?? c.createdAt;
    if (!at || new Date(at).getTime() < since) continue;
    total++;
    counts.set(workLabel(c), (counts.get(workLabel(c)) ?? 0) + 1);
  }
  if (!total) return ['- 0 new At Work sign-ups'];
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return [`- ${total} new At Work sign-up${total !== 1 ? 's' : ''}:`, ...groups.map(([g, n]) => `  - ${g}: ${n}`)];
}

export interface Event {
  eventId: string;
  title: string;
  startsAt: string;
  zoomLink?: string;
}

export interface DigestResult {
  markdown: string;
  html: string;
}

function ageLabel(iso: string, now: Date): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / 3_600_000);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}

const IDLE = /no post-event work|no scheduled events|(found|returned|zero) (0 )?events/i;

/** ops-agent stores toolCalls as a list of calls; older agents store a number. */
const toolCount = (t: AgentRun['toolCalls']): number => (Array.isArray(t) ? t.length : typeof t === 'number' ? t : 0);

function oneLine(t?: string): string {
  const s = (t ?? '').replace(/[*#`]/g, '').replace(/\s+/g, ' ').trim();
  return s.length > 160 ? `${s.slice(0, 159).trimEnd()}…` : s;
}

function mdToHtml(md: string): string {
  return `<html><body><pre style="font-family:system-ui,sans-serif;white-space:pre-wrap;max-width:700px">${md.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c])}</pre></body></html>`;
}

export function composeDigest(
  runs: AgentRun[],
  approvals: ApprovalRequest[],
  newProteges: Contact[],
  upcomingEvents: Event[],
  now: Date = new Date(),
): DigestResult {
  const dateLabel = now.toISOString().slice(0, 10);

  // group runs by agent
  const byAgent: Record<string, AgentRun[]> = {};
  for (const r of runs) {
    (byAgent[r.agent ?? r.agentName ?? 'agent'] ??= []).push(r);
  }
  const totalDecisions = runs.reduce((s, r) => s + (r.autonomousDecisions ?? 0), 0);
  const totalTools = runs.reduce((s, r) => s + toolCount(r.toolCalls), 0);

  const runBullets = Object.entries(byAgent).map(([agent, rs]) => {
    // The ops job logs "no post-event work" every 30 minutes: counted, never printed. Others: one short line each.
    const summaries = rs.filter((r) => !IDLE.test(r.summary ?? '')).map((r) => oneLine(r.summary)).filter(Boolean).join('; ');
    return `- **${agent}** — ${rs.length} run${rs.length > 1 ? 's' : ''}${summaries ? `: ${summaries}` : ''}`;
  });

  const cohort = newProteges.filter((c) => !isAtWork(c));
  const protegeBullets = cohort.map((c) => {
    const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || c.contactId;
    return `- ${name}`;
  });

  const approvalBullets = approvals.map((a) => `- **${a.requestId}** — ${a.summary} *(${ageLabel(a.createdAt, now)})*`);

  const eventBullets = upcomingEvents.map((e) => {
    const dt = new Date(e.startsAt).toUTCString().replace(' GMT', ' UTC');
    return `- **${e.title}** — ${dt}${e.zoomLink ? ` ([Zoom](${e.zoomLink}))` : ''}`;
  });

  const flags = runs.filter((r) => r.needsAttention);
  const flagBullets = flags.map((r) => `- **${r.agent ?? r.agentName ?? 'agent'}** — ${r.escalationNote ?? 'needs attention'}`);

  const markdown = [
    `# My4MLife Daily Digest — ${dateLabel}`,
    '',
    `## What happened in the last 24 hours`,
    `- ${cohort.length} new Protégé signup${cohort.length !== 1 ? 's' : ''}${cohort.length ? ':' : ''}`,
    ...protegeBullets.map((b) => `  ${b}`),
    ...atWorkLines(newProteges.filter(isAtWork), now),
    `- ${runs.length} agent run${runs.length !== 1 ? 's' : ''}`,
    ...runBullets,
    `- ${totalDecisions} autonomous decision${totalDecisions !== 1 ? 's' : ''}`,
    `- ${totalTools} tool call${totalTools !== 1 ? 's' : ''}`,
    '',
    `## Awaiting your approval (${approvals.length})`,
    ...(approvals.length ? approvalBullets : ['- None']),
    '',
    `## Upcoming this week`,
    ...(upcomingEvents.length ? eventBullets : ['- None']),
    '',
    `## Anomalies + flags`,
    ...(flags.length ? flagBullets : ['- None']),
  ].join('\n');

  return { markdown, html: mdToHtml(markdown) };
}
