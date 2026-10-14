import { describe, expect, it } from 'vitest';
import type { Result } from '../domain';
import { demoCourseId } from './protocol';
import { boardAt, lastSeq, raceSpeed } from './simulator';

function finished(bib: number, finishSeconds: number, courseId = demoCourseId): Result {
  return { bib, name: `Swimmer ${bib}`, courseId, status: 'finished', finishSeconds };
}

const field: Result[] = [
  finished(1, 120),
  finished(2, 300),
  finished(3, 300),
  finished(4, 600),
  finished(9, 100, '3km'),
  { bib: 5, name: 'Swimmer 5', courseId: demoCourseId, status: 'DNF', finishSeconds: null },
];

describe('raceSpeed', () => {
  it('plays the race at sixty times real speed', () => {
    expect(raceSpeed).toBe(60);
  });
});

describe('lastSeq', () => {
  it('is the tick on which the slowest finisher arrives', () => {
    expect(lastSeq(field)).toBe(10);
  });

  it('rounds up to a whole tick', () => {
    expect(lastSeq([finished(1, 61)])).toBe(2);
  });

  it('is zero when nobody finishes', () => {
    expect(lastSeq([])).toBe(0);
  });
});

describe('boardAt', () => {
  it('starts with everyone at zero progress, ordered by bib', () => {
    const board = boardAt(field, 0);
    expect(board.map((entry) => [entry.bib, entry.rank, entry.progress])).toEqual([
      [1, 1, 0],
      [2, 2, 0],
      [3, 3, 0],
      [4, 4, 0],
    ]);
    expect(board.every((entry) => entry.finishSeconds === null)).toBe(true);
  });

  it('measures progress against the swimmer finish time', () => {
    const board = boardAt(field, 1);
    expect(board.map((entry) => [entry.bib, entry.progress])).toEqual([
      [1, 0.5],
      [2, 0.2],
      [3, 0.2],
      [4, 0.1],
    ]);
  });

  it('orders swimmers still in the water by progress, then by bib', () => {
    expect(boardAt(field, 1).map((entry) => entry.rank)).toEqual([1, 2, 3, 4]);
  });

  it('puts finishers first, ranked by finish time with ties sharing a rank', () => {
    const board = boardAt(field, 5);
    expect(board.map((entry) => [entry.bib, entry.rank, entry.finishSeconds])).toEqual([
      [1, 1, 120],
      [2, 2, 300],
      [3, 2, 300],
      [4, 4, null],
    ]);
    expect(board[0]?.progress).toBe(1);
    expect(board[3]?.progress).toBe(0.5);
  });

  it('shows the final standings on the last tick', () => {
    const board = boardAt(field, lastSeq(field));
    expect(board.map((entry) => [entry.bib, entry.rank, entry.finishSeconds])).toEqual([
      [1, 1, 120],
      [2, 2, 300],
      [3, 2, 300],
      [4, 4, 600],
    ]);
  });

  it('shows the same board after the last tick', () => {
    expect(boardAt(field, 99)).toEqual(boardAt(field, lastSeq(field)));
  });

  it('leaves out other courses and swimmers who did not finish', () => {
    expect(boardAt(field, 0).map((entry) => entry.bib)).toEqual([1, 2, 3, 4]);
  });

  it('gives the same board for the same tick every time', () => {
    expect(boardAt(field, 3)).toEqual(boardAt([...field].reverse(), 3));
  });

  it('is empty when the course has no finishers', () => {
    expect(boardAt([], 0)).toEqual([]);
  });
});
