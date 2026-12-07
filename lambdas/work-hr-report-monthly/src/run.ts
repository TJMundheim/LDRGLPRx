// Monthly HR report. Pure orchestration over injected deps; no AWS here. Group totals only, never a name.
import { buildOrgReport, renderOrgReportHtml } from '../../../infra/scripts/work-hr-report-core.mjs';
import { runPeoReports } from './peo';
import { gateAverage } from './avgGate';

export interface OrgCfg { orgCode: string; hrEmail?: string; headcount?: number; reportsEnabled?: boolean; reportDetail?: string; peoId?: string; peoReportEmail?: string; peoReportsEnabled?: boolean }
export interface Deps {
  listOrgs(): Promise<OrgCfg[]>;
  registry?(): Promise<Record<string, { company: string; peoId: string }>>; // orgCode -> company, peoId (WorkOrg over ORGS); enables PEO rollups
  company(orgCode: string): string;
  users(orgCode: string): Promise<unknown[]>;
  extras(orgCode: string, month: string): Promise<{ week12?: { done: number; of: number } | null; rewards?: { earned: number; delivered: number }; daily?: number | null; challenge?: { rank: number; of: number } | null }>;
  getMarker(orgCode: string, month: string): Promise<{ avg?: number | null; n?: number; sentAt?: string } | null>;
  putMarker(orgCode: string, month: string, avg: number | null, n?: number): Promise<void>;
  send(to: string, subject: string, html: string): Promise<void>;
  writeFile?(name: string, html: string): void;
}
const ym = (d: Date) => d.toISOString().slice(0, 7);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function run(deps: Deps, env: Record<string, string | undefined>, now = new Date()) {
  const live = env.SEND_ENABLED === 'true';
  const month = ym(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));
  const out = { sent: 0, skipped: 0, dryRun: 0, peoSent: 0, peoDryRun: 0, peoSkipped: 0, month };
  const orgs = await deps.listOrgs();
  for (const org of orgs) {
    const to = org.hrEmail ?? '';
    if (org.reportsEnabled !== true || !EMAIL.test(to)) { out.skipped++; continue; }
    try {
      if (live && (await deps.getMarker(org.orgCode, month))?.sentAt) { out.skipped++; continue; }
      const [users, x] = await Promise.all([deps.users(org.orgCode), deps.extras(org.orgCode, month)]);
      const report = buildOrgReport(users, {
        orgCode: org.orgCode, company: deps.company(org.orgCode), headcount: org.headcount, challenge: x.challenge ?? undefined,
        rewards: x.rewards, daily: x.daily,
        detail: org.reportDetail === 'participation' ? 'participation' : 'full',
        now: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 15)),
      });
      if (report.suppressed) { out.skipped++; continue; }
      const g = await gateAverage(deps, org.orgCode, month, report.averageScore, Number(report.resultCount) || 0);
      const html = renderOrgReportHtml({ ...report, averageScore: g.avg });
      const subject = `My4MLife at Work: ${deps.company(org.orgCode)} monthly report`;
      if (!live) { deps.writeFile?.(`${org.orgCode}-${month}.html`, html); out.dryRun++; console.log(`DRY RUN: ${org.orgCode} ${month} enrolled=${report.enrolled} bytes=${html.length}`); continue; }
      await deps.send(to, subject, html);
      await deps.putMarker(org.orgCode, month, g.avg, g.n);
      out.sent++;
    } catch (e) { out.skipped++; console.error(`report failed for ${org.orgCode}:`, e instanceof Error ? e.message : 'error'); }
  }
  await runPeoReports(deps, orgs, { live, month, out });
  console.log(JSON.stringify(out));
  return out;
}
