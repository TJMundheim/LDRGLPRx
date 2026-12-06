import { describe, it, expect, beforeEach, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: (...a: any[]) => sendMock(...a) }) },
  GetCommand: class { input: any; constructor(i: any) { this.input = i; } },
}));
vi.mock('@aws-sdk/client-dynamodb', () => ({ DynamoDBClient: class { constructor(_: any) {} } }));

import { resolveFamily } from './family';
import { resolveSignupTrack } from './signupTrack';

beforeEach(() => { sendMock.mockReset(); sendMock.mockResolvedValue({}); });
const invite = (kind: string) => sendMock.mockResolvedValue({ Item: { code: 'abcd1234', inviterId: 'sub-1', kind } });

describe('resolveFamily', () => {
  it('looks up WorkFamily by code and returns {code, kind}', async () => {
    invite('spouse');
    expect(await resolveFamily('ABCD1234')).toEqual({ code: 'abcd1234', kind: 'spouse' });
    expect(sendMock.mock.calls[0][0].input).toEqual({ TableName: 'WorkFamily', Key: { code: 'abcd1234' } });
  });
  it.each(['a', 'ab c', '<x>', 'x'.repeat(41), '', 42, null, {}])('invalid code %j: null, no lookup', async (raw) => {
    expect(await resolveFamily(raw)).toBeNull();
    expect(sendMock).not.toHaveBeenCalled();
  });
  it('unknown code, bad kind, or lookup failure: null, never logged', async () => {
    const spies = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')].map((s) => s.mockImplementation(() => {}));
    expect(await resolveFamily('zzzzzzzz')).toBeNull();
    invite('cousin');
    expect(await resolveFamily('abcd1234')).toBeNull();
    sendMock.mockRejectedValue(new Error('boom'));
    expect(await resolveFamily('abcd1234')).toBeNull();
    for (const s of spies) expect(s).not.toHaveBeenCalled();
    spies.forEach((s) => s.mockRestore());
  });
});

describe('resolveSignupTrack with family and partner links', () => {
  it('spouse invite: work track, family tag, no org (fam wins over org)', async () => {
    invite('spouse');
    expect(await resolveSignupTrack({ fam: 'abcd1234', org: 'test-co' })).toEqual({
      org: null, workTrack: true, family: { tag: 'abcd1234', kind: 'spouse' }, audience: 'family',
    });
  });
  it('parent invite: standard track, family tag kind parent, no org', async () => {
    invite('parent');
    expect(await resolveSignupTrack({ fam: 'abcd1234', org: 'test-co' })).toEqual({
      org: null, workTrack: false, family: { tag: 'abcd1234', kind: 'parent' }, audience: 'family',
    });
  });
  it('unknown fam: ignored, org still not applied, no family tag', async () => {
    expect(await resolveSignupTrack({ fam: 'zzzzzzzz', org: 'test-co' })).toMatchObject({ org: null, workTrack: false, family: null });
  });
  it("rel 'partner': work track, spouse family tag, partner audience; any other rel is ignored", async () => {
    expect(await resolveSignupTrack({ rel: 'partner', org: 'test-co' })).toEqual({
      org: null, workTrack: true, family: { tag: 'partner', kind: 'spouse' }, audience: 'partner',
    });
    expect(await resolveSignupTrack({ rel: 'Partner', org: 'test-co' })).toMatchObject({ workTrack: false, family: null });
    expect((await resolveSignupTrack({ rel: 'spouse', org: 'test-co' })).org).toMatchObject({ orgCode: 'test-co' });
  });
  it('no fam/rel: old behavior, audience employee', async () => {
    expect(await resolveSignupTrack({ org: 'test-co' })).toMatchObject({ workTrack: false, family: null, audience: 'employee' });
  });
});
