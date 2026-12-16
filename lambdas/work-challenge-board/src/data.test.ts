import { describe, it, expect, vi, beforeEach } from 'vitest';

const send = vi.hoisted(() => vi.fn());
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class {} }));
vi.mock('@aws-sdk/lib-dynamodb', () => {
  class Cmd { input: Record<string, unknown>; constructor(i: Record<string, unknown>) { this.input = i; } }
  return {
    DynamoDBDocumentClient: { from: () => ({ send }) },
    GetCommand: Cmd, QueryCommand: Cmd, ScanCommand: Cmd,
  };
});
import { metricRows } from './data';

const win = { start: '2026-12-01', end: '2026-12-31' };
const item = (a: string) => ({ userId: 'u1', dateActionId: `2026-12-05#${a}`, value: 1 });
const page = [item('count-steps'), item('count-water'), item('sleep-hours')];

beforeEach(() => { send.mockReset(); send.mockResolvedValue({ Items: page }); });

describe('metricRows', () => {
  it('sends no FilterExpression and no :a value (dateActionId is the sort key)', async () => {
    await metricRows(['u1'], win, 'count-steps');
    const input = send.mock.calls[0][0].input;
    expect(input.FilterExpression).toBeUndefined();
    expect(input.ExpressionAttributeValues).not.toHaveProperty(':a');
    expect(input.KeyConditionExpression).toContain('BETWEEN');
  });
  it('keeps only items whose dateActionId contains #actionId', async () => {
    const rows = await metricRows(['u1'], win, 'count-steps');
    expect(rows.map(r => r.dateActionId)).toEqual(['2026-12-05#count-steps']);
  });
  it('prefix "count-" returns all count-* items', async () => {
    const rows = await metricRows(['u1'], win, 'count-');
    expect(rows.map(r => r.dateActionId)).toEqual(['2026-12-05#count-steps', '2026-12-05#count-water']);
  });
});
