import { describe, expect, it } from 'vitest';
import { orderNonFinishers } from './non-finishers';
import type { Entrant } from './entrants';
import type { Result } from './schemas';

const result = (bib: number, status: Result['status']): Result => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  status,
  finishSeconds: status === 'finished' ? 1800 : null,
});

const entrants = (results: Result[]): Entrant[] =>
  results.map((r) => ({ bib: r.bib, name: r.name, courseId: 'c1', sex: 'men', age: 30 }));
const order = (results: Result[]) => orderNonFinishers(entrants(results), results);

describe('orderNonFinishers', () => {
  it('returns nothing when everyone finished', () => {
    expect(order([result(1, 'finished')])).toEqual([]);
  });

  it('leaves out finished results', () => {
    const ordered = order([result(1, 'finished'), result(2, 'DNF')]);
    expect(ordered.map((r) => r.bib)).toEqual([2]);
  });

  it('orders by status as DNF, OTL, DSQ, DNS', () => {
    const ordered = order([result(1, 'DNS'), result(2, 'DSQ'), result(3, 'OTL'), result(4, 'DNF')]);
    expect(ordered.map((r) => r.status)).toEqual(['DNF', 'OTL', 'DSQ', 'DNS']);
  });

  it('orders by bib within the same status', () => {
    const ordered = order([result(9, 'DNF'), result(4, 'DNF')]);
    expect(ordered.map((r) => r.bib)).toEqual([4, 9]);
  });

  it('returns the bib, name, age group and status', () => {
    expect(order([result(7, 'DSQ')])).toEqual([
      { bib: 7, name: 'Test 7', ageGroup: 'M 30-34', status: 'DSQ' },
    ]);
  });

  it('fails when a non-finisher has no entrant', () => {
    expect(() => orderNonFinishers([], [result(7, 'DNF')])).toThrow('No entrant with bib 7');
  });

  it('gives the same order for any input order', () => {
    const results = [result(5, 'DNS'), result(2, 'DNF'), result(8, 'OTL'), result(1, 'DNS')];
    expect(order([...results].reverse())).toEqual(order(results));
  });
});
