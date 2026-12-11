import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { orgCodeToFetch } from '../src/scripts/work-join-brand';
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const book = read('../src/pages/work/book.astro');
const join = read('../src/pages/work/join.astro');
const asm = read('../src/pages/assessment.astro');

describe('/work/book', () => {
  it('is a noindex redirect to the reader join link with a fallback', () => {
    expect(book).toContain('robots="noindex, follow"');
    expect(book).toContain('http-equiv="refresh"');
    expect(book).toContain('/work/join?rel=reader&src=book-waw');
    expect(book).toContain('location.replace');
    expect(book).toContain('Continue');
    expect(book).not.toMatch(/demo|compan|employee/i);
  });
});
describe('join reader branch', () => {
  it('accepts rel=reader, forwards it, shows the book message, hides company blocks', () => {
    expect(join).toContain("q.get('rel') === 'reader'");
    expect(join).toContain("out.set('rel', 'reader')");
    expect(join).toContain('You have the book. The app is free.');
    expect(join).toMatch(/rel === 'reader'[\s\S]*wj-gets[\s\S]*hidden = true/);
  });
});
describe('assessment and brand fetch accept reader', () => {
  it('assessment keeps rel=reader and treats it as a work visit', () => {
    expect(asm).toContain("v === 'reader'");
    expect(asm).toContain("q.get('rel') === 'reader'");
  });
  it('a reader link never fetches a company brand', () => {
    expect(orgCodeToFetch('?rel=reader&org=acme')).toBeNull();
  });
});
