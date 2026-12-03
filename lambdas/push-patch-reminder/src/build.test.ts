import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
describe('reminder bundle ships what settleApprovedCharge needs', () => {
  it('build copies the Genesis order form PDF and the source asset exists', () => {
    const build = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).scripts.build as string;
    expect(build).toContain('genesis-order-form-2026.pdf dist/');
    expect(existsSync(resolve(root, '../_shared/push-patch-decision-core/assets/genesis-order-form-2026.pdf'))).toBe(true);
  });
  it('deploy zips the PDF and grants SSM genesis/* + Touchpoints PutItem', () => {
    const sh = readFileSync(resolve(root, 'infra/deploy.sh'), 'utf8');
    expect(sh).toMatch(/zip [^\n]*genesis-order-form-2026\.pdf/);
    expect(sh).toContain('parameter/my4mlife/genesis/*');
    expect(sh).toMatch(/"dynamodb:PutItem"\],[\s\S]{0,120}table\/Touchpoints/);
  });
});
