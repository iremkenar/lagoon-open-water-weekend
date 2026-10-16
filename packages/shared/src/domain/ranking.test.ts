import { describe, expect, it } from 'vitest';
import type { Result } from './schemas';
import { rankFinishers } from './ranking';

const finished = (bib: number, finishSeconds: number): Result => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  status: 'finished',
  finishSeconds,
});

const notFinished = (bib: number, status: 'DNF' | 'DNS' | 'DSQ' | 'OTL'): Result => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  status,
  finishSeconds: null,
});

describe('rankFinishers', () => {
  it('returns nothing for no results', () => {
    expect(rankFinishers([])).toEqual([]);
  });

  it('ranks finishers by finish time, fastest first', () => {
    const ranked = rankFinishers([finished(1, 1900), finished(2, 1700), finished(3, 1800)]);
    expect(ranked.map((r) => [r.bib, r.rank])).toEqual([
      [2, 1],
      [3, 2],
      [1, 3],
    ]);
  });

  it('reports the time behind the winner, zero for the winner', () => {
    const ranked = rankFinishers([finished(1, 1900), finished(2, 1700), finished(3, 1800)]);
    expect(ranked.map((r) => r.secondsBehind)).toEqual([0, 100, 200]);
  });

  it('gives equal times the same rank and skips the next rank', () => {
    const ranked = rankFinishers([
      finished(1, 1700),
      finished(2, 1800),
      finished(3, 1800),
      finished(4, 1900),
    ]);
    expect(ranked.map((r) => [r.bib, r.rank])).toEqual([
      [1, 1],
      [2, 2],
      [3, 2],
      [4, 4],
    ]);
  });

  it('orders tied finishers by bib', () => {
    const ranked = rankFinishers([finished(9, 1800), finished(4, 1800)]);
    expect(ranked.map((r) => r.bib)).toEqual([4, 9]);
  });

  it('leaves out every status except finished', () => {
    const ranked = rankFinishers([
      notFinished(1, 'DNF'),
      finished(2, 1800),
      notFinished(3, 'DNS'),
      notFinished(4, 'DSQ'),
      notFinished(5, 'OTL'),
    ]);
    expect(ranked.map((r) => r.bib)).toEqual([2]);
  });

  it('does not change the input order', () => {
    const input = [finished(1, 1900), finished(2, 1700)];
    rankFinishers(input);
    expect(input.map((r) => r.bib)).toEqual([1, 2]);
  });

  it('gives the same ranking for any input order', () => {
    const results = [
      finished(5, 1750),
      finished(1, 1700),
      finished(3, 1800),
      finished(2, 1800),
      finished(4, 1900),
    ];
    const expected = rankFinishers(results);
    const reversed = rankFinishers([...results].reverse());
    const rotated = rankFinishers([...results.slice(2), ...results.slice(0, 2)]);
    expect(reversed).toEqual(expected);
    expect(rotated).toEqual(expected);
  });
});
