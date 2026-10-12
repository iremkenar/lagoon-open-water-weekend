import { describe, expect, it } from 'vitest';
import type { Entrant } from './entrants';
import { listUntimedFinishers, untimedFinisherSchema } from './untimed-finishers';

const entrant = (bib: number, sex: Entrant['sex'], age: number, courseId = 'kids'): Entrant => ({
  bib,
  name: `Test ${bib}`,
  courseId,
  sex,
  age,
});

describe('untimedFinisherSchema', () => {
  it('accepts a bib and a course', () => {
    expect(untimedFinisherSchema.safeParse({ bib: 4, courseId: 'kids' }).success).toBe(true);
  });

  it('does not accept a finish time', () => {
    expect(
      untimedFinisherSchema.strict().safeParse({ bib: 4, courseId: 'kids', finishSeconds: 1 })
        .success,
    ).toBe(false);
  });

  it.each([{ bib: 0 }, { courseId: '' }])('rejects %o', (change) => {
    expect(untimedFinisherSchema.safeParse({ bib: 4, courseId: 'kids', ...change }).success).toBe(
      false,
    );
  });
});

describe('listUntimedFinishers', () => {
  const entrants = [entrant(9, 'women', 8), entrant(3, 'men', 11), entrant(5, 'men', 9, 'other')];

  it('lists the finishers of the course by bib with name and age group', () => {
    const finishers = [
      { bib: 9, courseId: 'kids' },
      { bib: 3, courseId: 'kids' },
      { bib: 5, courseId: 'other' },
    ];
    expect(listUntimedFinishers(entrants, finishers, 'kids')).toEqual([
      { bib: 3, name: 'Test 3', ageGroup: 'M U14' },
      { bib: 9, name: 'Test 9', ageGroup: 'W U14' },
    ]);
  });

  it('is empty when nobody finished', () => {
    expect(listUntimedFinishers(entrants, [], 'kids')).toEqual([]);
  });

  it('has no time, rank or status on an entry', () => {
    const [first] = listUntimedFinishers(entrants, [{ bib: 3, courseId: 'kids' }], 'kids');
    expect(Object.keys(first ?? {}).sort()).toEqual(['ageGroup', 'bib', 'name']);
  });

  it('lists a child once when the bib is repeated', () => {
    const finishers = [
      { bib: 3, courseId: 'kids' },
      { bib: 3, courseId: 'kids' },
    ];
    expect(listUntimedFinishers(entrants, finishers, 'kids').map((f) => f.bib)).toEqual([3]);
  });

  it('fails when a finisher has no entrant', () => {
    expect(() => listUntimedFinishers([], [{ bib: 3, courseId: 'kids' }], 'kids')).toThrow(
      'No entrant with bib 3',
    );
  });
});
