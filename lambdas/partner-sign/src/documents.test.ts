// Guards on the two REAL documents: nothing unfilled, nothing we must never write.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fillAgreement, parseVersion, toHtml } from './agreement';
import { agreementFor } from './documents';

const legal = (n: string) => readFileSync(resolve(__dirname, '../../../docs/legal', n), 'utf8');
const V = { name: 'Ann Smith', title: 'Owner', business: 'Glow Spa', at: '2026-12-20T15:00:00Z' };
const BASE = { code: 'ANN', business: 'Glow Spa', email: 'a@b.com' };
const DOCS = [
  ['PA-2026-11', 'My_4M_Life_Partner_Agreement.md', { ...BASE, clientDiscount: '50', commission: '150' }],
  ['PA-2026-11', 'My_4M_Life_Partner_Agreement.md', { ...BASE, clientDiscount: '0', commission: '200' }],
  ['AA-2026-12', 'My4MLife_Ambassador_Agreement.md', { ...BASE, type: 'ambassador', clientDiscount: '0', commission: '100', commissionGlp1: '50' }],
] as const;

describe('real documents', () => {
  it.each(DOCS)('%s (%s) fills every placeholder', (version, file, partner) => {
    const md = legal(file);
    expect(parseVersion(md)).toBe(version);
    expect(md).toMatch(/\{\{\w+\}\}/);
    const text = fillAgreement(md, agreementFor(partner)!.vars(V));
    for (const s of [text, toHtml(text)]) expect(s).not.toMatch(/\{\{|\}\}|undefined|\$(?!\d)|\$0/);
  });

  const aa = legal('My4MLife_Ambassador_Agreement.md');
  it('AA-2026-12 never uses a forbidden name or credential', () => {
    expect(aa).not.toMatch(/retatrutide|genesis|, DC\b|My 4M Life/i);
    expect(aa).toContain('GLP-3 · Reta');
    expect(aa).toContain('My4MLIFE LLC');
  });
  it.each(['refills included', 'your own orders', 'good standing', 'by the 15th', 'W-9', '"I earn a commission"', 'not FDA-approved',
    'health information', 'may decline', 'independent contractor', "30 days' written notice", 'Texas law', 'E-SIGN', 'may change or end'])('AA-2026-12 covers: %s', (term) => {
    expect(aa).toContain(term);
  });
});
