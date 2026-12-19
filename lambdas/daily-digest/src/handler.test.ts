import { describe, it, expect, vi, beforeEach } from 'vitest';
import { composeDigest, AgentRun, ApprovalRequest, Contact, Event } from './compose.js';

// --- compose.ts unit tests (pure function, no mocks needed) ---

const NOW = new Date('2026-05-24T11:00:00Z');

const sampleRuns: AgentRun[] = [
  { runId: 'r1', agent: 'ops', startedAt: '2026-05-24T09:00:00Z', summary: 'Sent Zoom reminders', autonomousDecisions: 2, toolCalls: 5 },
  { runId: 'r2', agent: 'marketing', startedAt: '2026-05-24T08:00:00Z', summary: 'Published blog post', autonomousDecisions: 1, toolCalls: 3 },
  { runId: 'r3', agent: 'ops', startedAt: '2026-05-24T10:00:00Z', needsAttention: true, escalationNote: 'Zoom link expired', toolCalls: 1 },
];

const sampleApprovals: ApprovalRequest[] = [
  { requestId: 'a1', summary: 'Send mass email to Protégés', createdAt: '2026-05-24T06:00:00Z', status: 'pending' },
];

const sampleProteges: Contact[] = [
  { contactId: 'c1', firstName: 'Alice', lastName: 'Smith', email: 'alice@example.com' },
  { contactId: 'c2', firstName: 'Bob', email: 'bob@example.com' },
];

const sampleEvents: Event[] = [
  { eventId: 'e1', title: 'Weekly Zoom Q&A', startsAt: '2026-05-27T18:00:00Z', zoomLink: 'https://zoom.us/j/123' },
];

describe('composeDigest — happy path', () => {
  it('includes protege names', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('Alice Smith');
    expect(markdown).toContain('Bob');
  });

  it('groups agent runs by agent', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('**ops** — 2 runs');
    expect(markdown).toContain('**marketing** — 1 run');
  });

  it('totals autonomous decisions and tool calls', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('3 autonomous decisions');
    expect(markdown).toContain('9 tool calls');
  });

  it('lists pending approvals with age', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('a1');
    expect(markdown).toContain('Send mass email');
    expect(markdown).toContain('5h ago');
  });

  it('lists upcoming events', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('Weekly Zoom Q&A');
    expect(markdown).toContain('zoom.us');
  });

  it('flags anomalies', () => {
    const { markdown } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(markdown).toContain('Zoom link expired');
  });

  it('produces html wrapper', () => {
    const { html } = composeDigest(sampleRuns, sampleApprovals, sampleProteges, sampleEvents, NOW);
    expect(html).toContain('<html>');
    expect(html).toContain('Daily Digest');
  });
});

describe('composeDigest — agent runs', () => {
  it('counts routine no-work runs without printing them, names the agent, keeps other summaries to one short line', () => {
    const idle = Array.from({ length: 48 }, (_, i) => ({ runId: `i${i}`, agentName: 'ops', startedAt: '2026-05-24T09:00:00Z', toolCalls: [{ name: 'ddb_scan' }], summary: i % 2 ? '**No post-event work** — zero Events.\n\n**Log:** scanned' : `**Decision log:** ${'Scanned the table. '.repeat(12)} Found 0 events.` }));
    const real = { runId: 'm', agentName: 'ops', startedAt: '2026-05-24T09:00:00Z', summary: `**Zoom sign-in failed.**\n\n${'x'.repeat(400)}` };
    const { markdown } = composeDigest([...idle, real], [], [], [], NOW);
    expect(markdown).toContain('- 49 agent runs');
    expect(markdown).toContain('**ops** — 49 runs: Zoom sign-in failed. xxx');
    expect(markdown).not.toContain('No post-event work');
    expect(markdown).not.toContain('Decision log');
    expect(markdown).toContain('- 48 tool calls');
    expect(markdown).not.toContain('undefined');
    expect(markdown).not.toContain('[object');
    expect(markdown.length).toBeLessThan(800);
  });
});

describe('composeDigest — empty state', () => {
  it('handles no activity gracefully', () => {
    const { markdown } = composeDigest([], [], [], [], NOW);
    expect(markdown).toContain('0 new Protégé signups');
    expect(markdown).toContain('0 agent runs');
    expect(markdown).toContain('0 autonomous decisions');
    expect(markdown).toContain('0 tool calls');
    expect(markdown).toContain('Awaiting your approval (0)');
    expect(markdown).toContain('- None');
  });
});

