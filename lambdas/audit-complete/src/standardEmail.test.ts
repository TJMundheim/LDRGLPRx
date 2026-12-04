import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { buildResultsHtml } from './handler';

// Fixtures were captured BEFORE the card builders moved to emailCards.ts.
const fx = (n: string) => readFileSync(join(__dirname, '__fixtures__', n), 'utf8');

describe('standard member email is byte-for-byte unchanged', () => {
  it('full input (talk src, breakdown, books)', () => {
    process.env.ZOOM_TIME = '7pm CT';
    const top3 = [{ id: 'gut-microbiome', label: 'Gut & <b>', score: 5 }, { id: 'sleep', label: 'Sleep', score: 3 }, { id: 'x', label: 'X', score: 2 }];
    const bd = [{ id: 'a', label: 'Q1', pillar: 'mind', score: 3 }, { id: 'b', label: 'Q2', pillar: 'muscle', score: 1 }, { id: 'c', label: 'Q3', pillar: 'mitigate', score: 5 }, { id: 'd', label: 'Q4', pillar: 'motivate', score: 0 }];
    expect(buildResultsHtml('Pat <i>', { 'gut-microbiome': 5 }, top3, 'https://b.example/book.pdf', 'https://b.example/logbook.pdf', bd, 62, 'Moderate', null, 'talk-austin')).toBe(fx('standard.html'));
  });
  it('empty input with coordinator intake', () => {
    expect(buildResultsHtml('Sam', {}, [], '', '', [], null, '', { bestTime: 'Tue 3pm' }, '')).toBe(fx('standard-empty.html'));
  });
});
