// Local only: fixture data, no AWS. Writes the HTML to ./dryrun-out so Dr. TJ can open it. Never sends.
import { mkdirSync, writeFileSync } from 'node:fs';
import fx from '../../../infra/scripts/fixtures/work-hr-report/users.json';
import { run } from './run';

const dir = process.env.DRY_RUN_DIR ?? './dryrun-out';
mkdirSync(dir, { recursive: true });
await run({
  listOrgs: async () => [{ orgCode: 'test-co', hrEmail: 'hr@example.test', headcount: 20, reportsEnabled: true, reportDetail: process.env.REPORT_DETAIL }],
  company: () => 'Test Company', users: async (c) => (fx as { users: { orgCode?: string }[] }).users.filter((u) => u.orgCode === c),
  extras: async () => ({ rewards: { earned: 12, delivered: 5 }, daily: 61, challenge: { rank: 3, of: 12 } }),
  getMarker: async () => ({ avg: 30 }), putMarker: async () => {}, send: async () => {},
  writeFile: (n, h) => { writeFileSync(`${dir}/${n}`, h); console.log(`wrote ${dir}/${n}`); },
}, { SEND_ENABLED: 'false' });
