import { describe, expect, it } from 'vitest';
import { orderNonFinishers } from './non-finishers';
import type { Result } from './schemas';

const result = (bib: number, status: Result['status']): Result => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  status,
  finishSeconds: status === 'finished' ? 1800 : null,
});

describe('orderNonFinishers', () => {
  it('returns nothing when everyone finished', () => {
    expect(orderNonFinishers([result(1, 'finished')])).toEqual([]);
  });

  it('leaves out finished results', () => {
    const ordered = orderNonFinishers([result(1, 'finished'), result(2, 'DNF')]);
    expect(ordered.map((r) => r.bib)).toEqual([2]);
  });

  it('orders by status as DNF, OTL, DSQ, DNS', () => {
    const ordered = orderNonFinishers([
      result(1, 'DNS'),
      result(2, 'DSQ'),
      result(3, 'OTL'),
      result(4, 'DNF'),
    ]);
    expect(ordered.map((r) => r.status)).toEqual(['DNF', 'OTL', 'DSQ', 'DNS']);
  });

  it('orders by bib within the same status', () => {
    const ordered = orderNonFinishers([result(9, 'DNF'), result(4, 'DNF')]);
    expect(ordered.map((r) => r.bib)).toEqual([4, 9]);
  });

  it('returns only the bib, name and status', () => {
    expect(orderNonFinishers([result(7, 'DSQ')])).toEqual([
      { bib: 7, name: 'Test 7', status: 'DSQ' },
    ]);
  });

  it('gives the same order for any input order', () => {
    const results = [result(5, 'DNS'), result(2, 'DNF'), result(8, 'OTL'), result(1, 'DNS')];
    expect(orderNonFinishers([...results].reverse())).toEqual(orderNonFinishers(results));
  });
});
