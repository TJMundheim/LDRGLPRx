import { describe, it, expect } from 'vitest';
import { parseHeard, heardMetadata, withHeard } from './heard';

describe('parseHeard', () => {
  it.each(['friend', 'facebook', 'instagram', 'google', 'talk', 'book', 'trainer', 'other'])('accepts how=%s', (how) => {
    expect(parseHeard({ how })).toEqual({ how });
  });
  it('rejects unknown how', () => {
    expect(parseHeard({ how: 'tv' })).toEqual({});
    expect(parseHeard({ how: 5 })).toEqual({});
  });
  it('cleans who: trim, collapse whitespace, strip odd chars, cap 80', () => {
    expect(parseHeard({ who: '  Sam   <b>Lee</b> & Co.  ' })).toEqual({ who: "Sam bLeeb & Co." });
    expect(parseHeard({ who: "O'Brien, Jr.-x" })).toEqual({ who: "O'Brien, Jr.-x" });
    expect(parseHeard({ who: 'a'.repeat(200) })!.who).toHaveLength(80);
  });
  it.each([undefined, null, 'x', 5, [], {}, { who: '   ' }, { who: '<>' }, { how: 'nope', who: 7 }])('returns {} for junk %j', (v) => {
    expect(parseHeard(v)).toEqual({});
  });
  it('keeps both', () => {
    expect(parseHeard({ how: 'talk', who: 'Pat' })).toEqual({ how: 'talk', who: 'Pat' });
  });
});

describe('withHeard', () => {
  it('adds heard_how/referred_by to metadata and subscription_data.metadata without clobbering', () => {
    const p = { metadata: { a: '1', heard_how: 'keep' }, subscription_data: { metadata: { b: '2' } } };
    const out = withHeard(p, { how: 'book', who: 'Pat' });
    expect(out.metadata).toEqual({ heard_how: 'keep', referred_by: 'Pat', a: '1' });
    expect(out.subscription_data.metadata).toEqual({ heard_how: 'book', referred_by: 'Pat', b: '2' });
  });
  it('no-op when empty', () => {
    const p = { metadata: { a: '1' } };
    expect(withHeard(p, {})).toBe(p);
    expect(heardMetadata({})).toEqual({});
  });
});

describe('parseHeard email', () => {
  it('accepts, trims and lowercases a valid email', () => {
    expect(parseHeard({ email: '  Sam@Example.COM ' })).toEqual({ email: 'sam@example.com' });
  });
  it.each(['nope', 'a@b', 'a b@c.com', '@x.com', `${'a'.repeat(115)}@x.com`, 5, null])('drops invalid email %j', (email) => {
    expect(parseHeard({ email })).toEqual({});
  });
  it('heardMetadata adds referrer_email', () => {
    expect(heardMetadata({ who: 'Sam', email: 'sam@example.com' })).toEqual({ referred_by: 'Sam', referrer_email: 'sam@example.com' });
  });
});
