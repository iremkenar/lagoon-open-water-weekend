import { describe, expect, it } from 'vitest';
import { sharedRanks } from './shared-ranks';

describe('sharedRanks', () => {
  it('returns nothing for no values', () => {
    expect(sharedRanks([])).toEqual([]);
  });

  it('ranks distinct sorted values from 1', () => {
    expect(sharedRanks([10, 20, 30])).toEqual([1, 2, 3]);
  });

  it('gives equal values the same rank and skips the next', () => {
    expect(sharedRanks([10, 20, 20, 30])).toEqual([1, 2, 2, 4]);
  });

  it('handles a tie at the start and a tie of three', () => {
    expect(sharedRanks([5, 5, 7, 7, 7, 9])).toEqual([1, 1, 3, 3, 3, 6]);
  });
});
