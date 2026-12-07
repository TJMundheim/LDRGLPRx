// PEO rollup step of the monthly run: one report per PEO across all its client companies. Group totals only.
import { buildPeoRollup, orgRollupRow, renderPeoRollupHtml } from '../../../infra/scripts/work-peo-rollup-core.mjs';
import type { Deps, OrgCfg } from './run';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Counts = { peoSent: number; peoDryRun: number; peoSkipped: number };

/** PEO contact = first valid peoReportEmail among the PEO's WorkOrg items that have peoReportsEnabled exactly true. */
export const peoContact = (orgs: OrgCfg[], peoId: string) =>
  orgs.filter((o) => o.peoId === peoId && o.peoReportsEnabled === true && EMAIL.test(o.peoReportEmail ?? ''))
    .sort((a, b) => a.orgCode.localeCompare(b.orgCode))[0]?.peoReportEmail;

export async function runPeoReports(deps: Deps, orgs: OrgCfg[], { live, month, out }: { live: boolean; month: string; out: Counts }) {
  const reg = deps.registry ? await deps.registry() : {};
  const byPeo = new Map<string, string[]>();
  for (const [code, v] of Object.entries(reg)) byPeo.set(v.peoId, [...(byPeo.get(v.peoId) ?? []), code]);
  const now = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 15));
  for (const [peoId, codes] of byPeo) {
    const to = peoContact(orgs, peoId);
    if (!to) continue; // not a PEO report customer: nothing to do, not counted as skipped
    const key = `peo:${peoId}`;
    try {
      if (live && (await deps.getMarker(key, month))?.sentAt) { out.peoSkipped++; continue; }
      const rows = await Promise.all(codes.sort().map(async (code) => {
        const [users, x] = await Promise.all([deps.users(code), deps.extras(code, month)]);
        const cfg = orgs.find((o) => o.orgCode === code);
        return orgRollupRow(users, { orgCode: code, company: deps.company(code), headcount: cfg?.headcount, daily: x.daily, rewards: x.rewards, week12: x.week12 });
      }));
      const rollup = buildPeoRollup(rows, { peoId, now });
      if (rollup.suppressed) { out.peoSkipped++; continue; }
      const name = deps.company(peoId);
      const html = renderPeoRollupHtml(rollup, { name });
      if (!live) { deps.writeFile?.(`peo-${peoId}-${month}.html`, html); out.peoDryRun++; console.log(`DRY RUN: peo ${peoId} ${month} enrolled=${rollup.enrolled} bytes=${html.length}`); continue; }
      await deps.send(to, `My4MLife at Work: ${name} monthly report, all clients`, html);
      await deps.putMarker(key, month, null);
      out.peoSent++;
    } catch (e) { out.peoSkipped++; console.error(`peo report failed for ${peoId}:`, e instanceof Error ? e.message : 'error'); }
  }
}
