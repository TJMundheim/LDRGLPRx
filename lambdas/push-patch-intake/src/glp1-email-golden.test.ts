// A plain GLP review email, character for character as it was before GLP stacks (2026-12-18). Change it only on purpose.
import { it, expect, vi } from 'vitest';

const sent = vi.hoisted(() => [] as any[]);
vi.mock('@aws-sdk/client-lambda', () => ({
  LambdaClient: class { constructor(_: any) {} send = async (c: any) => { sent.push(JSON.parse(Buffer.from(c.input.Payload).toString())); return {}; }; },
  InvokeCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
vi.mock('@aws-sdk/client-ssm', () => ({
  SSMClient: class { constructor(_: any) {} send = async (c: any) => ({ Parameter: { Value: c.input.Name.includes('provider') ? 'doc@example.com' : 'secret' } }); },
  GetParameterCommand: class { input: any; constructor(input: any) { this.input = input; } },
}));
import { sendGlp1Review } from './provider-email-glp1';

it('plain GLP email is unchanged', async () => {
  await sendGlp1Review({
    contactId: 'c1', encounterId: 'g1-e', patientName: 'Jane Doe', sku: 'glp1-sema', autoShip: true, denied: ['pancreatitis', 'mtc-men2'], packetUrl: 'https://s3/p?a=1&b=2', consentLine: 'Signed: Jane',
    health: { dob: '1980-05-02', sex: 'female', heightFt: 5, heightIn: 6, weightLb: 200, goalWeightLb: 160, conditions: ['pcos'], safetyHistory: [], priorGlp1: 'past', priorGlp1Drug: 'Ozempic', priorGlp1Dose: '1 mg', interactingMeds: ['insulin'], otherMeds: 'none', allergies: 'none' },
  });
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchSnapshot();
});