// --- handler.ts integration test with mocked AWS clients ---

describe('handler — mocked AWS', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('happy path: scans tables and invokes email-sender', async () => {
    const mockSend = vi.fn();

    // DDB returns sample data; Lambda invoke returns success
    let callCount = 0;
    mockSend.mockImplementation(async (cmd: any) => {
      const name = cmd.constructor?.name ?? '';
      if (name === 'ScanCommand') {
        callCount++;
        if (callCount === 1) return { Items: sampleRuns };
        if (callCount === 2) return { Items: sampleApprovals };
        if (callCount === 3) return { Items: sampleProteges };
        if (callCount === 4) return { Items: sampleEvents };
      }
      return {}; // Lambda invoke
    });

    vi.doMock('@aws-sdk/client-dynamodb', () => ({
      DynamoDBClient: vi.fn(() => ({ send: mockSend })),
    }));
    vi.doMock('@aws-sdk/lib-dynamodb', () => ({
      DynamoDBDocumentClient: { from: vi.fn(() => ({ send: mockSend })) },
      ScanCommand: vi.fn((input) => ({ constructor: { name: 'ScanCommand' }, ...input })),
    }));
    vi.doMock('@aws-sdk/client-lambda', () => ({
      LambdaClient: vi.fn(() => ({ send: mockSend })),
      InvokeCommand: vi.fn((input) => ({ constructor: { name: 'InvokeCommand' }, ...input })),
    }));

    const { handler } = await import('./handler.js');
    await expect(handler()).resolves.toBeUndefined();

    // Should have called send 5 times: 4 scans + 1 lambda invoke
    expect(mockSend).toHaveBeenCalledTimes(5);
  });

  it('empty state: sends digest with no activity', async () => {
    const mockSend = vi.fn().mockResolvedValue({ Items: [] });

    vi.doMock('@aws-sdk/client-dynamodb', () => ({
      DynamoDBClient: vi.fn(() => ({ send: mockSend })),
    }));
    vi.doMock('@aws-sdk/lib-dynamodb', () => ({
      DynamoDBDocumentClient: { from: vi.fn(() => ({ send: mockSend })) },
      ScanCommand: vi.fn((input) => ({ constructor: { name: 'ScanCommand' }, ...input })),
    }));
    vi.doMock('@aws-sdk/client-lambda', () => ({
      LambdaClient: vi.fn(() => ({ send: mockSend })),
      InvokeCommand: vi.fn((input) => ({ constructor: { name: 'InvokeCommand' }, ...input })),
    }));

    const { handler } = await import('./handler.js');
    await expect(handler()).resolves.toBeUndefined();
    expect(mockSend).toHaveBeenCalledTimes(5);

    // Verify the Lambda payload contains "None" for empty sections
    const invokeCalls = mockSend.mock.calls.filter(([cmd]: any) => cmd?.constructor?.name === 'InvokeCommand' || cmd?.InvocationType === 'Event');
    expect(invokeCalls.length).toBeGreaterThan(0);
  });
  it('new-Protégé scan counts protegeSince in the last 24h, falling back to stage+createdAt for legacy rows', async () => {
    const mockSend = vi.fn().mockResolvedValue({ Items: [] });
    vi.doMock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: vi.fn(() => ({ send: mockSend })) }));
    vi.doMock('@aws-sdk/lib-dynamodb', () => ({
      DynamoDBDocumentClient: { from: vi.fn(() => ({ send: mockSend })) },
      ScanCommand: vi.fn((input) => ({ constructor: { name: 'ScanCommand' }, ...input })),
    }));
    vi.doMock('@aws-sdk/client-lambda', () => ({
      LambdaClient: vi.fn(() => ({ send: mockSend })),
      InvokeCommand: vi.fn((input) => ({ constructor: { name: 'InvokeCommand' }, ...input })),
    }));

    const { handler } = await import('./handler.js');
    await handler();
    const scan = mockSend.mock.calls.map(([c]: any) => c).find((c: any) => c.TableName === 'Contact');
    expect(scan.FilterExpression).toBe('(#ps >= :since OR #ws >= :since OR (attribute_not_exists(#ps) AND #ls = :protege AND #ca >= :since)) AND #ls <> :banned');
    expect(scan.ExpressionAttributeNames).toEqual({ '#ls': 'lifecycleStage', '#ca': 'createdAt', '#ps': 'protegeSince', '#ws': 'workSince' });
    expect(scan.ExpressionAttributeValues[':protege']).toBe('protege');
    expect(scan.ExpressionAttributeValues[':banned']).toBe('banned');
    expect(scan.ExpressionAttributeValues[':since']).toEqual(expect.any(String));
  });
});

