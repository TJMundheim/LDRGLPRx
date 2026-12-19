import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';

// The weekly Zoom invite scan lives in the intent text deployed by infra/deploy.sh (WEEKLY_INPUT).
const deploy = readFileSync(join(__dirname, '../infra/deploy.sh'), 'utf8');
const weekly = deploy.split('\n').find((l) => l.startsWith('WEEKLY_INPUT=')) ?? '';

describe('weekly Zoom invite scan intent', () => {
  it('selects Protégés by stage OR protegeSince and excludes banned contacts', () => {
    expect(weekly).toContain('(#ls = :protege OR attribute_exists(#ps)) AND #ls <> :banned');
    expect(weekly).toContain('{\\"#ls\\":\\"lifecycleStage\\",\\"#ps\\":\\"protegeSince\\",\\"#oc\\":\\"orgCode\\",\\"#ws\\":\\"workSince\\"}');
    expect(weekly).toContain('{\\":protege\\":\\"protege\\",\\":banned\\":\\"banned\\"}');
  });
  it('excludes At Work people (orgCode or workSince) from cohort invites', () => {
    expect(weekly).toContain('AND #ls <> :banned AND attribute_not_exists(#oc) AND attribute_not_exists(#ws),');
    expect(weekly).toContain('never get cohort invites');
  });
  it('is still valid JSON after shell evaluation', () => {
    const out = execFileSync('bash', ['-c', `${weekly}\nprintf %s "$WEEKLY_INPUT"`]).toString();
    const j = JSON.parse(out);
    expect(j.intent).toContain('attribute_not_exists(#ws)');
    expect(j.context.weeklyJob).toBe('schedule-protege-zoom');
  });
  it('no longer scans on lifecycleStage=protege alone', () => {
    expect(weekly).not.toContain("lifecycleStage='\\''protege'\\''");
  });
});
