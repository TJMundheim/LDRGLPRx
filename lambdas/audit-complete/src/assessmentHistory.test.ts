import { describe, it, expect, beforeEach, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => sendMock(...a) }) },
  PutCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));

import { appendAssessment, backfillFromUsers } from './assessmentHistory';
import { recordSignupExtras } from './signupExtras';

const base = { sub: 'u1', takenAt: '2026-12-01T10:00:00.000Z', score: 42, band: 'Time for a plan', top3: ['gut', 'sleep', 'stress'], factorScores: { gut: 4, sleep: 3 } };

describe('assessmentHistory', () => {
  beforeEach(() => { sendMock.mockReset(); sendMock.mockResolvedValue({}); });

  it('appends one item keyed (userId, takenAt) with score, band, top3 and factors', async () => {
    await recordSignupExtras(base);
    expect(sendMock).toHaveBeenCalledTimes(1);
    const { TableName, Item, ConditionExpression } = sendMock.mock.calls[0][0].input;
    expect(TableName).toBe('AssessmentHistory');
    expect(Item).toMatchObject({ userId: 'u1', takenAt: base.takenAt, score: 42, band: 'Time for a plan', source: 'assessment' });
    expect(JSON.parse(Item.top3)).toEqual(base.top3);
    expect(JSON.parse(Item.factorScores)).toEqual(base.factorScores);
    expect(ConditionExpression).toMatch(/attribute_not_exists/);
  });

  it('a retake is a second item with a new takenAt; the first is untouched', async () => {
    await recordSignupExtras(base);
    await recordSignupExtras({ ...base, takenAt: '2027-03-01T10:00:00.000Z', score: 30 });
    const keys = sendMock.mock.calls.map(c => c[0].input.Item.takenAt);
    expect(keys).toEqual([base.takenAt, '2027-03-01T10:00:00.000Z']);
  });

  it('holds no email or phone', async () => {
    await recordSignupExtras({ ...base, email: 'a@b.co', phone: '555' } as any);
    const s = JSON.stringify(sendMock.mock.calls[0][0].input.Item);
    expect(s).not.toMatch(/email|phone|@/);
  });

  it('swallows a DynamoDB error and logs without the payload', async () => {
    sendMock.mockRejectedValue(Object.assign(new Error('boom'), { name: 'Oops' }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(recordSignupExtras(base)).resolves.toBeUndefined();
    expect(JSON.stringify(warn.mock.calls)).not.toContain('u1');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('gut');
    warn.mockRestore();
  });

  it('backfill writes one row per user with auditCompletedAt, none without', async () => {
    const n = await backfillFromUsers([
      { userId: 'a', auditCompletedAt: '2026-10-01T00:00:00Z', mindspanScore: 50, mindspanBand: 'Act now', auditTop3: ['gut'], intakeAnswers: { gut: 5 } },
      { userId: 'b' },
      { userId: 'c', auditCompletedAt: '2026-10-02T00:00:00Z' },
    ]);
    expect(n).toBe(2);
    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(sendMock.mock.calls[0][0].input.Item.userId).toBe('a');
  });

  it('backfill does not overwrite an existing row (conditional put; condition failure is fine)', async () => {
    sendMock.mockRejectedValue(Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' }));
    const n = await backfillFromUsers([{ userId: 'a', auditCompletedAt: '2026-10-01T00:00:00Z' }]);
    expect(n).toBe(0);
    expect(sendMock.mock.calls[0][0].input.ConditionExpression).toMatch(/attribute_not_exists/);
  });

  it('appendAssessment exported', () => { expect(typeof appendAssessment).toBe('function'); });
});