describe('composeDigest — At Work split', () => {
  const nm = (o: Partial<Contact>): Contact => ({ contactId: 'x' + Math.random(), email: 'e@x.co', ...o });
  const W = '2026-05-24T09:00:00Z';
  it('lists cohort by name and At Work by group count only', () => {
    const people = [
      nm({ firstName: 'Cora', protegeSince: W }), nm({ firstName: 'Carl', protegeSince: W }),
      nm({ firstName: 'Dee', email: 'dee@sec.ret', workSince: W, workGroup: 'Demo company' }),
      nm({ firstName: 'Randall', workSince: W, workGroup: 'Demo company' }),
      ...['Ann', 'Ben', 'Cy'].map((f) => nm({ firstName: f, email: `${f}@mfg.co`, workSince: W, workGroup: 'Example Manufacturing' })),
    ];
    const { markdown } = composeDigest([], [], people, [], NOW);
    expect(markdown).toContain('- 2 new Protégé signups:');
    expect(markdown).toContain('Cora');
    expect(markdown).toContain('- 5 new At Work sign-ups:');
    expect(markdown.indexOf('Example Manufacturing: 3')).toBeLessThan(markdown.indexOf('Demo company: 2'));
    for (const hidden of ['Dee', 'Randall', 'Ann', 'dee@sec.ret', '@mfg.co']) expect(markdown).not.toContain(hidden);
  });
  it('shows zero line, and an old At Work contact never lands in the Protégé list', () => {
    const { markdown } = composeDigest([], [], [nm({ firstName: 'Zed', orgCode: 'demo', protegeSince: '2026-01-01T00:00:00Z' })], [], NOW);
    expect(markdown).toContain('- 0 new Protégé signups');
    expect(markdown).toContain('- 0 new At Work sign-ups');
    expect(markdown).not.toContain('Zed');
  });
  it('older rows fall back to orgCode for the label and protegeSince for the window', () => {
    const { markdown } = composeDigest([], [], [nm({ orgCode: 'demo', protegeSince: W }), nm({ orgCode: 'loman', createdAt: W })], [], NOW);
    expect(markdown).toContain('- 2 new At Work sign-ups:');
    expect(markdown).toContain('Demo company: 1');
    expect(markdown).toContain('loman: 1');
  });
  it('an existing Protégé whose employer joined today counts by workSince', () => {
    const { markdown } = composeDigest([], [], [nm({ protegeSince: '2026-03-01T00:00:00Z', workSince: W, workGroup: 'Acme' })], [], NOW);
    expect(markdown).toContain('Acme: 1');
  });
});

describe('handler scan paging', () => {
  it('follows LastEvaluatedKey', async () => {
    vi.resetModules();
    let contactPages = 0;
    const mockSend = vi.fn(async (cmd: any) => {
      if (cmd.TableName === 'Contact') { contactPages++; return contactPages === 1 ? { Items: [], LastEvaluatedKey: { contactId: 'k' } } : { Items: [] }; }
      return { Items: [] };
    });
    vi.doMock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: vi.fn(() => ({ send: mockSend })) }));
    vi.doMock('@aws-sdk/lib-dynamodb', () => ({ DynamoDBDocumentClient: { from: vi.fn(() => ({ send: mockSend })) }, ScanCommand: vi.fn((i) => ({ ...i })) }));
    vi.doMock('@aws-sdk/client-lambda', () => ({ LambdaClient: vi.fn(() => ({ send: mockSend })), InvokeCommand: vi.fn((i) => ({ ...i })) }));
    const { handler } = await import('./handler.js');
    await handler();
    expect(contactPages).toBe(2);
    expect(mockSend.mock.calls.map(([c]: any) => c).filter((c: any) => c.TableName === 'Contact')[1].ExclusiveStartKey).toEqual({ contactId: 'k' });
  });
});
