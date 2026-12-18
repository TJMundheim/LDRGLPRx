// Build guard: fail loudly if an agreement is missing, has the wrong version, or has unknown placeholders.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const legal = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/legal');
const DOCS = [
  { file: 'My_4M_Life_Partner_Agreement.md', prefix: 'PA', known: ['BUSINESS', 'SIGNER_NAME', 'SIGNER_TITLE', 'PARTNER_CODE', 'CLIENT_OFFER', 'OFFER_NOTE', 'PARTNER_LINK', 'COMMISSION', 'EFFECTIVE_DATE'] },
  { file: 'My4MLife_Ambassador_Agreement.md', prefix: 'AA', known: ['SIGNER_NAME', 'AMBASSADOR_CODE', 'GLP_LINK', 'PATCH_LINK', 'GLP_COMMISSION', 'PATCH_COMMISSION', 'EFFECTIVE_DATE'] },
];
const fail = (m) => { console.error(`BUILD FAILED: ${m}`); process.exit(1); };

for (const { file, prefix, known } of DOCS) {
  const f = resolve(legal, file);
  if (!existsSync(f)) fail(`${f} is missing. Both agreements must exist before partner-sign can be built.`);
  const md = readFileSync(f, 'utf8');
  if (!new RegExp(`Version\\s+${prefix}-[\\w-]+`).test(md)) fail(`${file} has no "Version ${prefix}-..." line.`);
  const unknown = [...new Set([...md.matchAll(/\{\{(.*?)\}\}/g)].map((m) => m[1]))].filter((k) => !known.includes(k));
  if (unknown.length) fail(`${file} has unknown placeholders: ${unknown.join(', ')}`);
}
console.log('agreements OK');
